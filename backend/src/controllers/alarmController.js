const mongoose = require("mongoose");
const Alarm = require("../models/Alarm");

const populateAlarm = (query) =>
  query
    .populate("user", "firstName lastName email cardId identityNo")
    .populate("door", "name code location status");

const createAlarm = async (req, res) => {
  try {
    const alarm = await Alarm.create(req.body);
    const populatedAlarm = await populateAlarm(Alarm.findById(alarm._id));
    res.status(201).json({ success: true, message: "Alarm oluşturuldu.", data: populatedAlarm });
  } catch (error) {
    res.status(400).json({ success: false, message: "Alarm oluşturulamadı.", error: error.message });
  }
};

const getAlarms = async (req, res) => {
  try {
    const { priority, status, doorName, search } = req.query;
    const filter = {};
    if (priority) filter.priority = priority;
    if (status) filter.status = status;
    if (doorName) filter.doorName = doorName;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { userName: { $regex: search, $options: "i" } },
        { alarmType: { $regex: search, $options: "i" } },
      ];
    }

    const alarms = await populateAlarm(Alarm.find(filter)).sort({ occurredAt: -1 });
    res.status(200).json({ success: true, count: alarms.length, data: alarms });
  } catch (error) {
    res.status(500).json({ success: false, message: "Alarmlar listelenemedi.", error: error.message });
  }
};

const getAlarmById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz alarm ID bilgisi." });
    }
    const alarm = await populateAlarm(Alarm.findById(req.params.id));
    if (!alarm) return res.status(404).json({ success: false, message: "Alarm bulunamadı." });
    res.status(200).json({ success: true, data: alarm });
  } catch (error) {
    res.status(500).json({ success: false, message: "Alarm getirilemedi.", error: error.message });
  }
};

const updateAlarm = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz alarm ID bilgisi." });
    }
    const updates = { ...req.body };
    if (updates.status === "resolved") updates.resolvedAt = new Date();
    if (updates.status && updates.status !== "resolved") updates.resolvedAt = null;

    const alarm = await populateAlarm(
      Alarm.findByIdAndUpdate(req.params.id, updates, { returnDocument: "after", runValidators: true })
    );
    if (!alarm) return res.status(404).json({ success: false, message: "Alarm bulunamadı." });
    res.status(200).json({ success: true, message: "Alarm güncellendi.", data: alarm });
  } catch (error) {
    res.status(400).json({ success: false, message: "Alarm güncellenemedi.", error: error.message });
  }
};

const deleteAlarm = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Geçersiz alarm ID bilgisi." });
    }
    const alarm = await Alarm.findByIdAndDelete(req.params.id);
    if (!alarm) return res.status(404).json({ success: false, message: "Alarm bulunamadı." });
    res.status(200).json({ success: true, message: "Alarm silindi.", data: alarm });
  } catch (error) {
    res.status(500).json({ success: false, message: "Alarm silinemedi.", error: error.message });
  }
};

module.exports = { createAlarm, getAlarms, getAlarmById, updateAlarm, deleteAlarm };
