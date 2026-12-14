const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const DATA_URL_PATTERN = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

const decodeImageDataUrl = (image) => {
  if (typeof image !== "string") {
    throw new Error("Kamera görüntüsü zorunludur.");
  }

  const match = image.match(DATA_URL_PATTERN);
  if (!match) {
    throw new Error("Görüntü JPEG, PNG veya WebP base64 formatında olmalıdır.");
  }

  const imageBuffer = Buffer.from(match[2], "base64");
  if (!imageBuffer.length) throw new Error("Görüntü verisi boş olamaz.");
  if (imageBuffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Görüntü boyutu 2 MB sınırını aşamaz.");
  }

  return imageBuffer;
};

module.exports = { decodeImageDataUrl, MAX_IMAGE_BYTES };
