const { logWindow } = require("../utils/logWindow");
const mongoose = require("mongoose");
const AccessLog = require("../models/AccessLog");
const User = require("../models/User");
const Door = require("../models/Door");
const { createAccessLogRecord } = require("../services/accessLogService");

const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// POST /api/access-logs
const createAccessLog = async (req, res) => {
  try {
    const {
      user,
      door,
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
    } = req.body;

    if (!door || !mongoose.Types.ObjectId.isValid(door)) {
      return res.status(400).json({
        success: false,
        message: "Geçerli bir kapı ID bilgisi zorunludur.",
      });
    }

    const doorExists = await Door.findById(door);

    if (!doorExists) {
      return res.status(404).json({
        success: false,
        message: "Kapı bulunamadı.",
      });
    }

    if (user) {
      if (!mongoose.Types.ObjectId.isValid(user)) {
        return res.status(400).json({
          success: false,
          message: "Geçersiz kullanıcı ID bilgisi.",
        });
      }

      const userExists = await User.findById(user);

      if (!userExists) {
        return res.status(404).json({
          success: false,
          message: "Kullanıcı bulunamadı.",
        });
      }
    }

    const populatedLog = await createAccessLogRecord({
      user,
      door: doorExists,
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

    res.status(201).json({
      success: true,
      message: "Geçiş kaydı başarıyla oluşturuldu.",
      data: populatedLog,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Geçiş kaydı oluşturulurken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/access-logs
const getAccessLogs = async (req, res) => {
  try {
    const {
      userId,
      doorId,
      doorName,
      accessStatus,
      accessMethod,
      resultType,
      search,
      startDate,
      endDate,
    } = req.query;

    const filter = {};

    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
          success: false,
          message: "Geçersiz kullanıcı ID bilgisi.",
        });
      }

      filter.user = userId;
    }

    if (doorId) {
      if (!mongoose.Types.ObjectId.isValid(doorId)) {
        return res.status(400).json({
          success: false,
          message: "Geçersiz kapı ID bilgisi.",
        });
      }

      filter.door = doorId;
    }

    if (accessStatus) {
      filter.accessStatus = accessStatus;
    }

    if (accessMethod) {
      filter.accessMethod = accessMethod;
    }

    if (resultType) {
      // Eski kayıtlarda resultType alanı olmayabilir.
      const legacy = resultType === "successful"
        ? { accessStatus: "granted" }
        : { accessStatus: "denied", user: resultType === "unauthorized" ? null : { $ne: null } };
      filter.$and = [{ $or: [{ resultType }, { resultType: { $exists: false }, ...legacy }] }];
    }
    filter.accessTime = await logWindow(startDate, endDate);

    if (doorName && !doorId) {
      const matchingDoors = await Door.find({
        name: { $regex: "^" + escapeRegex(doorName.trim()) + "$", $options: "i" },
      }).select("_id");
      filter.door = { $in: matchingDoors.map((door) => door._id) };
    }

    if (search?.trim()) {
      const query = escapeRegex(search.trim());
      const matchingUsers = await User.find({
        $or: [
          { $expr: { $regexMatch: {
            input: { $concat: ["$firstName", " ", "$lastName"] }, regex: query, options: "i",
          } } },
          ...(mongoose.isObjectIdOrHexString(search.trim()) ? [{ _id: search.trim() }] : []),
          { cardId: { $regex: query, $options: "i" } },
          { identityNo: { $regex: query, $options: "i" } },
        ],
      }).select("_id");

      filter.$or = [
        { user: { $in: matchingUsers.map((user) => user._id) } },
        { detectedUserName: { $regex: query, $options: "i" } },
        { cardId: { $regex: query, $options: "i" } },
      ];
    }

    const accessLogs = await AccessLog.find(filter)
      .populate("user", "firstName lastName email role cardId identityNo apartmentNo")
      .populate("door", "name code doorType location allowedRoles status deviceCode")
      .sort({ accessTime: -1 });

    res.status(200).json({
      success: true,
      count: accessLogs.length,
      data: accessLogs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Geçiş kayıtları listelenirken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/access-logs/:id
const getAccessLogById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz geçiş kaydı ID bilgisi.",
      });
    }

    const accessLog = await AccessLog.findOne({ _id: id, accessTime: await logWindow() })
      .populate("user", "firstName lastName email role cardId identityNo apartmentNo")
      .populate("door", "name code doorType location allowedRoles status deviceCode");

    if (!accessLog) {
      return res.status(404).json({
        success: false,
        message: "Geçiş kaydı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      data: accessLog,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Geçiş kaydı getirilirken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/access-logs/user/:userId
const getAccessLogsByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kullanıcı ID bilgisi.",
      });
    }

    const accessLogs = await AccessLog.find({ user: userId, accessTime: await logWindow() })
      .populate("user", "firstName lastName email role cardId identityNo apartmentNo")
      .populate("door", "name code doorType location allowedRoles status deviceCode")
      .sort({ accessTime: -1 });

    res.status(200).json({
      success: true,
      count: accessLogs.length,
      data: accessLogs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kullanıcıya ait geçiş kayıtları getirilirken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/access-logs/door/:doorId
const getAccessLogsByDoor = async (req, res) => {
  try {
    const { doorId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(doorId)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kapı ID bilgisi.",
      });
    }

    const accessLogs = await AccessLog.find({ door: doorId, accessTime: await logWindow() })
      .populate("user", "firstName lastName email role cardId identityNo apartmentNo")
      .populate("door", "name code doorType location allowedRoles status deviceCode")
      .sort({ accessTime: -1 });

    res.status(200).json({
      success: true,
      count: accessLogs.length,
      data: accessLogs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kapıya ait geçiş kayıtları getirilirken hata oluştu.",
      error: error.message,
    });
  }
};

module.exports = {
  createAccessLog,
  getAccessLogs,
  getAccessLogById,
  getAccessLogsByUser,
  getAccessLogsByDoor,
};
