const express = require("express");
const Project = require("../models/Project");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const projects = await Project.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: "Could not load projects" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, description, githubUrl, technologies, status } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: "Project name is required" });
    const project = await Project.create({
      userId: req.userId,
      name: name.trim(),
      description: description || "",
      githubUrl: githubUrl || "",
      technologies: Array.isArray(technologies) ? technologies : [],
      status: status || "Planned"
    });
    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({ message: "Could not save the project" });
  }
});

router.post("/sync-github", async (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
  if (!/^[A-Za-z0-9-]{1,39}$/.test(username) || username.startsWith("-") || username.endsWith("-") || username.includes("--")) {
    return res.status(400).json({ message: "Enter a valid GitHub username." });
  }

  try {
    const repositories = [];
    for (let page = 1; page <= 10; page += 1) {
      const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&page=${page}`, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "CampusFlow"
        },
        signal: AbortSignal.timeout(15000)
      });
      if (response.status === 404) return res.status(404).json({ message: "GitHub username not found, or its repositories are not public." });
      if (response.status === 403 || response.status === 429) return res.status(429).json({ message: "GitHub is temporarily limiting requests. Please try again later." });
      if (!response.ok) return res.status(502).json({ message: "GitHub could not return repositories right now." });
      const pageRepos = await response.json();
      if (!Array.isArray(pageRepos)) return res.status(502).json({ message: "GitHub returned an unexpected response." });
      repositories.push(...pageRepos);
      if (pageRepos.length < 100) break;
    }

    const eligible = repositories.filter(repo => !repo.fork && !repo.archived);
    const existing = await Project.find({ userId: req.userId }, { name: 1, githubUrl: 1 }).lean();
    const knownUrls = new Set(existing.map(project => (project.githubUrl || "").toLowerCase()).filter(Boolean));
    const knownNames = new Set(existing.map(project => (project.name || "").trim().toLowerCase()));
    const additions = eligible.filter(repo => {
      const url = (repo.html_url || "").toLowerCase();
      const name = (repo.name || "").trim().toLowerCase();
      if (!url || !name || knownUrls.has(url) || knownNames.has(name)) return false;
      knownUrls.add(url);
      knownNames.add(name);
      return true;
    }).map(repo => ({
      userId: req.userId,
      name: repo.name,
      description: repo.description || "",
      githubUrl: repo.html_url,
      technologies: repo.language ? [repo.language] : [],
      status: "In Progress"
    }));

    if (additions.length) await Project.insertMany(additions, { ordered: false });
    res.json({ imported: additions.length, skipped: eligible.length - additions.length, ignored: repositories.length - eligible.length });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    res.status(timedOut ? 504 : 500).json({ message: timedOut ? "GitHub took too long to respond. Please try again." : "Could not import GitHub repositories." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { name, description, githubUrl, technologies, status } = req.body;
    const updates = {};
    if (typeof name === "string") updates.name = name.trim();
    if (typeof description === "string") updates.description = description;
    if (typeof githubUrl === "string") updates.githubUrl = githubUrl;
    if (Array.isArray(technologies)) updates.technologies = technologies;
    if (["Planned", "In Progress", "Completed"].includes(status)) updates.status = status;
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json(project);
  } catch (error) {
    res.status(400).json({ message: "Could not update the project" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json({ message: "Project deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid project ID" });
  }
});

module.exports = router;
