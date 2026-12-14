const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const SCRIPT_PATH = path.resolve(
  __dirname,
  "../../face-recognition/detect_face_image.py"
);
const USER_DATASET_ROOT = path.resolve(
  __dirname,
  "../../face-recognition/dataset/users"
);
const PANEL_USER_DATASET_ROOT = path.resolve(
  __dirname,
  "../../face-recognition/dataset/panel-users"
);
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const FACE_SAMPLE_LIMIT = 3;

const getPositiveNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const getMinimumSampleCount = () => FACE_SAMPLE_LIMIT;

const getPythonExecutable = () => {
  const configuredPath = String(process.env.FACE_RECOGNITION_PYTHON || "").trim();
  if (configuredPath) return configuredPath;

  const localExecutable = path.resolve(
    __dirname,
    process.platform === "win32"
      ? "../../face-recognition/.venv/Scripts/python.exe"
      : "../../face-recognition/.venv/bin/python"
  );

  if (fs.existsSync(localExecutable)) return localExecutable;
  return process.platform === "win32" ? "python" : "python3";
};

const runFaceScript = (mode, imageBuffer, args = []) =>
  new Promise((resolve, reject) => {
    const processHandle = spawn(
      getPythonExecutable(),
      [SCRIPT_PATH, mode, ...args],
      {
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      }
    );
    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      callback(value);
    };

    const timeout = setTimeout(() => {
      processHandle.kill();
      finish(reject, new Error("OpenCV yüz analizi zaman aşımına uğradı."));
    }, 15000);

    processHandle.stdout.setEncoding("utf8");
    processHandle.stderr.setEncoding("utf8");
    processHandle.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    processHandle.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    processHandle.on("error", (error) => {
      finish(
        reject,
        new Error(`OpenCV Python çalıştırıcısı başlatılamadı: ${error.message}`)
      );
    });

    processHandle.on("close", (code) => {
      if (settled) return;

      let result;
      try {
        result = JSON.parse(stdout.trim());
      } catch (_error) {
        return finish(
          reject,
          new Error(stderr.trim() || "OpenCV geçersiz bir yanıt döndürdü.")
        );
      }

      if (code !== 0 || result.success === false) {
        const error = new Error(
          result.error || stderr.trim() || "OpenCV yüz analizi başarısız oldu."
        );
        error.code = result.code || "OPENCV_ERROR";
        return finish(reject, error);
      }

      return finish(resolve, result);
    });

    processHandle.stdin.on("error", (error) => {
      finish(reject, new Error(`Görüntü OpenCV'ye aktarılamadı: ${error.message}`));
    });
    processHandle.stdin.end(imageBuffer);
  });

const detectFaces = (imageBuffer) => runFaceScript("detect", imageBuffer);

const enrollFaceInDataset = (datasetRoot, userId, imageBuffer) =>
  runFaceScript("enroll", imageBuffer, [
    "--dataset",
    datasetRoot,
    "--user-id",
    userId,
    "--max-samples",
    String(FACE_SAMPLE_LIMIT),
  ]);

const recognizeFaceInDataset = (
  datasetRoot,
  imageBuffer,
  threshold,
  minSamples = 1
) =>
  runFaceScript("recognize", imageBuffer, [
    "--dataset",
    datasetRoot,
    "--threshold",
    String(threshold),
    "--min-samples",
    String(minSamples),
  ]);

const enrollFace = (userId, imageBuffer) =>
  enrollFaceInDataset(USER_DATASET_ROOT, userId, imageBuffer);

const enrollPanelFace = (panelUserId, imageBuffer) =>
  enrollFaceInDataset(PANEL_USER_DATASET_ROOT, panelUserId, imageBuffer);

const recognizeFace = (imageBuffer) =>
  recognizeFaceInDataset(
    USER_DATASET_ROOT,
    imageBuffer,
    getPositiveNumber(process.env.FACE_RECOGNITION_THRESHOLD, 70),
    getMinimumSampleCount()
  );

const recognizePanelFace = (imageBuffer) =>
  recognizeFaceInDataset(
    PANEL_USER_DATASET_ROOT,
    imageBuffer,
    getPositiveNumber(process.env.FACE_LOGIN_THRESHOLD, 55),
    getMinimumSampleCount()
  );

const getEnrollmentSummaryFromDataset = async (datasetRoot) => {
  await fs.promises.mkdir(datasetRoot, { recursive: true });
  const entries = await fs.promises.readdir(datasetRoot, { withFileTypes: true });
  const summary = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || !/^[a-f\d]{24}$/i.test(entry.name)) continue;
    const userDirectory = path.join(datasetRoot, entry.name);
    const files = await fs.promises.readdir(userDirectory, { withFileTypes: true });
    const sampleCount = Math.min(
      FACE_SAMPLE_LIMIT,
      files.filter(
        (file) => file.isFile() && IMAGE_EXTENSIONS.has(path.extname(file.name).toLowerCase())
      ).length
    );
    if (sampleCount) summary.push({ userId: entry.name, sampleCount });
  }

  return summary;
};

const getEnrollmentSummary = () =>
  getEnrollmentSummaryFromDataset(USER_DATASET_ROOT);

const getPanelEnrollmentSummary = () =>
  getEnrollmentSummaryFromDataset(PANEL_USER_DATASET_ROOT);

const removeFaceEnrollmentFromDataset = async (datasetRoot, userId) => {
  if (!/^[a-f\d]{24}$/i.test(userId)) throw new Error("Geçersiz kullanıcı ID bilgisi.");
  const userDirectory = path.resolve(datasetRoot, userId);
  if (path.dirname(userDirectory) !== datasetRoot) {
    throw new Error("Yüz kaydı dizini doğrulanamadı.");
  }
  await fs.promises.rm(userDirectory, { recursive: true, force: true });
};

const removeFaceEnrollment = (userId) =>
  removeFaceEnrollmentFromDataset(USER_DATASET_ROOT, userId);

const removePanelFaceEnrollment = (panelUserId) =>
  removeFaceEnrollmentFromDataset(PANEL_USER_DATASET_ROOT, panelUserId);

module.exports = {
  DATASET_ROOT: USER_DATASET_ROOT,
  USER_DATASET_ROOT,
  PANEL_USER_DATASET_ROOT,
  detectFaces,
  enrollFace,
  enrollPanelFace,
  recognizeFace,
  recognizePanelFace,
  getEnrollmentSummary,
  getPanelEnrollmentSummary,
  removeFaceEnrollment,
  removePanelFaceEnrollment,
  getMinimumSampleCount,
  FACE_SAMPLE_LIMIT,
};
