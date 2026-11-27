const multer = require("multer");

const notFound = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ message: "Image is too large (max 5 MB)" });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  console.log("Unhandled error:", err);
  res.status(500).json({ message: "Internal server error" });
};

module.exports = { notFound, errorHandler };
