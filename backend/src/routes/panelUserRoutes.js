const express = require("express");
const {
  getPanelUsers,
  createPanelUser,
  updatePanelUser,
  updatePanelUserRole,
  deletePanelUser,
} = require("../controllers/panelUserController");
const { authorizeAny } = require("../middleware/auth");

const router = express.Router();

router
  .route("/")
  .get(...authorizeAny("Rolleri yönetme"), getPanelUsers)
  .post(...authorizeAny("Rolleri yönetme"), createPanelUser);
router.patch("/:id/role", ...authorizeAny("Rolleri yönetme"), updatePanelUserRole);
router
  .route("/:id")
  .put(...authorizeAny("Rolleri yönetme"), updatePanelUser)
  .patch(...authorizeAny("Rolleri yönetme"), updatePanelUser)
  .delete(...authorizeAny("Rolleri yönetme"), deletePanelUser);

module.exports = router;
