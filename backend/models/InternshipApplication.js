const mongoose = require("mongoose");

const internshipApplicationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  companyName: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  applicationDate: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ["Interested", "Applied", "Assessment", "Interview", "Offer", "Rejected"],
    default: "Interested"
  },
  interviewDate: { type: Date, default: null },
  notes: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("InternshipApplication", internshipApplicationSchema);
