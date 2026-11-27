const User = require("../models/user.model");

// Use after authMiddleware. Role is read from the DB so a stale token cannot keep admin rights.
const adminMiddleware = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("role");
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = adminMiddleware;
