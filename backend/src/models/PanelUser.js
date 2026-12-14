const mongoose = require("mongoose");

const panelUserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Ad soyad zorunludur."],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "E-posta zorunludur."],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, "Şifre zorunludur."],
      select: false,
    },
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "passive"],
      default: "active",
    },
    lastLogin: {
      type: Date,
      default: null,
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
    faceEnrollmentUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PanelUser", panelUserSchema);
