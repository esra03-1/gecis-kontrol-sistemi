const express = require("express");
const {
  createAlarm,
  getAlarms,
  getAlarmById,
  updateAlarm,
  deleteAlarm,
} = require("../controllers/alarmController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router
  .route("/")
  .get(...authorizeAny("Alarmları görüntüleme"), getAlarms)
  .post(...authorizeAny("Alarm çözme"), createAlarm);
router
  .route("/:id")
  .get(...authorizeAny("Alarmları görüntüleme"), getAlarmById)
  .put(...authorizeAny("Alarm çözme"), updateAlarm)
  .patch(...authorizeAny("Alarm çözme"), updateAlarm)
  .delete(...authorizeAny("Alarm çözme"), deleteAlarm);

module.exports = router;
