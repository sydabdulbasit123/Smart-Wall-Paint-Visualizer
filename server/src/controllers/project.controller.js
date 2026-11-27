const Project = require("../models/project.model");
const Design = require("../models/design.model");
const imagekit = require("../config/imagekit");

// Never let a failed ImageKit cleanup break the main request
const safeDeleteFile = async (fileId) => {
  if (!fileId) return;
  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    console.log("ImageKit delete error:", error.message);
  }
};

const findOwnProject = (req) =>
  Project.findOne({ _id: req.params.id, user: req.user.id });

const createProject = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Please upload an image" });
    }

    const result = await imagekit.upload({
      file: req.file.buffer,
      fileName: `${Date.now()}-${req.file.originalname}`,
      folder: "/wallstudio",
    });

    const project = await Project.create({
      name: name.trim(),
      image_url: result.url,
      user: req.user.id,
      image_file_id: result.fileId,
    });

    return res
      .status(201)
      .json({ message: "Project created successfully", project });
  } catch (error) {
    console.log("Create project error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({ user: req.user.id }).sort({
      createdAt: -1,
    });
    res.status(200).json({ message: "Projects fetched successfully", projects });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const getSingleProject = async (req, res) => {
  try {
    const project = await findOwnProject(req);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    return res
      .status(200)
      .json({ message: "Project fetched successfully", project });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const updateProject = async (req, res) => {
  try {
    const { name, details } = req.body;
    const project = await findOwnProject(req);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Project name is required" });
      }
      project.name = String(name).trim();
    }

    if (details) {
      project.details = {
        ...project.details.toObject(),
        ...details,
      };
    }

    await project.save();

    return res
      .status(200)
      .json({ message: "Project updated successfully", project });
  } catch (error) {
    console.log("Update project error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const deleteProject = async (req, res) => {
  try {
    const project = await findOwnProject(req);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Remove both the original room photo and the painted design
    await safeDeleteFile(project.image_file_id);
    await safeDeleteFile(project.visualizer?.image_file_id);

    // ...and every saved design trial of this project
    const designs = await Design.find({ project: project._id });
    for (const design of designs) {
      await safeDeleteFile(design.image_file_id);
    }
    await Design.deleteMany({ project: project._id });

    await Project.findByIdAndDelete(project._id);

    return res.status(200).json({ message: "Project deleted successfully" });
  } catch (error) {
    console.log("Delete project error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const saveVisualizer = async (req, res) => {
  let newFileId = "";

  try {
    const { colour, opacity } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "Painted image is required" });
    }

    const project = await findOwnProject(req);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const newOpacity =
      opacity !== undefined ? Number(opacity) : project.visualizer.opacity;

    if (!Number.isFinite(newOpacity) || newOpacity < 0 || newOpacity > 1) {
      return res
        .status(400)
        .json({ message: "Opacity must be between 0 and 1" });
    }

    const oldFileId = project.visualizer.image_file_id;

    const result = await imagekit.upload({
      file: req.file.buffer,
      fileName: `visual-${Date.now()}.jpg`,
      folder: "/wallstudio/visuals",
    });

    newFileId = result.fileId;

    project.visualizer.painted_image_url = result.url;
    project.visualizer.image_file_id = result.fileId;
    project.visualizer.opacity = newOpacity;

    if (colour) {
      project.visualizer.colour = colour;
    }

    await project.save();

    if (oldFileId && oldFileId !== newFileId) {
      await safeDeleteFile(oldFileId);
    }

    return res.status(200).json({
      message: "Latest design saved successfully",
      visualizer: project.visualizer,
    });
  } catch (error) {
    console.log("Save Visualizer Error:", error);
    await safeDeleteFile(newFileId);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const getVisualizer = async (req, res) => {
  try {
    const project = await findOwnProject(req);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    return res.status(200).json({
      message: "Visualizer fetched successfully",
      visualizer: project.visualizer,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const resetVisualizer = async (req, res) => {
  try {
    const project = await findOwnProject(req);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Delete the painted image from ImageKit so it does not stay orphaned
    await safeDeleteFile(project.visualizer?.image_file_id);

    project.visualizer = {
      painted_image_url: "",
      image_file_id: "",
      colour: "#FFFFFF",
      opacity: 1,
    };

    await project.save();

    return res.status(200).json({
      message: "Visualizer reset successfully",
      visualizer: project.visualizer,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = {
  createProject,
  getProjects,
  getSingleProject,
  updateProject,
  deleteProject,
  saveVisualizer,
  getVisualizer,
  resetVisualizer,
};
