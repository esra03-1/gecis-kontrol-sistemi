const express = require("express");
const { faceLogin, getCurrentUser, login } = require("../controllers/authController");
const {
  deletePanelUserFaceEnrollment,
  enrollPanelUserFace,
  getPanelFaceEnrollments,
} = require("../controllers/panelFaceController");
const { authenticate, authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.post("/login", login);
router.post("/face-login", faceLogin);
router.get(
  "/face-enrollments",
  ...authorizeAny("Rolleri yönetme"),
  getPanelFaceEnrollments
);
router.post(
  "/face-enroll/:panelUserId",
  ...authorizeAny("Rolleri yönetme"),
  enrollPanelUserFace
);
router.delete(
  "/face-enroll/:panelUserId",
  ...authorizeAny("Rolleri yönetme"),
  deletePanelUserFaceEnrollment
);
router.get("/me", authenticate, getCurrentUser);

module.exports = router;
