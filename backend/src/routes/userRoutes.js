const express = require("express");

const {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.post("/", ...authorizeAny("Kullanıcı ekleme"), createUser);
router.get("/", ...authorizeAny("Kullanıcıları görüntüleme", "Kullanıcı düzenleme"), getUsers);
router.get("/:id", ...authorizeAny("Kullanıcıları görüntüleme"), getUserById);
router.put("/:id", ...authorizeAny("Kullanıcı düzenleme"), updateUser);
router.delete("/:id", ...authorizeAny("Kullanıcı silme"), deleteUser);

module.exports = router;
