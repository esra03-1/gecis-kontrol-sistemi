const express = require("express");
const { getSystemSettings, updateSystemSettings } = require("../controllers/settingController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router
  .route("/")
  .get(...authorizeAny("Sistem ayarlarını değiştirme"), getSystemSettings)
  .put(...authorizeAny("Sistem ayarlarını değiştirme"), updateSystemSettings)
  .patch(...authorizeAny("Sistem ayarlarını değiştirme"), updateSystemSettings);

module.exports = router;
