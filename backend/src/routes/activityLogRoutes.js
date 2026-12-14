const express = require("express");
const { getActivityLogs } = require("../controllers/activityLogController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.get("/", ...authorizeAny("Logları görüntüleme"), getActivityLogs);

module.exports = router;
