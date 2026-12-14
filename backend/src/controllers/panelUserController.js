const mongoose = require("mongoose");
const PanelUser = require("../models/PanelUser");
const Role = require("../models/Role");
const { ensureDefaultRoles } = require("./roleController");
const { hashPassword } = require("../utils/auth");

const populateRole = (query) => query.populate("role", "name description permissions");

const getRequiredPassword = (name) => {
  const password = process.env[name];
  if (!password) throw new Error(`${name} ortam değişkeni tanımlanmalıdır.`);
  return password;
};

const ensureDefaultPanelUsers = async () => {
  const roles = await ensureDefaultRoles();
  const byName = Object.fromEntries(roles.map((role) => [role.name, role._id]));
  const defaults = [
    {
      name: "Admin Kullanıcı",
      email: "admin@geciskontrol.com",
      role: byName["Süper Admin"],
      status: "active",
      password: getRequiredPassword("DEFAULT_ADMIN_PASSWORD"),
    },
    {
      name: "Ayşe Demir",
      email: "ayse.demir@gks.com",
      role: byName.Yönetici,
      status: "active",
      password: getRequiredPassword("DEFAULT_MANAGER_PASSWORD"),
    },
    {
      name: "Mehmet Kaya",
      email: "mehmet.kaya@gks.com",
      role: byName["Güvenlik Görevlisi"],
      status: "active",
      password: getRequiredPassword("DEFAULT_SECURITY_PASSWORD"),
    },
    {
      name: "Zeynep Çelik",
      email: "zeynep.celik@gks.com",
      role: byName["Teknik Personel"],
      status: "passive",
      password: getRequiredPassword("DEFAULT_TECH_PASSWORD"),
    },
  ];

  await Promise.all(
    defaults.map(async ({ password, ...definition }) => {
      const existing = await PanelUser.findOne({ email: definition.email }).select("+passwordHash");
      if (!existing) {
        return PanelUser.create({ ...definition, passwordHash: hashPassword(password) });
      }

      if (!existing.passwordHash) {
        existing.passwordHash = hashPassword(password);
        await existing.save();
      }
      return existing;
    })
  );
};

const getPanelUsers = async (_req, res) => {
  try {
    await ensureDefaultPanelUsers();
    const users = await populateRole(PanelUser.find()).sort({ createdAt: 1 });
    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: "Panel kullanıcıları listelenemedi.", error: error.message });
  }
};

const createPanelUser = async (req, res) => {
  try {
    const { password, ...payload } = req.body;
    const user = await PanelUser.create({ ...payload, passwordHash: hashPassword(password) });
    const populated = await populateRole(PanelUser.findById(user._id));
    res.status(201).json({ success: true, message: "Panel kullanıcısı oluşturuldu.", data: populated });
  } catch (error) {
    res.status(400).json({ success: false, message: "Panel kullanıcısı oluşturulamadı.", error: error.message });
  }
};

const updatePanelUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz panel kullanıcısı ID bilgisi." });
    }
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([field]) => ["name", "email", "status", "role", "password"].includes(field))
    );
    if ("role" in updates) {
      if (String(req.authUser._id) === req.params.id) {
        return res.status(409).json({ success: false, message: "Kendi rolünüzü değiştiremezsiniz." });
      }
      if (!mongoose.isObjectIdOrHexString(updates.role) || !(await Role.exists({ _id: updates.role }))) {
        return res.status(400).json({ success: false, message: "Geçerli bir rol seçin." });
      }
    }
    if ("password" in updates) {
      updates.passwordHash = hashPassword(updates.password);
      delete updates.password;
    }
    const user = await populateRole(
      PanelUser.findByIdAndUpdate(req.params.id, updates, { returnDocument: "after", runValidators: true })
    );
    if (!user) return res.status(404).json({ success: false, message: "Panel kullanıcısı bulunamadı." });
    res.status(200).json({ success: true, message: "Panel kullanıcısı güncellendi.", data: user });
  } catch (error) {
    res.status(400).json({ success: false, message: "Panel kullanıcısı güncellenemedi.", error: error.message });
  }
};

const updatePanelUserRole = async (req, res) => {
  req.body = { role: req.body.roleId || req.body.role };
  return updatePanelUser(req, res);
};

const deletePanelUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz panel kullanıcısı ID bilgisi." });
    }
    const user = await PanelUser.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Panel kullanıcısı bulunamadı." });
    await user.deleteOne();
    res.status(200).json({ success: true, message: "Panel kullanıcısı silindi.", data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: "Panel kullanıcısı silinemedi.", error: error.message });
  }
};

module.exports = {
  ensureDefaultPanelUsers,
  getPanelUsers,
  createPanelUser,
  updatePanelUser,
  updatePanelUserRole,
  deletePanelUser,
};
