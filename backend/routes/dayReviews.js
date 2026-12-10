const express = require("express");
const DailyReview = require("../models/DailyReview");
const router = express.Router();

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

router.get("/", async (req, res) => {
  const date = req.query.date;
  if (!isValidDate(date)) return res.status(400).json({ message: "A valid review date is required." });
  try {
    const review = await DailyReview.findOne({ userId: req.userId, date }).lean();
    res.json(review || { date, wins: "", blockers: "", tomorrowPlan: "" });
  } catch (error) {
    res.status(500).json({ message: "Could not load the daily check-in." });
  }
});

router.put("/", async (req, res) => {
  const { date, wins = "", blockers = "", tomorrowPlan = "" } = req.body;
  if (!isValidDate(date)) return res.status(400).json({ message: "A valid review date is required." });
  if ([wins, blockers, tomorrowPlan].some(value => typeof value !== "string")) {
    return res.status(400).json({ message: "Check-in answers must be text." });
  }
  try {
    const review = await DailyReview.findOneAndUpdate(
      { userId: req.userId, date },
      { $set: { wins: wins.slice(0, 1000), blockers: blockers.slice(0, 1000), tomorrowPlan: tomorrowPlan.slice(0, 1000) } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json(review);
  } catch (error) {
    res.status(500).json({ message: "Could not save the daily check-in." });
  }
});

module.exports = router;
