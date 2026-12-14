const express = require("express");
const { getRoles, createRole, updateRole, deleteRole } = require("../controllers/roleController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.route("/").get(...authorizeAny("Rolleri yönetme"), getRoles).post(...authorizeAny("Rolleri yönetme"), createRole);
router
  .route("/:id")
  .put(...authorizeAny("Rolleri yönetme"), updateRole)
  .patch(...authorizeAny("Rolleri yönetme"), updateRole)
  .delete(...authorizeAny("Rolleri yönetme"), deleteRole);

module.exports = router;
