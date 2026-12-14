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
      max: 43200,
      validate: Number.isInteger,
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
      max: 36500,
      validate: Number.isInteger,
      default: 180,
    },
  },
  { timestamps: true }
);

systemSettingSchema.statics.current = async function () {
  return (await this.findOne({ key: "default" }).lean()) || new this().toObject();
};

module.exports = mongoose.model("SystemSetting", systemSettingSchema);
