const express = require("express");
const InternshipApplication = require("../models/InternshipApplication");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const applications = await InternshipApplication.find({ userId: req.userId }).sort({ applicationDate: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "Could not load internship applications" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { companyName, role, applicationDate, status, interviewDate, notes } = req.body;
    if (!companyName || !companyName.trim() || !role || !role.trim()) {
      return res.status(400).json({ message: "Company and role are required" });
    }
    const application = await InternshipApplication.create({
      userId: req.userId,
      companyName: companyName.trim(),
      role: role.trim(),
      applicationDate: applicationDate || new Date(),
      status: status || "Interested",
      interviewDate: interviewDate || null,
      notes: notes || ""
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(400).json({ message: "Could not save the internship application" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { companyName, role, applicationDate, status, interviewDate, notes } = req.body;
    const updates = {};
    if (typeof companyName === "string") updates.companyName = companyName.trim();
    if (typeof role === "string") updates.role = role.trim();
    if (applicationDate !== undefined) updates.applicationDate = applicationDate;
    if (["Interested", "Applied", "Assessment", "Interview", "Offer", "Rejected"].includes(status)) updates.status = status;
    if (interviewDate !== undefined) updates.interviewDate = interviewDate || null;
    if (typeof notes === "string") updates.notes = notes;
    const application = await InternshipApplication.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!application) return res.status(404).json({ message: "Application not found" });
    res.json(application);
  } catch (error) {
    res.status(400).json({ message: "Could not update the internship application" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const application = await InternshipApplication.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!application) return res.status(404).json({ message: "Application not found" });
    res.json({ message: "Application deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid application ID" });
  }
});

module.exports = router;
