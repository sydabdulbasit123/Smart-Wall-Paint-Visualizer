const mongoose = require("mongoose");
const Pattern = require("../models/pattern.model");
const imagekit = require("../config/imagekit");

const listPublic = async (req, res) => {
  const patterns = await Pattern.find({ active: true }).sort({ name: 1 });
  res.status(200).json({ patterns });
};

const listAdmin = async (req, res) => {
  const patterns = await Pattern.find().sort({ createdAt: -1 });
  res.status(200).json({ patterns });
};

const createPattern = async (req, res) => {
  const name = req.body.name?.trim();

  if (!name) return res.status(400).json({ message: "Pattern name is required" });
  if (!req.file) return res.status(400).json({ message: "Pattern image is required" });

  const result = await imagekit.upload({
    file: req.file.buffer,
    fileName: `pattern-${Date.now()}-${req.file.originalname}`,
    folder: "/wallstudio/patterns",
  });

  try {
    const scale = Math.min(5, Math.max(0.2, Number(req.body.scale) || 1));
    const pattern = await Pattern.create({
      name,
      description: req.body.description?.trim() || "",
      category: req.body.category?.trim() || "",
      scale,
      image_url: result.url,
      image_file_id: result.fileId,
    });
    res.status(201).json({ message: "Pattern created", pattern });
  } catch (error) {
    await imagekit.deleteFile(result.fileId).catch(() => {});
    throw error;
  }
};

const updatePattern = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid pattern id" });
  }

  const data = {};
  if (req.body.name !== undefined) data.name = String(req.body.name).trim();
  if (req.body.description !== undefined) data.description = String(req.body.description).trim();
  if (req.body.category !== undefined) data.category = String(req.body.category).trim();
  if (req.body.scale !== undefined) {
    data.scale = Math.min(5, Math.max(0.2, Number(req.body.scale) || 1));
  }
  if (req.body.active !== undefined) data.active = Boolean(req.body.active);

  const pattern = await Pattern.findByIdAndUpdate(req.params.id, data, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!pattern) return res.status(404).json({ message: "Pattern not found" });

  res.status(200).json({ message: "Pattern updated", pattern });
};

const deletePattern = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid pattern id" });
  }

  const pattern = await Pattern.findByIdAndDelete(req.params.id);
  if (!pattern) return res.status(404).json({ message: "Pattern not found" });

  if (pattern.image_file_id) {
    await imagekit.deleteFile(pattern.image_file_id).catch(() => {});
  }
  res.status(200).json({ message: "Pattern deleted" });
};

module.exports = { listPublic, listAdmin, createPattern, updatePattern, deletePattern };
