const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const express = require("express");
const PanelUser = require("../src/models/PanelUser");
const defaults = require("../src/controllers/panelUserController");
const { hashPassword } = require("../src/utils/auth");

test("HTTP ile giriş, oturum ve yetki kontrolü", async (t) => {
  process.env.AUTH_SECRET = crypto.randomBytes(32).toString("hex");
  const password = crypto.randomUUID();
  const user = {
    _id: "test", name: "Test", email: "test@example.org", status: "active",
    role: { permissions: [] }, passwordHash: hashPassword(password), save: async () => {},
  };
  t.mock.method(require("../src/models/SystemSetting"), "current", async () => ({ sessionTimeout: 17 }));
  t.mock.method(defaults, "ensureDefaultPanelUsers", async () => {});
  t.mock.method(PanelUser, "findOne", () => ({ select: () => ({ populate: async () => user }) }));
  t.mock.method(PanelUser, "findById", () => ({ populate: async () => user }));
  const app = express();
  app.use(express.json(), require("../src/routes"));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise(resolve => server.once("listening", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const login = value => fetch(url + "/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user.email, password: value }),
  });
  assert.equal((await login("wrong")).status, 401);
  const response = await login(password);
  assert.equal(response.status, 200);
  const { data } = await response.json();
  const { exp } = require("../src/utils/auth").verifyToken(data.token);
  assert.ok(Math.abs(exp - Math.floor(Date.now() / 1000) - 17 * 60) <= 2);
  const headers = { Authorization: "Bearer " + data.token };
  assert.equal((await fetch(url + "/auth/me", { headers })).status, 200);
  assert.equal((await fetch(url + "/dashboard/summary", { headers })).status, 403);
  assert.equal((await fetch(url + "/dashboard/summary")).status, 401);
});
