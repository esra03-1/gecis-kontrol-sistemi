const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, "Ad alanı zorunludur."],
      trim: true,
    },

    lastName: {
      type: String,
      required: [true, "Soyad alanı zorunludur."],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "E-posta alanı zorunludur."],
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
    },

    role: {
      type: String,
      enum: ["resident", "manager", "admin"],
      default: "resident",
      required: true,
    },

    cardId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    identityNo: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    apartmentNo: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
      select: false,
    },

    faceData: {
      type: [Number],
      default: [],
    },

    faceSampleCount: {
      type: Number,
      min: 0,
      max: 3,
      default: 0,
    },

    faceImagePath: {
      type: String,
      default: "",
    },

    faceRegistered: {
      type: Boolean,
      default: false,
    },

    faceRegisteredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
