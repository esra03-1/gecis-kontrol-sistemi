export const loadFaceApi = () => import('face-api.js');

const MODELS_URL = '/models';
const DETECTION_OPTIONS = {
  inputSize: 320,
  scoreThreshold: 0.35,
};

let modelsPromise;

export const loadFaceDescriptorModels = () => {
  if (!modelsPromise) {
    modelsPromise = loadFaceApi().then(faceapi => Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL),
    ])).catch((error) => {
      modelsPromise = undefined;
      throw error;
    });
  }

  return modelsPromise;
};

export const extractFaceDescriptor = async (source) => {
  await loadFaceDescriptorModels();

  const faceapi = await loadFaceApi();
  const faces = await faceapi
    .detectAllFaces(source, new faceapi.TinyFaceDetectorOptions(DETECTION_OPTIONS))
    .withFaceLandmarks()
    .withFaceDescriptors();

  if (faces.length === 0) {
    throw new Error('Görüntüde yüz algılanamadı. Kameraya dönüp tekrar deneyin.');
  }
  if (faces.length > 1) {
    throw new Error('Görüntüde birden fazla yüz algılandı. Kamerada yalnızca kayıt yapılacak kişi bulunmalıdır.');
  }

  return Array.from(faces[0].descriptor);
};
