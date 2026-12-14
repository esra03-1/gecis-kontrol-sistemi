const mongoose = require("mongoose");

const alarmSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Alarm başlığı zorunludur."],
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    userName: {
      type: String,
      trim: true,
      default: "Bilinmeyen Kullanıcı",
    },
    door: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Door",
      default: null,
    },
    doorName: {
      type: String,
      required: [true, "Kapı adı zorunludur."],
      trim: true,
    },
    alarmType: {
      type: String,
      enum: ["unauthorized_card", "expired_permission", "forced_entry", "repeated_failure", "unknown_face"],
      required: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["new", "reviewing", "resolved"],
      default: "new",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    occurredAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Alarm", alarmSchema);
