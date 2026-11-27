const User = require("../models/user.model");
const Project = require("../models/project.model");
const Design = require("../models/design.model");
const Session = require("../models/session.model");
const Feedback = require("../models/feedback.model");
const Setting = require("../models/setting.model");

const getStats = async (req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [users, projects, designs, newUsers, newDesigns, sessionAgg, ratingAgg, topColours, recentFeedback] =
    await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      Design.countDocuments(),
      User.countDocuments({ createdAt: { $gte: since } }),
      Design.countDocuments({ createdAt: { $gte: since } }),
      Session.aggregate([
        { $project: { d: { $subtract: ["$lastSeenAt", "$startedAt"] } } },
        { $group: { _id: null, avg: { $avg: "$d" }, count: { $sum: 1 } } },
      ]),
      Feedback.aggregate([
        { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]),
      Design.aggregate([
        { $unwind: "$layers" },
        { $match: { "layers.hex": { $ne: "" } } },
        { $group: { _id: "$layers.hex", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Feedback.find().sort({ createdAt: -1 }).limit(5).populate("user", "name"),
    ]);

  res.status(200).json({
    stats: {
      users,
      roomImages: projects,
      designs,
      newUsers,
      newDesigns,
      sessions: sessionAgg[0]?.count || 0,
      avgSessionMinutes: sessionAgg[0] ? Number((sessionAgg[0].avg / 60000).toFixed(1)) : 0,
      avgRating: ratingAgg[0] ? Number(ratingAgg[0].avg.toFixed(1)) : 0,
      feedbackCount: ratingAgg[0]?.count || 0,
      topColours: topColours.map((c) => ({ hex: c._id, count: c.count })),
      recentFeedback,
    },
  });
};

const getUsers = async (req, res) => {
  const [users, projectCounts, designCounts] = await Promise.all([
    User.find().select("-password").sort({ createdAt: -1 }).limit(200),
    Project.aggregate([{ $group: { _id: "$user", n: { $sum: 1 } } }]),
    Design.aggregate([{ $group: { _id: "$user", n: { $sum: 1 } } }]),
  ]);

  const pm = new Map(projectCounts.map((p) => [String(p._id), p.n]));
  const dm = new Map(designCounts.map((d) => [String(d._id), d.n]));

  res.status(200).json({
    users: users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
      projects: pm.get(String(u._id)) || 0,
      designs: dm.get(String(u._id)) || 0,
    })),
  });
};

const getRecentDesigns = async (req, res) => {
  const designs = await Design.find()
    .sort({ createdAt: -1 })
    .limit(30)
    .populate("user", "name email")
    .populate("project", "name");

  res.status(200).json({ designs });
};

const getSettings = async (req, res) => {
  res.status(200).json({ settings: await Setting.getMain() });
};

const updateSettings = async (req, res) => {
  const { siteName, allowRegistration, maxDesignsPerProject, disclaimer } = req.body;
  const data = {};

  if (siteName !== undefined) {
    const value = String(siteName).trim();
    if (!value || value.length > 60) {
      return res.status(400).json({ message: "Site name must be 1-60 characters" });
    }
    data.siteName = value;
  }
  if (allowRegistration !== undefined) data.allowRegistration = Boolean(allowRegistration);
  if (maxDesignsPerProject !== undefined) {
    const n = Number(maxDesignsPerProject);
    if (!Number.isInteger(n) || n < 1 || n > 50) {
      return res.status(400).json({ message: "Max designs must be a whole number from 1 to 50" });
    }
    data.maxDesignsPerProject = n;
  }
  if (disclaimer !== undefined) {
    const value = String(disclaimer).trim();
    if (value.length > 500) {
      return res.status(400).json({ message: "Disclaimer is too long (max 500)" });
    }
    data.disclaimer = value;
  }

  await Setting.getMain();
  const settings = await Setting.findOneAndUpdate({ key: "main" }, data, {
    returnDocument: "after",
  });

  res.status(200).json({ message: "Settings updated", settings });
};

module.exports = { getStats, getUsers, getRecentDesigns, getSettings, updateSettings };
