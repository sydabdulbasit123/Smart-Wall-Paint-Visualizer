const mongoose = require("mongoose");

// One paint action: a colour or a pattern applied to a selected wall area.
// `selection` keeps the clicks / strokes / polygons (JSON) that made the selection.
const layerSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["colour", "pattern"], default: "colour" },
    hex: { type: String, default: "" },
    finish: { type: String, enum: ["matte", "satin", "glossy"], default: "matte" },
    opacity: { type: Number, min: 0, max: 1, default: 1 },
    brightness: { type: Number, min: -50, max: 50, default: 0 },
    pattern_id: { type: String, default: "" },
    pattern_name: { type: String, default: "" },
    selection: { type: mongoose.Schema.Types.Mixed, default: [] },
  },
  { _id: false },
);

const designSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, trim: true, default: "Design" },
    painted_image_url: { type: String, required: true },
    image_file_id: { type: String, default: "" },
    opacity: { type: Number, default: 1 },
    layers: { type: [layerSchema], default: [] },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Design", designSchema);
