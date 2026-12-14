const crypto = require("crypto");

const TOKEN_TTL_SECONDS = 30 * 60;

const getAuthSecret = () => {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET en az 32 karakter olacak şekilde tanımlanmalıdır.");
  }
  return secret;
};

const hashPassword = (password) => {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Şifre en az 8 karakter olmalıdır.");
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
};

const verifyPassword = (password, storedHash = "") => {
  const [salt, expectedHash] = storedHash.split(":");
  if (!salt || !expectedHash || typeof password !== "string") return false;

  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};

const sign = (value) =>
  crypto.createHmac("sha256", getAuthSecret()).update(value).digest("base64url");

const createToken = (userId, lifetime = TOKEN_TTL_SECONDS) => {
  const payload = Buffer.from(
    JSON.stringify({ sub: String(userId), exp: Math.floor(Date.now() / 1000) + lifetime })
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
};

const verifyToken = (token = "") => {
  if (token.split(".").length !== 2) throw new Error("Geçersiz oturum tokenı.");
  const [payload, signature] = token.split(".");
  if (!payload || !signature) throw new Error("Geçersiz oturum tokenı.");

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    throw new Error("Geçersiz oturum tokenı.");
  }

  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  if (!decoded.sub || decoded.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error("Oturum süresi doldu.");
  }

  return decoded;
};

module.exports = { createToken, hashPassword, verifyPassword, verifyToken };
