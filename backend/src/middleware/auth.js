const PanelUser = require("../models/PanelUser");
const { verifyToken } = require("../utils/auth");

const serializePanelUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  status: user.status,
  lastLogin: user.lastLogin,
  role: user.role
    ? {
        id: user.role._id,
        name: user.role.name,
        description: user.role.description,
        permissions: user.role.permissions || [],
      }
    : null,
  permissions: user.role?.permissions || [],
});

const authenticate = async (req, res, next) => {
  try {
    const authorization = req.get("authorization") || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ success: false, message: "Bu işlem için giriş yapmalısınız." });
    }

    const payload = verifyToken(token);
    const user = await PanelUser.findById(payload.sub).populate(
      "role",
      "name description permissions"
    );

    if (!user || user.status !== "active") {
      return res.status(401).json({ success: false, message: "Oturum kullanıcısı aktif değil." });
    }

    req.authUser = user;
    next();
  } catch (_error) {
    res.status(401).json({ success: false, message: "Oturum geçersiz veya süresi dolmuş." });
  }
};

const authorizeAny = (...requiredPermissions) => [
  authenticate,
  (req, res, next) => {
    const permissions = req.authUser.role?.permissions || [];
    if (requiredPermissions.some((permission) => permissions.includes(permission))) return next();

    return res.status(403).json({
      success: false,
      message: "Bu işlem için gerekli yetkiniz bulunmuyor.",
      requiredPermissions,
    });
  },
];

module.exports = { authenticate, authorizeAny, serializePanelUser };
