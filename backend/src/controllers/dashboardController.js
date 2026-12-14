const User = require("../models/User");
const Door = require("../models/Door");
const AccessLog = require("../models/AccessLog");
const Alarm = require("../models/Alarm");
const { logWindow } = require("../utils/logWindow");

const getDashboardSummary = async (req, res) => {
  try {
    const permissions = req.authUser.role?.permissions || [];
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
    const startOfToday = new Date(day + "T00:00:00+03:00");

    const [
      totalResidents,
      activeDoors,
      maintenanceDoors,
      todayAccess,
      openAlerts,
      criticalAlerts,
      recentAccess,
      doors,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true }, role: "resident" }),
      Door.countDocuments({
        isDeleted: { $ne: true },
        isActive: true,
        $or: [{ status: "active" }, { status: { $exists: false } }],
      }),
      Door.countDocuments({ isDeleted: { $ne: true }, status: "maintenance" }),
      AccessLog.countDocuments({ accessTime: { $gte: startOfToday } }),
      Alarm.countDocuments({ status: { $ne: "resolved" } }),
      Alarm.countDocuments({ status: { $ne: "resolved" }, priority: "critical" }),
      permissions.includes("Logları görüntüleme") ? AccessLog.find({ accessTime: await logWindow() })
        .select("user door accessTime accessStatus resultType detectedUserName doorName")
        .populate("user", "firstName lastName")
        .populate("door", "name code status")
        .sort({ accessTime: -1 })
        .limit(6) : [],
      permissions.includes("Kapıları görüntüleme") ? Door.find({ isDeleted: { $ne: true } }).select("name status isActive").sort({ name: 1 }).limit(6) : [],
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: { totalResidents, activeDoors, maintenanceDoors, todayAccess, openAlerts, criticalAlerts },
        recentAccess,
        doors,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Ana panel verileri getirilemedi.", error: error.message });
  }
};

module.exports = { getDashboardSummary };
