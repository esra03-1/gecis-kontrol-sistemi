const mongoose = require("mongoose");
const User = require("../models/User");
const {
  FACE_SAMPLE_LIMIT,
  enrollFaceDescriptor,
  findBestFaceMatch,
  getSampleCount,
  parseFaceDescriptor,
} = require("../services/faceDescriptorService");

const serializeRecognizedUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  fullName: `${user.firstName} ${user.lastName}`.trim(),
  role: user.role,
  isActive: user.isActive,
});

const requiredSampleCount = FACE_SAMPLE_LIMIT;

const parseDescriptor = (req, res) => {
  try {
    return parseFaceDescriptor(req.body?.descriptor);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
    return null;
  }
};

// POST /api/access-control/face-enroll/:userId
const enrollUserFace = async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ success: false, message: "Geçersiz kullanıcı ID bilgisi." });
  }

  const descriptor = parseDescriptor(req, res);
  if (!descriptor) return undefined;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "Kullanıcı bulunamadı." });
    if (!user.isActive) {
      return res.status(409).json({ success: false, message: "Pasif kullanıcı için yüz kaydı oluşturulamaz." });
    }

    const enrollment = enrollFaceDescriptor(user, descriptor);
    user.faceImagePath = "";
    user.faceRegistered = enrollment.ready;
    if (user.faceRegistered && !user.faceRegisteredAt) {
      user.faceRegisteredAt = new Date();
    } else if (!user.faceRegistered) {
      user.faceRegisteredAt = null;
    }
    await user.save();

    return res.status(201).json({
      success: true,
      message: "Yüz örneği başarıyla kaydedildi.",
      data: {
        user: serializeRecognizedUser(user),
        sampleCount: enrollment.sampleCount,
        requiredSampleCount,
        ready: user.faceRegistered,
      },
    });
  } catch (error) {
    const sampleLimitReached = error.code === "MAX_SAMPLES";
    return res.status(sampleLimitReached ? 409 : 400).json({
      success: false,
      message: error.message || "Yüz şablonu kaydedilemedi.",
      error: error.message,
    });
  }
};

// POST /api/access-control/face-recognize
const recognizeUserFace = async (req, res) => {
  const descriptor = parseDescriptor(req, res);
  if (!descriptor) return undefined;

  try {
    const enrolledUsers = await User.find({
      isActive: true,
      isDeleted: { $ne: true },
      "faceData.0": { $exists: true },
    });
    const recognition = findBestFaceMatch(enrolledUsers, descriptor);
    const user = recognition.entity;

    const matched = Boolean(user);
    return res.status(200).json({
      success: true,
      faceDetected: true,
      matched,
      message: matched
        ? `${user.firstName} ${user.lastName} tanındı.`
        : "Yüz algılandı ancak kayıtlı bir kullanıcıyla eşleşmedi.",
      data: {
        faceDetected: true,
        faceCount: 1,
        matched,
        confidenceScore:
          recognition.distance === null
            ? 0
            : Math.max(0, Math.round((1 - recognition.distance) * 100)),
        distance: recognition.distance,
        enrolledUserCount: recognition.enrolledCount,
        user: user ? serializeRecognizedUser(user) : null,
      },
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      matched: false,
      message: "Yüz tanıma işlemi tamamlanamadı.",
      error: error.message,
    });
  }
};

// GET /api/access-control/face-enrollments
const getFaceEnrollments = async (_req, res) => {
  try {
    const users = await User.find({
      "faceData.0": { $exists: true },
      isDeleted: { $ne: true },
    }).select("firstName lastName role isActive faceData faceSampleCount");
    const data = users.map((user) => ({
      userId: String(user._id),
      sampleCount: getSampleCount(user),
      requiredSampleCount,
      ready: user.isActive && getSampleCount(user) >= requiredSampleCount,
      user: serializeRecognizedUser(user),
    }));

    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Yüz kayıt durumu alınamadı.",
      error: error.message,
    });
  }
};

// DELETE /api/access-control/face-enroll/:userId
const deleteUserFaceEnrollment = async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ success: false, message: "Geçersiz kullanıcı ID bilgisi." });
  }

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "Kullanıcı bulunamadı." });

    user.faceImagePath = "";
    user.faceData = [];
    user.faceSampleCount = 0;
    user.faceRegistered = false;
    user.faceRegisteredAt = null;
    await user.save();

    return res.status(200).json({ success: true, message: "Kullanıcının yüz kaydı silindi." });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Yüz kaydı silinemedi.",
      error: error.message,
    });
  }
};

module.exports = {
  enrollUserFace,
  recognizeUserFace,
  getFaceEnrollments,
  deleteUserFaceEnrollment,
};
