const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  selectedCourse: {
    type: String,
    required: true,
    trim: true
  },
  targetRole: {
    type: String,
    enum: ["Software Engineering Intern", "Frontend Developer Intern", "Backend Developer Intern", "Full-Stack Developer Intern", "Data Science Intern"],
    default: "Software Engineering Intern"
  },
  leetcodeUsername: {
    type: String,
    default: "",
    trim: true
  },
  leetcodeStats: {
    totalSolved: { type: Number, default: 0 },
    easy: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard: { type: Number, default: 0 }
  },
  leetcodeSyncedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("User", userSchema);
