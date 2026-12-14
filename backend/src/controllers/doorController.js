const SystemSetting = require("../models/SystemSetting");
const mongoose = require("mongoose");
const Door = require("../models/Door");

const normalizeDoorPayload = (payload) => {
  const normalized = { ...payload };

  if (normalized.status) {
    normalized.isActive = normalized.status !== "passive";
  } else if (typeof normalized.isActive === "boolean") {
    normalized.status = normalized.isActive ? "active" : "passive";
  }

  return normalized;
};

// POST /api/doors
const createDoor = async (req, res) => {
  try {
    const {
      name,
      code,
      doorType,
      status,
      location,
      allowedRoles,
      deviceCode,
      authorizedGroup,
      lastMovement,
      description,
    } = normalizeDoorPayload(req.body);

    const initialStatus = status || (await SystemSetting.current()).defaultLockMode;
    const door = await Door.create({
      name,
      code,
      doorType,
      status: initialStatus,
      isActive: initialStatus !== "passive",
      location,
      allowedRoles,
      deviceCode,
      authorizedGroup,
      lastMovement,
      description,
    });

    res.status(201).json({
      success: true,
      message: "Kapı başarıyla oluşturuldu.",
      data: door,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Bu kapı kodu zaten kayıtlı.",
        error: error.message,
      });
    }

    res.status(400).json({
      success: false,
      message: "Kapı oluşturulurken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/doors
const getDoors = async (req, res) => {
  try {
    const query = Door.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 });
    if (!req.authUser.role.permissions.includes("Kapıları görüntüleme")) query.select("name");
    const doors = await query;

    res.status(200).json({
      success: true,
      count: doors.length,
      data: doors,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kapılar listelenirken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/doors/:id
const getDoorById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kapı ID bilgisi.",
      });
    }

    const door = await Door.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!door) {
      return res.status(404).json({
        success: false,
        message: "Kapı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      data: door,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kapı getirilirken hata oluştu.",
      error: error.message,
    });
  }
};

// PUT /api/doors/:id
const updateDoor = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kapı ID bilgisi.",
      });
    }

    const updatedDoor = await Door.findOneAndUpdate({ _id: id, isDeleted: { $ne: true } }, normalizeDoorPayload(req.body), {
      returnDocument: "after",
      runValidators: true,
    });

    if (!updatedDoor) {
      return res.status(404).json({
        success: false,
        message: "Güncellenecek kapı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Kapı başarıyla güncellendi.",
      data: updatedDoor,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Bu kapı kodu zaten kayıtlı.",
        error: error.message,
      });
    }

    res.status(400).json({
      success: false,
      message: "Kapı güncellenirken hata oluştu.",
      error: error.message,
    });
  }
};

// DELETE /api/doors/:id
const deleteDoor = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kapı ID bilgisi.",
      });
    }

    const deletedDoor = await Door.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true } },
      { isActive: false, status: "passive", isDeleted: true },
      { returnDocument: "after" }
    );

    if (!deletedDoor) {
      return res.status(404).json({
        success: false,
        message: "Silinecek kapı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Kapı pasif hale getirildi.",
      data: deletedDoor,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kapı silinirken hata oluştu.",
      error: error.message,
    });
  }
};

module.exports = {
  createDoor,
  getDoors,
  getDoorById,
  updateDoor,
  deleteDoor,
};
