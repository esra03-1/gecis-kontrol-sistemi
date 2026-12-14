const express = require("express");

const {
  createDoor,
  getDoors,
  getDoorById,
  updateDoor,
  deleteDoor,
} = require("../controllers/doorController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.post("/", ...authorizeAny("Kapı ekleme"), createDoor);
router.get("/", ...authorizeAny("Kapıları görüntüleme", "Logları görüntüleme"), getDoors);
router.get("/:id", ...authorizeAny("Kapıları görüntüleme"), getDoorById);
router.put("/:id", ...authorizeAny("Kapı düzenleme"), updateDoor);
router.delete("/:id", ...authorizeAny("Kapı silme"), deleteDoor);

module.exports = router;
