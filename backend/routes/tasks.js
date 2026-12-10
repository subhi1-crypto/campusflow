const express = require("express");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.userId }).sort({ deadline: 1, createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: "Could not load tasks" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { title, description, deadline, repeat } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: "Task title is required" });
    const recurrence = ["None", "Daily", "Weekly"].includes(repeat) ? repeat : "None";
    if (recurrence !== "None" && !deadline) return res.status(400).json({ message: "Choose a plan date for a repeating task." });
    const task = await Task.create({
      userId: req.userId,
      title: title.trim(),
      description: description || "",
      deadline: deadline || null,
      repeat: recurrence,
      recurringGroupId: recurrence === "None" ? null : new mongoose.Types.ObjectId()
    });
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: "Could not save the task" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { title, description, deadline, completed, repeat } = req.body;
    if (["Daily", "Weekly"].includes(repeat) && deadline === "") {
      return res.status(400).json({ message: "Choose a plan date for a repeating task." });
    }
    const updates = {};
    if (typeof title === "string") updates.title = title.trim();
    if (typeof description === "string") updates.description = description;
    if (deadline !== undefined) updates.deadline = deadline || null;
    if (["None", "Daily", "Weekly"].includes(repeat)) {
      updates.repeat = repeat;
      updates.recurringGroupId = repeat === "None" ? null : new mongoose.Types.ObjectId();
    }
    if (typeof completed === "boolean") {
      updates.completed = completed;
      updates.completedAt = completed ? new Date() : null;
    }
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (completed === true && task.repeat !== "None" && task.recurringGroupId && task.deadline) {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      const nextDeadline = new Date(task.deadline > today ? task.deadline : today);
      nextDeadline.setUTCDate(nextDeadline.getUTCDate() + (task.repeat === "Daily" ? 1 : 7));
      const existingNext = await Task.findOne({ recurringGroupId: task.recurringGroupId, deadline: nextDeadline });
      if (!existingNext) {
        await Task.create({
          userId: req.userId,
          title: task.title,
          description: task.description,
          deadline: nextDeadline,
          repeat: task.repeat,
          recurringGroupId: task.recurringGroupId
        });
      }
    }
    res.json(task);
  } catch (error) {
    res.status(400).json({ message: "Could not update the task" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Task deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid task ID" });
  }
});

module.exports = router;
