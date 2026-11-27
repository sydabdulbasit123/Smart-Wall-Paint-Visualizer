const Setting = require("../models/setting.model");
const Session = require("../models/session.model");
const Feedback = require("../models/feedback.model");

const SESSION_GAP_MS = 30 * 60 * 1000;

const getPublicSettings = async (req, res) => {
  const s = await Setting.getMain();
  res.status(200).json({
    settings: {
      siteName: s.siteName,
      allowRegistration: s.allowRegistration,
      disclaimer: s.disclaimer,
    },
  });
};

// Heartbeat: keeps the current session's lastSeenAt fresh (used for average session duration)
const ping = async (req, res) => {
  const now = new Date();
  const latest = await Session.findOne({ user: req.user.id }).sort({ startedAt: -1 });

  if (!latest || now - latest.lastSeenAt > SESSION_GAP_MS) {
    await Session.create({ user: req.user.id, startedAt: now, lastSeenAt: now });
  } else {
    latest.lastSeenAt = now;
    await latest.save();
  }

  res.status(200).json({ ok: true });
};

const submitFeedback = async (req, res) => {
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim().slice(0, 500);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be from 1 to 5" });
  }

  await Feedback.create({ user: req.user.id, rating, comment });
  res.status(201).json({ message: "Thanks for your feedback!" });
};

module.exports = { getPublicSettings, ping, submitFeedback };
