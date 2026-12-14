const PanelUser = require("../models/PanelUser");
const { ensureDefaultPanelUsers } = require("./panelUserController");
const { createToken, verifyPassword } = require("../utils/auth");
const { serializePanelUser } = require("../middleware/auth");
const {
  findBestFaceMatch,
  parseFaceDescriptor,
} = require("../services/faceDescriptorService");

const login = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "E-posta ve şifre zorunludur." });
    }

    await ensureDefaultPanelUsers();
    const user = await PanelUser.findOne({ email })
      .select("+passwordHash")
      .populate("role", "name description permissions");

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ success: false, message: "E-posta veya şifre hatalı." });
    }

    if (user.status !== "active") {
      req.auditActor = user;
      return res.status(403).json({ success: false, message: "Bu kullanıcı hesabı pasif durumdadır." });
    }

    user.lastLogin = new Date();
    await user.save();
    req.auditActor = user;

    res.status(200).json({
      success: true,
      message: "Giriş başarılı.",
      data: { token: createToken(user._id), user: serializePanelUser(user) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Giriş sırasında hata oluştu.", error: error.message });
  }
};

const getCurrentUser = async (req, res) => {
  res.status(200).json({ success: true, data: serializePanelUser(req.authUser) });
};

const faceLogin = async (req, res) => {
  let descriptor;
  try {
    descriptor = parseFaceDescriptor(req.body?.descriptor);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  try {
    await ensureDefaultPanelUsers();
    const panelUsers = await PanelUser.find({
      status: "active",
      "faceData.0": { $exists: true },
    }).populate("role", "name description permissions");
    const recognition = findBestFaceMatch(panelUsers, descriptor);
    const panelUser = recognition.entity;

    if (!panelUser) {
      return res.status(401).json({
        success: false,
        message: recognition.enrolledCount
          ? "Yüz algılandı ancak kayıtlı bir panel kimliğiyle eşleşmedi."
          : "Yüz ile girişe hazır bir panel hesabı bulunmuyor.",
      });
    }

    panelUser.lastLogin = new Date();
    await panelUser.save();
    req.auditActor = panelUser;

    return res.status(200).json({
      success: true,
      message: `${panelUser.name} yüz doğrulamasıyla giriş yaptı.`,
      data: { token: createToken(panelUser._id), user: serializePanelUser(panelUser) },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Yüz doğrulama işlemi tamamlanamadı.",
      error: error.message,
    });
  }
};

module.exports = { faceLogin, getCurrentUser, login };
