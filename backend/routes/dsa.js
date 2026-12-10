const express = require("express");
const DsaProblem = require("../models/DsaProblem");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const problems = await DsaProblem.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(problems);
  } catch (error) {
    res.status(500).json({ message: "Could not load DSA problems" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, platform, topic, difficulty, revisionDate, notes } = req.body;
    if (!name || !platform || !topic || !["Easy", "Medium", "Hard"].includes(difficulty)) {
      return res.status(400).json({ message: "Name, platform, topic, and difficulty are required" });
    }

    const problem = await DsaProblem.create({
      userId: req.userId,
      name,
      platform,
      topic,
      difficulty,
      notes: notes || "",
      revisionDates: revisionDate ? [new Date(revisionDate)] : []
    });
    res.status(201).json(problem);
  } catch (error) {
    res.status(500).json({ message: "Could not save the DSA problem" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { name, platform, topic, difficulty, solved, revisionDate, notes } = req.body;
    const updates = {};
    if (typeof name === "string") updates.name = name.trim();
    if (typeof platform === "string") updates.platform = platform.trim();
    if (typeof topic === "string") updates.topic = topic.trim();
    if (["Easy", "Medium", "Hard"].includes(difficulty)) updates.difficulty = difficulty;
    if (typeof notes === "string") updates.notes = notes;
    if (typeof solved === "boolean") {
      updates.solved = solved;
      updates.solvedAt = solved ? new Date() : null;
    }

    const update = { $set: updates };
    if (revisionDate) update.$push = { revisionDates: new Date(revisionDate) };

    const problem = await DsaProblem.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      update,
      { new: true, runValidators: true }
    );
    if (!problem) return res.status(404).json({ message: "Problem not found" });
    res.json(problem);
  } catch (error) {
    res.status(400).json({ message: "Could not update the DSA problem" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const problem = await DsaProblem.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!problem) return res.status(404).json({ message: "Problem not found" });
    res.json({ message: "Problem deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid problem ID" });
  }
});

module.exports = router;
