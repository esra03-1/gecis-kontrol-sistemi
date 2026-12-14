const SystemSetting = require("../models/SystemSetting");

const getSystemSettings = async (_req, res) => {
  try {
    const settings = await SystemSetting.findOneAndUpdate(
      { key: "default" },
      { $setOnInsert: { key: "default" } },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    );
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: "Sistem ayarları getirilemedi.", error: error.message });
  }
};

const updateSystemSettings = async (req, res) => {
  try {
    const settings = await SystemSetting.findOneAndUpdate(
      { key: "default" },
      { $set: Object.fromEntries(
        ["sessionTimeout", "alarmNotifications", "defaultLockMode", "logRetentionDays"]
          .filter(key => req.body[key] !== undefined)
          .map(key => [key, req.body[key]])
      ) },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(200).json({ success: true, message: "Sistem ayarları kaydedildi.", data: settings });
  } catch (error) {
    res.status(400).json({ success: false, message: "Sistem ayarları kaydedilemedi.", error: error.message });
  }
};

module.exports = { getSystemSettings, updateSystemSettings };
