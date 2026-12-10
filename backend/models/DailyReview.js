const mongoose = require("mongoose");

const dailyReviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  wins: { type: String, default: "", maxlength: 1000 },
  blockers: { type: String, default: "", maxlength: 1000 },
  tomorrowPlan: { type: String, default: "", maxlength: 1000 }
}, { timestamps: true });

dailyReviewSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("DailyReview", dailyReviewSchema);
