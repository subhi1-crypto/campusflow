const express = require("express");
const DsaProblem = require("../models/DsaProblem");
const Task = require("../models/Task");
const Project = require("../models/Project");
const InternshipApplication = require("../models/InternshipApplication");
const router = express.Router();

router.get("/summary", async (req, res) => {
  try {
    const userId = req.userId;
    const [problems, tasks, projects, applications] = await Promise.all([
      DsaProblem.find({ userId }).select("topic solved solvedAt"),
      Task.find({ userId }).select("completed completedAt deadline createdAt"),
      Project.find({ userId }).select("status"),
      InternshipApplication.find({ userId }).select("status")
    ]);

    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const todayStart = new Date(todayKey + "T00:00:00.000Z");
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);
    const weekStart = new Date(todayStart);
    weekStart.setUTCDate(weekStart.getUTCDate() - 6);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(weekStart);
      day.setUTCDate(day.getUTCDate() + i);
      days.push({
        date: day.toISOString().slice(0, 10),
        solvedQuestions: 0,
        completedTasks: 0
      });
    }
    const dayMap = new Map(days.map(day => [day.date, day]));

    const topics = new Map();
    for (const problem of problems) {
      const topic = problem.topic || "Other";
      const counts = topics.get(topic) || { topic, total: 0, solved: 0 };
      counts.total++;
      if (problem.solved) counts.solved++;
      if (problem.solved && problem.solvedAt && problem.solvedAt >= weekStart) {
        const key = problem.solvedAt.toISOString().slice(0, 10);
        if (dayMap.has(key)) dayMap.get(key).solvedQuestions++;
      }
      topics.set(topic, counts);
    }

    for (const task of tasks) {
      if (task.completed && task.completedAt && task.completedAt >= weekStart) {
        const key = task.completedAt.toISOString().slice(0, 10);
        if (dayMap.has(key)) dayMap.get(key).completedTasks++;
      }
    }

    const todayTasks = tasks.filter(task => {
      const deadlineIsToday = task.deadline && task.deadline >= todayStart && task.deadline < tomorrowStart;
      const createdTodayWithoutDeadline = !task.deadline && task.createdAt >= todayStart && task.createdAt < tomorrowStart;
      return deadlineIsToday || createdTodayWithoutDeadline;
    });
    const taskDueToday = todayTasks.length;
    const pendingDueToday = todayTasks.filter(task => !task.completed).length;
    const completedToday = tasks.filter(task =>
      task.completedAt && task.completedAt >= todayStart && task.completedAt < tomorrowStart
    ).length;
    const completedPlannedToday = todayTasks.filter(task => task.completed).length;
    const weekTasks = tasks.filter(task => task.deadline && task.deadline >= weekStart && task.deadline < tomorrowStart);
    const weekCompletedTasks = weekTasks.filter(task => task.completed).length;
    const completedTasks = tasks.filter(task => task.completed).length;
    const internshipByStatus = {};
    for (const application of applications) {
      internshipByStatus[application.status] = (internshipByStatus[application.status] || 0) + 1;
    }

    res.json({
      totalDsaQuestions: problems.length,
      totalDsaSolved: problems.filter(problem => problem.solved).length,
      topicProgress: Array.from(topics.values()).sort((a, b) => b.total - a.total),
      dailyTaskSummary: {
        dueToday: taskDueToday,
        pendingDueToday,
        completedToday,
        completedPlannedToday,
        remainingToday: taskDueToday - completedPlannedToday,
        completionPercent: taskDueToday ? Math.round(completedPlannedToday / taskDueToday * 100) : 0,
        pending: tasks.length - completedTasks
      },
      weeklyTaskPlan: { planned: weekTasks.length, completed: weekCompletedTasks },
      taskStats: {
        total: tasks.length,
        completed: completedTasks,
        pending: tasks.length - completedTasks
      },
      activeProjects: projects.filter(project => project.status === "In Progress").length,
      totalProjects: projects.length,
      internshipStats: {
        total: applications.length,
        byStatus: internshipByStatus
      },
      weeklyProductivity: days
    });
  } catch (error) {
    res.status(500).json({ message: "Could not load analytics" });
  }
});

module.exports = router;
