const mongoose = require("mongoose");

const dsaProblemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  platform: { type: String, required: true, trim: true },
  topic: { type: String, required: true, trim: true },
  difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
  solved: { type: Boolean, default: false },
  solvedAt: { type: Date, default: null },
  revisionDates: [{ type: Date }],
  notes: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("DsaProblem", dsaProblemSchema);
