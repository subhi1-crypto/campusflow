const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  deadline: { type: Date, default: null },
  repeat: { type: String, enum: ["None", "Daily", "Weekly"], default: "None" },
  recurringGroupId: { type: mongoose.Schema.Types.ObjectId, default: null },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model("Task", taskSchema);
