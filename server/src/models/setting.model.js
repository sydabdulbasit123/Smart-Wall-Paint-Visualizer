const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema({
  key: { type: String, default: "main", unique: true },
  siteName: { type: String, default: "WallStudio" },
  allowRegistration: { type: Boolean, default: true },
  maxDesignsPerProject: { type: Number, default: 10, min: 1, max: 50 },
  disclaimer: {
    type: String,
    default:
      "This is a preview. Final colours may look different because of room lighting, screen calibration and wall texture.",
  },
});

settingSchema.statics.getMain = function () {
  return this.findOneAndUpdate(
    { key: "main" },
    { $setOnInsert: { key: "main" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
};

module.exports = mongoose.model("Setting", settingSchema);
