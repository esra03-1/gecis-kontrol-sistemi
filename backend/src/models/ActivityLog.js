const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PanelUser",
      default: null,
    },
    actorName: { type: String, trim: true, default: "" },
    actorEmail: { type: String, trim: true, lowercase: true, default: "" },
    actorRole: { type: String, trim: true, default: "" },
    category: {
      type: String,
      enum: ["authentication", "user", "door", "alarm", "role", "panel_user", "settings"],
      required: true,
    },
    action: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["successful", "failed"],
      required: true,
    },
    statusCode: { type: Number, required: true },
    method: { type: String, required: true, trim: true },
    endpoint: { type: String, required: true, trim: true },
    targetId: { type: String, trim: true, default: "" },
    changedFields: [{ type: String, trim: true }],
    attemptedEmail: { type: String, trim: true, lowercase: true, default: "" },
    ipAddress: { type: String, trim: true, default: "" },
    userAgent: { type: String, trim: true, default: "" },
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

activityLogSchema.index({ occurredAt: -1 });
activityLogSchema.index({ actor: 1, occurredAt: -1 });
activityLogSchema.index({ category: 1, status: 1, occurredAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
