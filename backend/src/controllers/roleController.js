const mongoose = require("mongoose");
const Role = require("../models/Role");
const PanelUser = require("../models/PanelUser");

const permissions = [
  "Ana Panel görüntüleme",
  "Kullanıcıları görüntüleme",
  "Kullanıcı ekleme",
  "Kullanıcı düzenleme",
  "Kullanıcı silme",
  "Kapıları görüntüleme",
  "Kapı ekleme",
  "Kapı düzenleme",
  "Kapı silme",
  "Logları görüntüleme",
  "Alarmları görüntüleme",
  "Alarm çözme",
  "Rolleri yönetme",
  "Sistem ayarlarını değiştirme",
];

const defaultRoles = [
  { name: "Süper Admin", description: "Her şeyi yapabilir.", permissions },
  {
    name: "Yönetici",
    description: "Kullanıcıları, kapıları ve logları yönetebilir.",
    permissions: permissions.filter((permission) => permission !== "Sistem ayarlarını değiştirme"),
  },
  {
    name: "Güvenlik Görevlisi",
    description: "Logları ve alarmları görüntüleyip alarm durumlarını yönetebilir.",
    permissions: ["Ana Panel görüntüleme", "Logları görüntüleme", "Alarmları görüntüleme", "Alarm çözme"],
  },
  {
    name: "Teknik Personel",
    description: "Kapı durumlarını ve bakım modunu yönetebilir.",
    permissions: ["Ana Panel görüntüleme", "Kapıları görüntüleme", "Kapı düzenleme", "Logları görüntüleme"],
  },
];

const ensureDefaultRoles = async () => {
  await Promise.all(
    defaultRoles.map((role) =>
      Role.updateOne(
        { name: role.name },
        { $setOnInsert: { ...role, isSystem: true } },
        { upsert: true }
      )
    )
  );
  return Role.find().sort({ createdAt: 1 });
};

const getRoles = async (_req, res) => {
  try {
    const roles = await ensureDefaultRoles();
    res.status(200).json({ success: true, count: roles.length, data: roles });
  } catch (error) {
    res.status(500).json({ success: false, message: "Roller listelenemedi.", error: error.message });
  }
};

const createRole = async (req, res) => {
  try {
    const role = await Role.create(req.body);
    res.status(201).json({ success: true, message: "Rol oluşturuldu.", data: role });
  } catch (error) {
    const message = error.code === 11000 ? "Bu rol adı zaten kullanılıyor." : "Rol oluşturulamadı.";
    res.status(400).json({ success: false, message, error: error.message });
  }
};

const updateRole = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz rol ID bilgisi." });
    }
    const existingRole = await Role.findById(req.params.id);
    if (!existingRole) return res.status(404).json({ success: false, message: "Rol bulunamadı." });

    const { name, description, permissions: nextPermissions } = req.body;
    const updates = Object.fromEntries(
      Object.entries({ name, description, permissions: nextPermissions }).filter(([, value]) => value !== undefined)
    );
    if (nextPermissions !== undefined && (!Array.isArray(nextPermissions) || !nextPermissions.length)) {
      return res.status(400).json({ success: false, message: "En az bir yetki seçin." });
    }
    if (String(req.authUser.role._id) === req.params.id && nextPermissions && !nextPermissions.includes("Rolleri yönetme")) {
      return res.status(409).json({ success: false, message: "Kendi rolünüzden rol yönetimi iznini kaldıramazsınız." });
    }
    if (existingRole.isSystem) delete updates.name;

    Object.assign(existingRole, updates);
    await existingRole.save();
    res.status(200).json({ success: true, message: "Rol güncellendi.", data: existingRole });
  } catch (error) {
    res.status(400).json({ success: false, message: "Rol güncellenemedi.", error: error.message });
  }
};

const deleteRole = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz rol ID bilgisi." });
    }
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: "Rol bulunamadı." });
    if (role.isSystem) {
      return res.status(409).json({ success: false, message: "Varsayılan sistem rolleri silinemez." });
    }

    if (await PanelUser.exists({ role: role._id })) {
      return res.status(409).json({ success: false, message: "Önce bu role bağlı hesaplara başka bir rol atayın." });
    }
    await Role.findByIdAndDelete(role._id);
    res.status(200).json({
      success: true,
      message: "Rol silindi.",
      data: { deletedRoleId: role._id },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Rol silinemedi.", error: error.message });
  }
};

module.exports = { permissions, ensureDefaultRoles, getRoles, createRole, updateRole, deleteRole };
