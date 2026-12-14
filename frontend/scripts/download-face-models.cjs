
/**
 * face-api.js model downloader
 * Downloads required model files from the official face-api.js GitHub releases.
 * Run once: node scripts/download-face-models.cjs
 */

const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
const MODELS_DIR = path.join(__dirname, '..', 'public', 'models');

const MODEL_FILES = [
  // Tiny Face Detector — fast real-time detection
  'tiny_face_detector_model-weights_manifest.json',
  'tiny_face_detector_model-shard1',

  // Face Landmark 68 — needed for expression model
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1',

  // Face Expression (Emotion Detection)
  'face_expression_model-weights_manifest.json',
  'face_expression_model-shard1',

  // Face Recognition — descriptor for backend matching
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1',
  'face_recognition_model-shard2',
];

async function main() {
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  for (const file of MODEL_FILES) {
    const dest = path.join(MODELS_DIR, file);
    const response = await fetch(BASE_URL + '/' + file, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(file + ' HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length) throw new Error(file + ' boş');
    if (file.endsWith('.json')) JSON.parse(bytes.toString());
    fs.writeFileSync(dest + '.tmp', bytes);
    fs.renameSync(dest + '.tmp', dest);
    console.log(file + ' indirildi');
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
