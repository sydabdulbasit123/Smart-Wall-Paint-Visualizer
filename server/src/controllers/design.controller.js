const Project = require("../models/project.model");
const Design = require("../models/design.model");
const Setting = require("../models/setting.model");
const imagekit = require("../config/imagekit");

const HEX = /^#[0-9a-f]{6}$/i;
const FINISHES = ["matte", "satin", "glossy"];

const safeDeleteFile = async (fileId) => {
  if (!fileId) return;
  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    console.log("ImageKit delete error:", error.message);
  }
};

const num = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const sanitizeLayers = (raw) => {
  let list;
  try {
    list = JSON.parse(raw || "[]");
  } catch {
    return null;
  }
  if (!Array.isArray(list) || list.length > 30) return null;

  return list.map((l) => ({
    type: l.type === "pattern" ? "pattern" : "colour",
    hex: HEX.test(l.hex) ? l.hex.toUpperCase() : "",
    finish: FINISHES.includes(l.finish) ? l.finish : "matte",
    opacity: num(l.opacity, 0, 1, 1),
    brightness: num(l.brightness, -50, 50, 0),
    pattern_id: typeof l.pattern_id === "string" ? l.pattern_id.slice(0, 40) : "",
    pattern_name: typeof l.pattern_name === "string" ? l.pattern_name.slice(0, 80) : "",
    selection: Array.isArray(l.selection) ? l.selection.slice(0, 200) : [],
  }));
};

const findOwnProject = (req) =>
  Project.findOne({ _id: req.params.id, user: req.user.id });

// Designs saved with the old single-design flow become a normal Design record
const migrateLegacy = async (project) => {
  const v = project.visualizer;
  if (!v?.painted_image_url || !v.image_file_id) return;

  await Design.create({
    project: project._id,
    user: project.user,
    name: "Earlier design",
    painted_image_url: v.painted_image_url,
    image_file_id: v.image_file_id,
    opacity: v.opacity ?? 1,
    layers: [
      {
        type: "colour",
        hex: HEX.test(v.colour) ? v.colour.toUpperCase() : "",
        opacity: v.opacity ?? 1,
      },
    ],
  });

  project.visualizer.image_file_id = "";
  await project.save();
};

// project.visualizer mirrors the newest design (used by the gallery cards)
const syncMirror = async (project) => {
  const latest = await Design.findOne({ project: project._id }).sort({ createdAt: -1 });
  const firstHex = latest?.layers.find((l) => l.hex)?.hex;

  project.visualizer.painted_image_url = latest ? latest.painted_image_url : "";
  project.visualizer.image_file_id = "";
  project.visualizer.colour = firstHex || "#FFFFFF";
  project.visualizer.opacity = latest ? latest.opacity : 1;
  await project.save();
};

const createDesign = async (req, res) => {
  let newFileId = "";

  try {
    const project = await findOwnProject(req);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (!req.file) {
      return res.status(400).json({ message: "Painted image is required" });
    }

    await migrateLegacy(project);

    const settings = await Setting.getMain();
    const count = await Design.countDocuments({ project: project._id });

    if (count >= settings.maxDesignsPerProject) {
      return res.status(400).json({
        message: `You can keep up to ${settings.maxDesignsPerProject} designs per project. Delete one first.`,
      });
    }

    const layers = sanitizeLayers(req.body.layers);
    if (!layers || layers.length === 0) {
      return res
        .status(400)
        .json({ message: "Apply at least one colour or pattern before saving" });
    }

    const name = (req.body.name || "").trim().slice(0, 60) || `Design ${count + 1}`;

    const result = await imagekit.upload({
      file: req.file.buffer,
      fileName: `visual-${Date.now()}.jpg`,
      folder: "/wallstudio/visuals",
    });
    newFileId = result.fileId;

    const design = await Design.create({
      project: project._id,
      user: req.user.id,
      name,
      painted_image_url: result.url,
      image_file_id: result.fileId,
      opacity: layers[layers.length - 1].opacity,
      layers,
    });

    await syncMirror(project);

    return res.status(201).json({ message: "Design saved successfully", design });
  } catch (error) {
    console.log("Create design error:", error);
    await safeDeleteFile(newFileId);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getDesigns = async (req, res) => {
  try {
    const project = await findOwnProject(req);
    if (!project) return res.status(404).json({ message: "Project not found" });

    await migrateLegacy(project);

    const designs = await Design.find({ project: project._id }).sort({ createdAt: -1 });
    return res.status(200).json({ designs });
  } catch (error) {
    console.log("Get designs error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const deleteDesign = async (req, res) => {
  try {
    const project = await findOwnProject(req);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const design = await Design.findOne({
      _id: req.params.designId,
      project: project._id,
      user: req.user.id,
    });
    if (!design) return res.status(404).json({ message: "Design not found" });

    await safeDeleteFile(design.image_file_id);
    await design.deleteOne();
    await syncMirror(project);

    return res.status(200).json({ message: "Design deleted successfully" });
  } catch (error) {
    console.log("Delete design error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = { createDesign, getDesigns, deleteDesign };
