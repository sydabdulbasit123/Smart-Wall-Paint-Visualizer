const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const upload = require("../middlewares/upload.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const {
  createDesign,
  getDesigns,
  deleteDesign,
} = require("../controllers/design.controller");
const {
  createProject,
  getProjects,
  getSingleProject,
  updateProject,
  deleteProject,
  saveVisualizer,
  getVisualizer,
  resetVisualizer,
} = require("../controllers/project.controller");

// Reject malformed ids with 400 instead of a Mongoose CastError (500)
router.param("designId", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid design id" });
  }
  next();
});

router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid project id" });
  }
  next();
});

router.post("/create", authMiddleware, upload.single("image"), createProject);
router.get("/all", authMiddleware, getProjects);
router.get("/:id", authMiddleware, getSingleProject);
router.patch("/:id", authMiddleware, updateProject);
router.delete("/:id", authMiddleware, deleteProject);
router.patch(
  "/:id/visualize",
  authMiddleware,
  upload.single("image"),
  saveVisualizer,
);
router.get("/:id/visualize", authMiddleware, getVisualizer);

// Multiple design trials per project
router.post("/:id/designs", authMiddleware, upload.single("image"), createDesign);
router.get("/:id/designs", authMiddleware, getDesigns);
router.delete("/:id/designs/:designId", authMiddleware, deleteDesign);
router.patch("/:id/visualize/reset", authMiddleware, resetVisualizer);

module.exports = router;
