const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const app = require("../src/app");
const { hashPassword, verifyPassword, createToken, verifyToken } = require("../src/utils/auth");
const { getDashboardSummary } = require("../src/controllers/dashboardController");

test("Parolalar farklı tuzlarla saklanır", () => {
  const password = crypto.randomUUID();
  const hash = hashPassword(password);
  assert.notEqual(hash, hashPassword(password));
  assert.equal(verifyPassword(password, hash), true);
  assert.equal(verifyPassword(password + "x", hash), false);
});

test("Oturum imzası ve biçimi doğrulanır", () => {
  process.env.AUTH_SECRET = crypto.randomBytes(32).toString("hex");
  const token = createToken("test");
  assert.equal(verifyToken(token).sub, "test");
  assert.throws(() => verifyToken(token + ".extra"));
  assert.throws(() => verifyToken(token + "x"));
});

test("Özel alanlar iç içe API yanıtlarından çıkarılır", () => {
  const data = [{ name: "Test", passwordHash: "x", faceData: [1], faceImagePath: "x" }];
  assert.deepEqual(JSON.parse(JSON.stringify(data, app.get("json replacer"))), [{ name: "Test" }]);
});

test("Ana panel izni tek başına geçiş ve kapı ayrıntılarını açmaz", async (t) => {
  for (const name of ["User", "Door", "AccessLog", "Alarm"]) {
    const model = require("../src/models/" + name);
    t.mock.method(model, "countDocuments", filter => name === "Alarm" && !filter.priority ? 2 : 0);
    t.mock.method(model, "find", () => { throw new Error("Yetkisiz sorgu"); });
  }
  let response;
  await getDashboardSummary({ authUser: { role: { permissions: ["Ana Panel görüntüleme"] } } }, {
    status() { return this; },
    json(body) { response = body; },
  });
  assert.equal(response.success, true);
  assert.equal(response.data.stats.openAlerts, 2);
  assert.deepEqual(response.data.recentAccess, []);
  assert.deepEqual(response.data.doors, []);
});

test("Kayıt filtreleri Türkiye saatiyle gün sınırlarını ve gösterim süresini uygular", async (t) => {
  const { logWindow } = require("../src/utils/logWindow");
  const settings = require("../src/models/SystemSetting");
  const now = Date.parse("2026-07-05T09:00:00Z");
  t.mock.method(Date, "now", () => now);
  t.mock.method(settings, "current", async () => ({ logRetentionDays: 30 }));
  const day = await logWindow("2026-07-01", "2026-07-01");
  assert.equal(day.$gte.toISOString(), "2026-06-30T21:00:00.000Z");
  assert.equal(day.$lte.toISOString(), "2026-07-01T20:59:59.999Z");
  assert.equal((await logWindow("2026-01-01")).$gte.getTime(), now - 30 * 86400000);
});
