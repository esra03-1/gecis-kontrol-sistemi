const express = require("express");
const healthRoutes = require("./healthRoutes");
const userRoutes = require("./userRoutes");
const doorRoutes = require("./doorRoutes");
const accessLogRoutes = require("./accessLogRoutes");
const accessControlRoutes = require("./accessControlRoutes");
const alarmRoutes = require("./alarmRoutes");
const roleRoutes = require("./roleRoutes");
const panelUserRoutes = require("./panelUserRoutes");
const settingRoutes = require("./settingRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const authRoutes = require("./authRoutes");
const activityLogRoutes = require("./activityLogRoutes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/doors", doorRoutes);
router.use("/access-logs", accessLogRoutes);
router.use("/activity-logs", activityLogRoutes);
router.use("/access-control", accessControlRoutes);
router.use("/alarms", alarmRoutes);
router.use("/roles", roleRoutes);
router.use("/panel-users", panelUserRoutes);
router.use("/settings", settingRoutes);
router.use("/dashboard", dashboardRoutes);

module.exports = router;
