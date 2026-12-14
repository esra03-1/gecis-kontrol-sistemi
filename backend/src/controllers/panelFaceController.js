const mongoose = require("mongoose");
const PanelUser = require("../models/PanelUser");
const {
  FACE_SAMPLE_LIMIT,
  enrollFaceDescriptor,
  getSampleCount,
  parseFaceDescriptor,
} = require("../services/faceDescriptorService");

const requiredSampleCount = FACE_SAMPLE_LIMIT;

const serializePanelIdentity = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  status: user.status,
  role: user.role
    ? { id: user.role._id, name: user.role.name }
    : null,
});

const parseDescriptor = (req, res) => {
  try {
    return parseFaceDescriptor(req.body?.descriptor);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
    return null;
  }
};

const enrollPanelUserFace = async (req, res) => {
  const { panelUserId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(panelUserId)) {
    return res.status(400).json({
      success: false,
      message: "Geçersiz panel kullanıcısı ID bilgisi.",
    });
  }

  const descriptor = parseDescriptor(req, res);
  if (!descriptor) return undefined;

  try {
    const panelUser = await PanelUser.findById(panelUserId).populate(
      "role",
      "name"
    );
    if (!panelUser) {
      return res.status(404).json({
        success: false,
        message: "Panel kullanıcısı bulunamadı.",
      });
    }
    if (panelUser.status !== "active") {
      return res.status(409).json({
        success: false,
        message: "Pasif panel hesabı için yüz kaydı oluşturulamaz.",
      });
    }

    const enrollment = enrollFaceDescriptor(panelUser, descriptor);
    panelUser.faceImagePath = "";
    panelUser.faceEnrollmentUpdatedAt = new Date();
    await panelUser.save();

    return res.status(201).json({
      success: true,
      message:
        enrollment.ready
          ? "Panel yüz kaydı tamamlandı. Bu hesap artık yüz tanıma ile giriş yapabilir."
          : "Panel yüz örneği başarıyla kaydedildi.",
      data: {
        user: serializePanelIdentity(panelUser),
        sampleCount: enrollment.sampleCount,
        requiredSampleCount,
        ready: enrollment.ready,
      },
    });
  } catch (error) {
    const sampleLimitReached = error.code === "MAX_SAMPLES";
    return res.status(sampleLimitReached ? 409 : 400).json({
      success: false,
      message: error.message || "Panel yüz şablonu kaydedilemedi.",
      error: error.message,
    });
  }
};

const getPanelFaceEnrollments = async (_req, res) => {
  try {
    const panelUsers = await PanelUser.find({
      "faceData.0": { $exists: true },
    }).populate("role", "name");
    const data = panelUsers.map((user) => ({
      userId: String(user._id),
      sampleCount: getSampleCount(user),
      requiredSampleCount,
      ready: user.status === "active" && getSampleCount(user) >= requiredSampleCount,
      user: serializePanelIdentity(user),
    }));

    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Panel yüz kayıt durumu alınamadı.",
      error: error.message,
    });
  }
};

const deletePanelUserFaceEnrollment = async (req, res) => {
  const { panelUserId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(panelUserId)) {
    return res.status(400).json({
      success: false,
      message: "Geçersiz panel kullanıcısı ID bilgisi.",
    });
  }

  try {
    const panelUser = await PanelUser.findById(panelUserId);
    if (!panelUser) {
      return res.status(404).json({
        success: false,
        message: "Panel kullanıcısı bulunamadı.",
      });
    }

    panelUser.faceImagePath = "";
    panelUser.faceData = [];
    panelUser.faceSampleCount = 0;
    panelUser.faceEnrollmentUpdatedAt = null;
    await panelUser.save();

    return res.status(200).json({
      success: true,
      message: "Panel kullanıcısının yüz kaydı silindi.",
      data: { sampleCount: 0, requiredSampleCount, ready: false },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Panel yüz kaydı silinemedi.",
      error: error.message,
    });
  }
};

module.exports = {
  enrollPanelUserFace,
  getPanelFaceEnrollments,
  deletePanelUserFaceEnrollment,
};
