const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes");
const connectDB = require("./config/db");
const { activityAudit } = require("./middleware/activityAudit");

const app = express();
const privateFields = new Set(["passwordHash", "faceData", "faceImagePath"]);
app.set("json replacer", (key, value) => privateFields.has(key) ? undefined : value);


const defaultAllowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const configuredOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = process.env.NODE_ENV === "production" ? configuredOrigins : [...new Set([...defaultAllowedOrigins, ...configuredOrigins])];

const isAllowedOrigin = (origin) => {
  if (!origin || allowedOrigins.includes(origin)) return true;
  if (process.env.NODE_ENV === "production") return false;

  try {
    const url = new URL(origin);
    return ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  } catch {
    return false;
  }
};

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) return callback(null, true);
      const error = new Error("Bu adres için CORS erişimine izin verilmiyor.");
      error.status = 403;
      return callback(error);
    },
  })
);
app.use(express.json({ limit: "4mb" }));
app.use(async (_req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (_error) {
    return res.status(503).json({
      success: false,
      message: "Veritabanı bağlantısı şu anda kullanılamıyor.",
    });
  }
});
app.use(activityAudit);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Geçiş Kontrol Sistemi Backend API çalışıyor.",
  });
});

app.use("/api", apiRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "API endpointi bulunamadı." });
});

app.use((error, _req, res, _next) => {
  res.status(error.status || 500).json({
    success: false,
    message: error.status < 500 && error.message || "Beklenmeyen bir sunucu hatası oluştu.",
  });
});

module.exports = app;
