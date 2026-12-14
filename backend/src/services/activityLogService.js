const ActivityLog = require("../models/ActivityLog");

const createActivityLog = async ({ actor, ...details }) => {
  const role = actor?.role;
  return ActivityLog.create({
    ...details,
    actor: actor?._id || null,
    actorName: actor?.name || "",
    actorEmail: actor?.email || "",
    actorRole: role?.name || "",
  });
};

module.exports = { createActivityLog };
