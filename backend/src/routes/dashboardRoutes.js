const express = require("express");
const { getDashboardSummary } = require("../controllers/dashboardController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.get("/summary", ...authorizeAny("Ana Panel görüntüleme"), getDashboardSummary);

module.exports = router;
