const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const { getPublicSettings, ping, submitFeedback } = require("../controllers/meta.controller");

router.get("/settings", getPublicSettings);
router.post("/ping", authMiddleware, ping);
router.post("/feedback", authMiddleware, submitFeedback);

module.exports = router;
