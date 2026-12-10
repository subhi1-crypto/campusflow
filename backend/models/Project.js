const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  githubUrl: { type: String, default: "" },
  technologies: [{ type: String, trim: true }],
  status: {
    type: String,
    enum: ["Planned", "In Progress", "Completed"],
    default: "Planned"
  }
}, { timestamps: true });

module.exports = mongoose.model("Project", projectSchema);
