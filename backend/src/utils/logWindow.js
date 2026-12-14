const SystemSetting = require("../models/SystemSetting");

// Paneldeki gün sınırlarını Türkiye saatine göre hesapla. Arşiv belgelerini silme.
const logWindow = async (start, end) => {
  const { logRetentionDays } = await SystemSetting.current();
  const cutoff = Date.now() - logRetentionDays * 86400000;
  const from = start ? Date.parse(start + "T00:00:00.000+03:00") : cutoff;
  const range = { $gte: new Date(Math.max(from, cutoff)) };
  if (end) range.$lte = new Date(end + "T23:59:59.999+03:00");
  return range;
};

module.exports = { logWindow };
