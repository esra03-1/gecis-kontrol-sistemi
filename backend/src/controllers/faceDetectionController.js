const { detectFaces } = require("../services/faceDetectionService");
const { decodeImageDataUrl } = require("../utils/faceImage");

// POST /api/access-control/face-detect
const detectFace = async (req, res) => {
  let imageBuffer;
  try {
    imageBuffer = decodeImageDataUrl(req.body?.image);
  } catch (error) {
    return res.status(400).json({
      success: false,
      faceDetected: false,
      message: error.message,
    });
  }

  try {
    const detection = await detectFaces(imageBuffer);
    const faceDetected = detection.faceCount > 0;

    return res.status(200).json({
      success: true,
      faceDetected,
      message: faceDetected
        ? `${detection.faceCount} yüz algılandı.`
        : "Görüntüde yüz algılanamadı.",
      data: {
        faceDetected,
        faceCount: detection.faceCount,
        faces: detection.faces,
        imageWidth: detection.imageWidth,
        imageHeight: detection.imageHeight,
      },
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      faceDetected: false,
      message: "OpenCV yüz algılama servisi kullanılamıyor.",
      error: error.message,
    });
  }
};

module.exports = { detectFace };
