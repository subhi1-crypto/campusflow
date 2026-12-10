const express = require("express");
const User = require("../models/User");

const router = express.Router();

router.post("/sync", async (req, res) => {
  const username = String(req.body.username || "").trim();

  if (!/^[A-Za-z0-9_-]{1,30}$/.test(username)) {
    return res.status(400).json({
      message: "Enter a valid LeetCode username."
    });
  }

  const query = "query userProfile($username: String!) { matchedUser(username: $username) { username submitStats { acSubmissionNum { difficulty count submissions } } } }";

  try {
    const response = await fetch("https://leetcode.com/graphql/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Referer": "https://leetcode.com/" + encodeURIComponent(username) + "/",
        "Origin": "https://leetcode.com",
        "User-Agent": "Mozilla/5.0 CampusFlow"
      },
      body: JSON.stringify({
        query,
        variables: { username }
      }),
      signal: AbortSignal.timeout(12000)
    });

    if (!response.ok) {
      return res.status(502).json({
        message: "LeetCode did not return profile data. Try again later."
      });
    }

    const payload = await response.json();
    const matchedUser = payload && payload.data && payload.data.matchedUser;

    if (!matchedUser) {
      return res.status(404).json({
        message: "That public LeetCode username was not found."
      });
    }

    const counts = {};
    const accepted = matchedUser.submitStats && matchedUser.submitStats.acSubmissionNum;
    for (const item of (accepted || [])) {
      counts[item.difficulty] = item.count;
    }

    const stats = {
      totalSolved: counts.All || ((counts.Easy || 0) + (counts.Medium || 0) + (counts.Hard || 0)),
      easy: counts.Easy || 0,
      medium: counts.Medium || 0,
      hard: counts.Hard || 0
    };

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "Student account not found." });
    }

    user.leetcodeUsername = matchedUser.username || username;
    user.leetcodeStats = stats;
    user.leetcodeSyncedAt = new Date();
    await user.save();

    res.json({
      username: user.leetcodeUsername,
      stats: user.leetcodeStats,
      syncedAt: user.leetcodeSyncedAt
    });
  } catch (error) {
    res.status(502).json({
      message: "Could not reach LeetCode right now. Try again later."
    });
  }
});

module.exports = router;
