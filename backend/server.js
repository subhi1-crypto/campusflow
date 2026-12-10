require("dotenv").config();

const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const courseRoutes = require("./routes/courses");
const authRoutes = require("./routes/auth");
const dsaRoutes = require("./routes/dsa");
const taskRoutes = require("./routes/tasks");
const projectRoutes = require("./routes/projects");
const internshipRoutes = require("./routes/internships");
const analyticsRoutes = require("./routes/analytics");
const leetcodeRoutes = require("./routes/leetcode");
const dayReviewRoutes = require("./routes/dayReviews");
const requireLogin = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/api/status", (req, res) => {
  res.json({ status: "ok", message: "CampusFlow API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/courses", requireLogin, courseRoutes);
app.use("/api/dsa", requireLogin, dsaRoutes);
app.use("/api/tasks", requireLogin, taskRoutes);
app.use("/api/projects", requireLogin, projectRoutes);
app.use("/api/internships", requireLogin, internshipRoutes);
app.use("/api/analytics", requireLogin, analyticsRoutes);
app.use("/api/leetcode", requireLogin, leetcodeRoutes);
app.use("/api/day-review", requireLogin, dayReviewRoutes);

app.get("/", (req, res) => res.redirect("/productivity.html"));
app.get("/index.html", (req, res) => res.redirect("/productivity.html"));
app.use(express.static(path.join(__dirname, "..")));

async function startServer() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing from the .env file.");
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing from the .env file.");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: "campusflow" });
    console.log("Connected to MongoDB Atlas.");
    app.listen(PORT, "0.0.0.0", () => {
      console.log("CampusFlow is available at http://localhost:" + PORT);
    });
  } catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
  }
}

startServer();
