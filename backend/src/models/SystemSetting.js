const mongoose = require("mongoose");

const systemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: "default",
    },
    sessionTimeout: {
      type: Number,
      min: 5,
      default: 30,
    },
    alarmNotifications: {
      type: Boolean,
      default: true,
    },
    defaultLockMode: {
      type: String,
      enum: ["active", "locked", "passive"],
      default: "active",
    },
    logRetentionDays: {
      type: Number,
      min: 30,
      default: 180,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SystemSetting", systemSettingSchema);
