const mongoose = require("mongoose");
const Color = require("../models/color.model");

const clean = (body) => {
  const out = {};
  if (body.name !== undefined) out.name = String(body.name).trim();
  if (body.hex !== undefined) out.hex = String(body.hex).trim().toUpperCase();
  if (body.brand !== undefined) out.brand = String(body.brand).trim();
  if (Array.isArray(body.finishes)) {
    out.finishes = body.finishes.filter((f) => Color.FINISHES.includes(f));
  }
  if (Array.isArray(body.tags)) {
    out.tags = body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
  }
  if (body.active !== undefined) out.active = Boolean(body.active);
  return out;
};

const listPublic = async (req, res) => {
  const colours = await Color.find({ active: true }).sort({ name: 1 });
  res.status(200).json({ colours });
};

const listAdmin = async (req, res) => {
  const colours = await Color.find().sort({ createdAt: -1 });
  res.status(200).json({ colours });
};

const createColour = async (req, res) => {
  try {
    const data = clean(req.body);
    if (!data.name || !data.hex) {
      return res.status(400).json({ message: "Name and hex are required" });
    }
    if (!data.finishes || data.finishes.length === 0) data.finishes = Color.FINISHES;

    const colour = await Color.create(data);
    res.status(201).json({ message: "Colour created", colour });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
};

const updateColour = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid colour id" });
  }

  try {
    const data = clean(req.body);
    if (data.finishes && data.finishes.length === 0) data.finishes = Color.FINISHES;

    const colour = await Color.findByIdAndUpdate(req.params.id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!colour) return res.status(404).json({ message: "Colour not found" });

    res.status(200).json({ message: "Colour updated", colour });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
};

const deleteColour = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid colour id" });
  }
  const colour = await Color.findByIdAndDelete(req.params.id);
  if (!colour) return res.status(404).json({ message: "Colour not found" });
  res.status(200).json({ message: "Colour deleted" });
};

module.exports = { listPublic, listAdmin, createColour, updateColour, deleteColour };
