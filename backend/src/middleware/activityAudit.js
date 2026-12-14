const { createActivityLog } = require("../services/activityLogService");

const resources = [
  { prefix: "/api/auth/face-enroll", category: "panel_user", label: "panel yüz kaydı" },
  { prefix: "/api/users", category: "user", label: "kullanıcı" },
  { prefix: "/api/doors", category: "door", label: "kapı" },
  { prefix: "/api/alarms", category: "alarm", label: "alarm" },
  { prefix: "/api/roles", category: "role", label: "rol" },
  { prefix: "/api/panel-users", category: "panel_user", label: "panel kullanıcısı" },
  { prefix: "/api/settings", category: "settings", label: "sistem ayarı" },
  { prefix: "/api/access-control/face-enroll", category: "user", label: "yüz kaydı" },
];

const actionByMethod = {
  POST: { action: "create", verb: "oluşturma" },
  PUT: { action: "update", verb: "güncelleme" },
  PATCH: { action: "update", verb: "güncelleme" },
  DELETE: { action: "delete", verb: "silme" },
};

const sensitiveFields = new Set(["password", "passwordHash", "token", "authorization", "image"]);

const getChangedFields = (body) =>
  body && typeof body === "object" && !Array.isArray(body)
    ? Object.keys(body).filter((field) => !sensitiveFields.has(field))
    : [];

const getClientIp = (req) => {
  const forwarded = req.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0] : req.ip || req.socket?.remoteAddress || "").trim();
};

const activityAudit = (req, res, next) => {
  const requestPath = req.originalUrl.split("?")[0];
  const isPasswordLogin = req.method === "POST" && requestPath === "/api/auth/login";
  const isFaceLogin = req.method === "POST" && requestPath === "/api/auth/face-login";
  const isLogin = isPasswordLogin || isFaceLogin;
  const resource = resources.find(({ prefix }) => req.originalUrl.startsWith(prefix));
  const operation = actionByMethod[req.method];

  if (!isLogin && (!resource || !operation)) return next();

  let responseTargetId = "";
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    responseTargetId = String(body?.data?._id || body?.data?.id || body?.data?.deletedRoleId || "");
    return originalJson(body);
  };

  res.on("finish", () => {
    const successful = res.statusCode >= 200 && res.statusCode < 400;
    const actor = req.auditActor || req.authUser || null;
    const targetId = String(
      req.params?.id ||
      req.params?.userId ||
      req.params?.panelUserId ||
      responseTargetId ||
      ""
    );
    const attemptedEmail = isPasswordLogin
      ? String(req.body?.email || "").trim().toLowerCase()
      : "";
    const details = isLogin
      ? {
          category: "authentication",
          action: "login",
          description: `${isFaceLogin ? "Yüzle panel girişi" : "Panel girişi"} ${successful ? "başarılı" : "başarısız"}.`,
          changedFields: [],
        }
      : {
          category: resource.category,
          action: operation.action,
          description: `${resource.label} ${operation.verb} işlemi ${successful ? "başarılı" : "başarısız"}.`,
          changedFields: getChangedFields(req.body),
        };

    void createActivityLog({
      actor,
      ...details,
      status: successful ? "successful" : "failed",
      statusCode: res.statusCode,
      method: req.method,
      endpoint: req.originalUrl.split("?")[0],
      targetId,
      attemptedEmail,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent") || "",
      occurredAt: new Date(),
    }).catch((error) => console.error("İşlem kaydı oluşturulamadı:", error.message));
  });

  next();
};

module.exports = { activityAudit };
