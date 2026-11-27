const mongoose = require("mongoose");

const FINISHES = ["matte", "satin", "glossy"];

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: {
      type: String,
      required: true,
      uppercase: true,
      match: [/^#[0-9A-F]{6}$/, "Hex must look like #AABBCC"],
    },
    brand: { type: String, trim: true, default: "" },
    finishes: { type: [String], enum: FINISHES, default: FINISHES },
    tags: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const Color = mongoose.model("Color", colorSchema);
Color.FINISHES = FINISHES;

module.exports = Color;
