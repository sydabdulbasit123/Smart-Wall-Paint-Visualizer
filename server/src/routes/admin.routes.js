const express = require("express");
const router = express.Router();
const upload = require("../middlewares/upload.middleware");
const admin = require("../controllers/admin.controller");
const colour = require("../controllers/color.controller");
const pattern = require("../controllers/pattern.controller");

// Mounted in app.js behind authMiddleware + adminMiddleware
router.get("/stats", admin.getStats);
router.get("/users", admin.getUsers);
router.get("/designs", admin.getRecentDesigns);
router.get("/settings", admin.getSettings);
router.patch("/settings", admin.updateSettings);

router.get("/colors", colour.listAdmin);
router.post("/colors", colour.createColour);
router.patch("/colors/:id", colour.updateColour);
router.delete("/colors/:id", colour.deleteColour);

router.get("/patterns", pattern.listAdmin);
router.post("/patterns", upload.single("image"), pattern.createPattern);
router.patch("/patterns/:id", pattern.updatePattern);
router.delete("/patterns/:id", pattern.deletePattern);

module.exports = router;
