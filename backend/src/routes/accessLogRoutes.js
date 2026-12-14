const express = require("express");

const {
  createAccessLog,
  getAccessLogs,
  getAccessLogById,
  getAccessLogsByUser,
  getAccessLogsByDoor,
} = require("../controllers/accessLogController");
const { authenticate, authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, createAccessLog);
router.get("/", ...authorizeAny("Logları görüntüleme"), getAccessLogs);
router.get("/user/:userId", ...authorizeAny("Logları görüntüleme"), getAccessLogsByUser);
router.get("/door/:doorId", ...authorizeAny("Logları görüntüleme"), getAccessLogsByDoor);
router.get("/:id", ...authorizeAny("Logları görüntüleme"), getAccessLogById);

module.exports = router;
