const express = require("express");
const router = express.Router();
const { listPublic: listColours } = require("../controllers/color.controller");
const { listPublic: listPatterns } = require("../controllers/pattern.controller");

// Public: colour palette and patterns
router.get("/colors", listColours);
router.get("/patterns", listPatterns);

module.exports = router;
