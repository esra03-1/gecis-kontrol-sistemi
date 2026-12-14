require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "127.0.0.1";

const validateEnvironment = () => {
  const required = [
    "MONGO_URI",
    "AUTH_SECRET",
    "DEFAULT_ADMIN_PASSWORD",
    "DEFAULT_MANAGER_PASSWORD",
    "DEFAULT_SECURITY_PASSWORD",
    "DEFAULT_TECH_PASSWORD",
  ];
  if ((process.env.AUTH_SECRET || "").length < 32) throw new Error("AUTH_SECRET en az 32 karakter olmalıdır.");
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Eksik ortam değişkenleri: ${missing.join(", ")}`);
  }
};

const startServer = async () => {
  validateEnvironment();
  await connectDB();

  app.listen(PORT, HOST, () => {
    console.log(`Server ${PORT} portunda çalışıyor.`);
  });
};

if (process.env.VERCEL) {
  validateEnvironment();
  module.exports = app;
} else {
  startServer().catch((error) => {
    console.error(`Backend başlatılamadı: ${error.message}`);
    process.exit(1);
  });
}
