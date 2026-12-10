const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  instructor: {
    type: String,
    required: true,
    trim: true
  },
  courseCode: {
    type: String,
    trim: true,
    uppercase: true,
    default: ""
  },
  status: {
    type: String,
    enum: ["Active", "Completed"],
    default: "Active"
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Course", courseSchema);
