const mongoose = require("mongoose");

const patternSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "" },
    image_url: { type: String, required: true },
    image_file_id: { type: String, default: "" },
    scale: { type: Number, default: 1, min: 0.2, max: 5 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Pattern", patternSchema);
