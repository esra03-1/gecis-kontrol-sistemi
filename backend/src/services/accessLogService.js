const AccessLog = require("../models/AccessLog");
const Alarm = require("../models/Alarm");

const createAccessLogRecord = async ({
  user = null,
  door,
  accessMethod = "face",
  accessStatus,
  resultType,
  securityLevel,
  reason,
  detectedUserName = "",
  cardId = "",
  confidenceScore = null,
  deviceInfo = "",
  imagePath = "",
}) => {
  const userId = user && user._id ? user._id : user || undefined;
  const doorId = door && door._id ? door._id : door;

  const accessLog = await AccessLog.create({
    user: userId,
    door: doorId,
    accessMethod,
    accessStatus,
    resultType,
    securityLevel,
    reason,
    detectedUserName,
    cardId,
    confidenceScore,
    deviceInfo,
    imagePath,
  });

  const populatedLog = await AccessLog.findById(accessLog._id)
    .populate("user", "firstName lastName email role cardId identityNo apartmentNo isActive")
    .populate("door", "name code doorType location allowedRoles status deviceCode isActive");

  if (accessStatus === "denied") {
    const isUnknownFace = accessMethod === "face" && !userId;
    const isUnauthorizedCard = accessMethod === "card" && !userId;
    const alarmType = isUnknownFace
      ? "unknown_face"
      : isUnauthorizedCard
        ? "unauthorized_card"
        : "repeated_failure";

    await Alarm.create({
      title: `${door.name || "Giriş noktası"} geçiş alarmı`,
      user: userId || null,
      userName: detectedUserName || "Bilinmeyen Kullanıcı",
      door: doorId,
      doorName: door.name || "Bilinmeyen Kapı",
      alarmType,
      priority: !userId ? "critical" : "high",
      description: reason || "Geçiş denemesi reddedildi.",
      occurredAt: accessLog.accessTime,
    });
  }

  return populatedLog;
};

module.exports = {
  createAccessLogRecord,
};
