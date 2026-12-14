const ActivityLog = require("../models/ActivityLog");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getActivityLogs = async (req, res) => {
  try {
    const { search, category, status, startDate, endDate } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.occurredAt = {};
      if (startDate) filter.occurredAt.$gte = new Date(`${startDate}T00:00:00.000`);
      if (endDate) filter.occurredAt.$lte = new Date(`${endDate}T23:59:59.999`);
    }
    if (search?.trim()) {
      const query = escapeRegex(search.trim());
      filter.$or = [
        { actorName: { $regex: query, $options: "i" } },
        { actorEmail: { $regex: query, $options: "i" } },
        { attemptedEmail: { $regex: query, $options: "i" } },
        { description: { $regex: query, $options: "i" } },
        { endpoint: { $regex: query, $options: "i" } },
      ];
    }

    const logs = await ActivityLog.find(filter).sort({ occurredAt: -1 }).limit(500);
    res.status(200).json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sistem işlem kayıtları listelenemedi.",
      error: error.message,
    });
  }
};

module.exports = { getActivityLogs };
