const mongoose = require("mongoose");

const doorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Kapı adı zorunludur."],
      trim: true,
    },

    code: {
      type: String,
      required: [true, "Kapı kodu zorunludur."],
      unique: true,
      uppercase: true,
      trim: true,
    },

    doorType: {
      type: String,
      enum: ["general", "manager", "door", "turnstile", "barrier"],
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "locked", "maintenance", "passive"],
      default: "active",
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    allowedRoles: {
      type: [String],
      enum: ["resident", "manager", "admin"],
      default: ["resident", "manager", "admin"],
    },

    deviceCode: {
      type: String,
      trim: true,
      default: "",
    },

    authorizedGroup: {
      type: String,
      trim: true,
      default: "Tüm Kullanıcılar",
    },

    lastMovement: {
      type: Date,
      default: Date.now,
    },

    description: {
      type: String,
      trim: true,
      default: "",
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
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Door", doorSchema);
