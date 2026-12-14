const mongoose = require("mongoose");
const User = require("../models/User");

const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// POST /api/users
const createUser = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      role,
      cardId,
      identityNo,
      apartmentNo,
      isActive,
      faceData,
      faceImagePath,
      faceRegistered,
      faceRegisteredAt,
    } = req.body;

    const user = await User.create({
      firstName,
      lastName,
      email,
      phone,
      role,
      cardId,
      identityNo,
      apartmentNo,
      isActive,
      faceData,
      faceImagePath,
      faceRegistered,
      faceRegisteredAt,
    });

    res.status(201).json({
      success: true,
      message: "Kullanıcı başarıyla oluşturuldu.",
      data: user,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Bu e-posta veya kart numarası zaten kayıtlı.",
        error: error.message,
      });
    }

    res.status(400).json({
      success: false,
      message: "Kullanıcı oluşturulurken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/users
const getUsers = async (req, res) => {
  try {
    const { role, status, search } = req.query;
    const filter = { isDeleted: { $ne: true } };

    if (role) filter.role = role;
    if (status === "active") filter.isActive = true;
    if (status === "passive") filter.isActive = false;

    if (search) {
      const query = escapeRegex(search.trim());
      filter.$or = [
        { firstName: { $regex: query, $options: "i" } },
        { lastName: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
        { cardId: { $regex: query, $options: "i" } },
        { identityNo: { $regex: query, $options: "i" } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kullanıcılar listelenirken hata oluştu.",
      error: error.message,
    });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kullanıcı ID bilgisi.",
      });
    }

    const user = await User.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Kullanıcı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kullanıcı getirilirken hata oluştu.",
      error: error.message,
    });
  }
};

// PUT /api/users/:id
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kullanıcı ID bilgisi.",
      });
    }

    const updatedUser = await User.findOneAndUpdate({ _id: id, isDeleted: { $ne: true } }, req.body, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Güncellenecek kullanıcı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Kullanıcı başarıyla güncellendi.",
      data: updatedUser,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Bu e-posta veya kart numarası zaten kayıtlı.",
        error: error.message,
      });
    }

    res.status(400).json({
      success: false,
      message: "Kullanıcı güncellenirken hata oluştu.",
      error: error.message,
    });
  }
};

// DELETE /api/users/:id
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Geçersiz kullanıcı ID bilgisi.",
      });
    }

    const deletedUser = await User.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true } },
      { isActive: false, isDeleted: true },
      { returnDocument: "after" }
    );

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "Silinecek kullanıcı bulunamadı.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Kullanıcı pasif hale getirildi.",
      data: deletedUser,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Kullanıcı silinirken hata oluştu.",
      error: error.message,
    });
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
};
