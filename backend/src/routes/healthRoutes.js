const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Geçiş Kontrol Sistemi API aktif çalışıyor.",
    service: "backend",
  });
});

module.exports = router;