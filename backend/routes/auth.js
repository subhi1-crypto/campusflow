const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const requireLogin = require("../middleware/auth");
const router = express.Router();
router.get("/me", requireLogin, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .select("fullName email selectedCourse targetRole leetcodeUsername leetcodeStats leetcodeSyncedAt");

    if (!user) {
      return res.status(404).json({ message: "Student account not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Could not load student profile" });
  }
});
router.put("/profile", requireLogin, async (req, res) => {
  const roles = ["Software Engineering Intern", "Frontend Developer Intern", "Backend Developer Intern", "Full-Stack Developer Intern", "Data Science Intern"];
  if (!roles.includes(req.body.targetRole)) return res.status(400).json({ message: "Choose one of the available target roles." });
  try {
    const user = await User.findByIdAndUpdate(req.userId, { $set: { targetRole: req.body.targetRole } }, { new: true })
      .select("fullName email selectedCourse targetRole leetcodeUsername leetcodeStats leetcodeSyncedAt");
    if (!user) return res.status(404).json({ message: "Student account not found" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Could not save target role" });
  }
});
router.post("/register", async (req, res) => {
  try {
    const { fullName, email, password, selectedCourse } = req.body;

    if (!fullName || !email || !password || !selectedCourse) {
      return res.status(400).json({
        message: "Please fill in all registration fields"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists"
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      selectedCourse: selectedCourse.trim()
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        selectedCourse: user.selectedCourse
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists"
      });
    }

    res.status(500).json({
      message: "Could not complete registration"
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Login is not configured"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        message: "Email or password is incorrect"
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        selectedCourse: user.selectedCourse
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not complete login"
    });
  }
});

module.exports = router;

