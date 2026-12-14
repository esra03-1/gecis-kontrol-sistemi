const mongoose = require("mongoose");
const User = require("../models/User");
const Door = require("../models/Door");
const { createAccessLogRecord } = require("../services/accessLogService");

const ACCESS_METHODS = new Set(["face", "card", "password", "manual"]);

const getConfidenceScore = (value) => {
  if (value === "" || value === undefined || value === null) return null;
  const score = Number(value);
  return Number.isFinite(score) && score >= 0 && score <= 100 ? score : null;
};

// POST /api/access-control/check
const checkAccessPermission = async (req, res) => {
  try {
    const {
      userId,
      cardId,
      identityNo,
      credentialId,
      doorId,
      accessMethod = "face",
      detectedUserName,
      confidenceScore,
      deviceInfo,
      imagePath,
    } = req.body;

    const normalizedAccessMethod = String(accessMethod || "face").trim().toLowerCase();
    if (!ACCESS_METHODS.has(normalizedAccessMethod)) {
      return res.status(400).json({
        success: false,
        accessGranted: false,
        message: "Geçerli bir geçiş yöntemi zorunludur.",
      });
    }

    if (!doorId || !mongoose.Types.ObjectId.isValid(doorId)) {
      return res.status(400).json({
        success: false,
        accessGranted: false,
        message: "Geçerli bir kapı ID bilgisi zorunludur.",
      });
    }

    const scannedCredential = credentialId ? String(credentialId).trim() : "";
    if (credentialId && (!scannedCredential || scannedCredential.length > 64)) {
      return res.status(400).json({
        success: false,
        accessGranted: false,
        message: "Kart veya kimlik bilgisi 1-64 karakter arasında olmalıdır.",
      });
    }

    const door = await Door.findOne({ _id: doorId, isDeleted: { $ne: true } });
    if (!door) {
      return res.status(404).json({
        success: false,
        accessGranted: false,
        message: "Kapı bulunamadı.",
      });
    }

    let user = null;
    let hasInvalidUserId = false;

    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        hasInvalidUserId = true;
      } else {
        user = await User.findOne({ _id: userId, isDeleted: { $ne: true } });
      }
    } else if (credentialId) {
      user = await User.findOne({
        $or: [{ cardId: scannedCredential }, { identityNo: scannedCredential }],
        isDeleted: { $ne: true },
      });
    } else if (cardId) {
      user = await User.findOne({ cardId, isDeleted: { $ne: true } });
    } else if (identityNo) {
      user = await User.findOne({ identityNo, isDeleted: { $ne: true } });
    }

    const buildDetectedUserName = () => {
      if (detectedUserName) return detectedUserName;
      if (user) return `${user.firstName} ${user.lastName}`;
      return "Bilinmeyen kişi";
    };

    const writeLog = async (accessStatus, reason) =>
      createAccessLogRecord({
        user,
        door,
        accessMethod: normalizedAccessMethod,
        accessStatus,
        reason,
        detectedUserName: buildDetectedUserName(),
        cardId:
          cardId ||
          (user ? user.cardId : "") ||
          (credentialId ? `***${String(credentialId).slice(-4)}` : ""),
        confidenceScore: getConfidenceScore(confidenceScore),
        deviceInfo: deviceInfo || "",
        imagePath: imagePath || "",
      });

    if (!door.isActive || ["locked", "maintenance", "passive"].includes(door.status)) {
      const log = await writeLog("denied", "Kapı pasif durumda olduğu için geçiş reddedildi.");
      return res.status(200).json({
        success: true,
        accessGranted: false,
        message: "Kapı pasif durumda olduğu için geçiş reddedildi.",
        data: log,
      });
    }

    if (hasInvalidUserId || !user) {
      const log = await writeLog("denied", "Kullanıcı bulunamadı veya tanınamadı.");
      return res.status(200).json({
        success: true,
        accessGranted: false,
        message: "Kullanıcı bulunamadı veya tanınamadı.",
        data: log,
      });
    }

    if (!user.isActive) {
      const log = await writeLog("denied", "Kullanıcı pasif durumda olduğu için geçiş reddedildi.");
      return res.status(200).json({
        success: true,
        accessGranted: false,
        message: "Kullanıcı pasif durumda olduğu için geçiş reddedildi.",
        data: log,
      });
    }

    if (!door.allowedRoles.includes(user.role)) {
      const log = await writeLog("denied", "Kullanıcının bu kapıdan geçiş yetkisi yok.");
      return res.status(200).json({
        success: true,
        accessGranted: false,
        message: "Kullanıcının bu kapıdan geçiş yetkisi yok.",
        data: log,
      });
    }

    const log = await writeLog("granted", "Kullanıcının geçiş yetkisi doğrulandı.");
    return res.status(200).json({
      success: true,
      accessGranted: true,
      message: "Geçiş izni verildi.",
      data: log,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      accessGranted: false,
      message: "Yetki kontrolü sırasında hata oluştu.",
      error: error.message,
    });
  }
};

module.exports = {
  checkAccessPermission,
};
