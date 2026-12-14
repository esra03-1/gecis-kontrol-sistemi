const mongoose = require("mongoose");

const accessLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    door: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Door",
      required: true,
    },

    accessMethod: {
      type: String,
      enum: ["face", "card", "password", "manual"],
      required: true,
    },

    accessStatus: {
      type: String,
      enum: ["granted", "denied"],
      required: true,
    },

    resultType: {
      type: String,
      enum: ["successful", "rejected", "unauthorized"],
      default: function () {
        if (this.accessStatus === "granted") return "successful";
        return this.user ? "rejected" : "unauthorized";
      },
    },

    securityLevel: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: function () {
        if (this.accessStatus === "granted") return "low";
        return this.user ? "high" : "critical";
      },
    },

    accessTime: {
      type: Date,
      default: Date.now,
    },

    reason: {
      type: String,
      trim: true,
      default: "",
    },

    detectedUserName: {
      type: String,
      trim: true,
      default: "",
    },

    cardId: {
      type: String,
      trim: true,
      default: "",
    },

    confidenceScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    deviceInfo: {
      type: String,
      trim: true,
      default: "",
    },

    imagePath: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("AccessLog", accessLogSchema);
