const express = require("express");

const {
  createDoor,
  getDoors,
  getDoorById,
  updateDoor,
  deleteDoor,
} = require("../controllers/doorController");
const { authenticate, authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.post("/", ...authorizeAny("Kapı ekleme"), createDoor);
router.get("/", authenticate, getDoors);
router.get("/:id", authenticate, getDoorById);
router.put("/:id", ...authorizeAny("Kapı düzenleme"), updateDoor);
router.delete("/:id", ...authorizeAny("Kapı silme"), deleteDoor);

module.exports = router;
