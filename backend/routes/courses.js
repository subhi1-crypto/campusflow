const express = require("express");
const Course = require("../models/Course");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    await Course.updateMany(
      {
        $or: [
          { userId: { $exists: false } },
          { userId: null }
        ]
      },
      {
        $set: { userId: req.userId }
      }
    );

    const courses = await Course.find({
      userId: req.userId
    }).sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: "Could not load courses" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, instructor, courseCode, status } = req.body;

    if (!name || !name.trim() || !instructor || !instructor.trim()) {
      return res.status(400).json({
        message: "Course name and instructor are required"
      });
    }

    const course = await Course.create({
      name,
      instructor,
      courseCode: typeof courseCode === "string" ? courseCode.trim() : "",
      status,
      userId: req.userId
    });

    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ message: "Could not save the course" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const updates = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) updates.name = req.body.name.trim();
    if (typeof req.body.instructor === "string" && req.body.instructor.trim()) updates.instructor = req.body.instructor.trim();
    if (typeof req.body.courseCode === "string") updates.courseCode = req.body.courseCode.trim();
    if (["Active", "Completed"].includes(req.body.status)) updates.status = req.body.status;
    if (!Object.keys(updates).length) return res.status(400).json({ message: "Add at least one valid course detail to update." });
    const course = await Course.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!course) return res.status(404).json({ message: "Course not found" });
    res.json(course);
  } catch (error) {
    res.status(400).json({ message: "Could not update the course" });
  }
});

router.post("/import", async (req, res) => {
  try {
    const oldCourses = Array.isArray(req.body)
      ? req.body
      : req.body.courses;

    if (!Array.isArray(oldCourses)) {
      return res.status(400).json({
        message: "Course data must be a JSON array"
      });
    }

    const existingCourses = await Course.find({
      userId: req.userId
    }).select("name");

    const existingNames = new Set(
      existingCourses.map(course => course.name.toLowerCase())
    );

    const coursesToImport = [];
    let skippedCount = 0;

    for (const oldCourse of oldCourses) {
      const name = typeof oldCourse.name === "string"
        ? oldCourse.name.trim()
        : "";

      const instructor = typeof oldCourse.instructor === "string"
        ? oldCourse.instructor.trim()
        : "";

      if (!name || !instructor || existingNames.has(name.toLowerCase())) {
        skippedCount++;
        continue;
      }

      existingNames.add(name.toLowerCase());

      coursesToImport.push({
        name,
        instructor,
        courseCode: typeof oldCourse.courseCode === "string" ? oldCourse.courseCode.trim() : "",
        status: oldCourse.status === "Completed" ? "Completed" : "Active",
        userId: req.userId
      });
    }

    if (coursesToImport.length > 0) {
      await Course.insertMany(coursesToImport);
    }

    res.json({
      importedCount: coursesToImport.length,
      skippedCount
    });
  } catch (error) {
    res.status(500).json({ message: "Could not import courses" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    res.json({ message: "Course deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid course ID" });
  }
});

module.exports = router;
