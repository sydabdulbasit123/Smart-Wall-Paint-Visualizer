const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    saved_project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
    },
    favourites: {
      colours: {
        type: [String],
        default: [],
      },

      patterns: {
        type: [String],
        default: [],
      },
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", UserSchema);

module.exports = User;
