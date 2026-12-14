const express = require("express");

const {
  checkAccessPermission,
} = require("../controllers/accessControlController");
const { detectFace } = require("../controllers/faceDetectionController");
const {
  deleteUserFaceEnrollment,
  enrollUserFace,
  getFaceEnrollments,
  recognizeUserFace,
} = require("../controllers/faceRecognitionController");
const { authenticate, authorizeAny } = require("../middleware/auth");

const router = express.Router();

router.post("/check", authenticate, checkAccessPermission);
router.post("/face-detect", authenticate, detectFace);
router.post("/face-recognize", authenticate, recognizeUserFace);
router.get("/face-enrollments", ...authorizeAny("Kullanıcı düzenleme"), getFaceEnrollments);
router.post(
  "/face-enroll/:userId",
  ...authorizeAny("Kullanıcı düzenleme"),
  enrollUserFace
);
router.delete(
  "/face-enroll/:userId",
  ...authorizeAny("Kullanıcı düzenleme"),
  deleteUserFaceEnrollment
);

module.exports = router;
