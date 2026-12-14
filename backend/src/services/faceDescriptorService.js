const DESCRIPTOR_LENGTH = 128;
const FACE_SAMPLE_LIMIT = 3;
const DEFAULT_DISTANCE_THRESHOLD = 0.55;

const parseFaceDescriptor = (value) => {
  if (!Array.isArray(value) || value.length !== DESCRIPTOR_LENGTH) {
    throw new Error("Geçerli bir yüz şablonu gönderilmelidir.");
  }

  const descriptor = value.map(Number);
  if (descriptor.some((item) => !Number.isFinite(item))) {
    throw new Error("Yüz şablonu yalnızca sayısal değerlerden oluşmalıdır.");
  }

  return descriptor;
};

const getSampleCount = (entity) => {
  const storedCount = Number(entity?.faceSampleCount);
  if (Number.isInteger(storedCount) && storedCount > 0) {
    return Math.min(storedCount, FACE_SAMPLE_LIMIT);
  }
  return Array.isArray(entity?.faceData) && entity.faceData.length === DESCRIPTOR_LENGTH ? 1 : 0;
};

const enrollFaceDescriptor = (entity, descriptorValue) => {
  const descriptor = parseFaceDescriptor(descriptorValue);
  const currentCount = getSampleCount(entity);
  if (currentCount >= FACE_SAMPLE_LIMIT) {
    const error = new Error("En fazla üç yüz örneği kaydedilebilir. Yeni kayıt için mevcut yüz kaydını sıfırlayın.");
    error.code = "MAX_SAMPLES";
    throw error;
  }

  const currentDescriptor =
    Array.isArray(entity.faceData) && entity.faceData.length === DESCRIPTOR_LENGTH
      ? Array.from(entity.faceData, Number)
      : Array(DESCRIPTOR_LENGTH).fill(0);
  const nextCount = currentCount + 1;

  entity.faceData = descriptor.map(
    (value, index) => ((currentDescriptor[index] * currentCount) + value) / nextCount
  );
  entity.faceSampleCount = nextCount;

  return {
    sampleCount: nextCount,
    requiredSampleCount: FACE_SAMPLE_LIMIT,
    ready: nextCount >= FACE_SAMPLE_LIMIT,
  };
};

const descriptorDistance = (left, right) => {
  if (
    !Array.isArray(left) ||
    !Array.isArray(right) ||
    left.length !== DESCRIPTOR_LENGTH ||
    right.length !== DESCRIPTOR_LENGTH
  ) {
    return Number.POSITIVE_INFINITY;
  }

  return Math.sqrt(
    left.reduce((sum, value, index) => sum + ((Number(value) - Number(right[index])) ** 2), 0)
  );
};

const getDistanceThreshold = () => {
  const configured = Number(process.env.FACE_DESCRIPTOR_DISTANCE_THRESHOLD);
  return Number.isFinite(configured) && configured > 0
    ? configured
    : DEFAULT_DISTANCE_THRESHOLD;
};

const findBestFaceMatch = (entities, descriptorValue) => {
  const descriptor = parseFaceDescriptor(descriptorValue);
  const candidates = entities.filter(
    (entity) =>
      getSampleCount(entity) >= FACE_SAMPLE_LIMIT &&
      Array.isArray(entity.faceData) &&
      entity.faceData.length === DESCRIPTOR_LENGTH
  );

  let bestEntity = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const entity of candidates) {
    const distance = descriptorDistance(descriptor, Array.from(entity.faceData, Number));
    if (distance < bestDistance) {
      bestDistance = distance;
      bestEntity = entity;
    }
  }

  const threshold = getDistanceThreshold();
  return {
    entity: bestEntity && bestDistance <= threshold ? bestEntity : null,
    distance: Number.isFinite(bestDistance) ? bestDistance : null,
    enrolledCount: candidates.length,
    threshold,
  };
};

module.exports = {
  DESCRIPTOR_LENGTH,
  FACE_SAMPLE_LIMIT,
  enrollFaceDescriptor,
  findBestFaceMatch,
  getSampleCount,
  parseFaceDescriptor,
};
