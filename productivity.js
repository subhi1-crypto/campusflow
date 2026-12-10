const state = {
  profile: null,
  problems: [],
  tasks: [],
  projects: [],
  internships: [],
  summary: null,
  dailyReview: null,
  reviewFormDate: null
};

function showMessage(message, isError) {
  const box = document.getElementById("appMessage");
  box.textContent = message || "";
  box.style.color = isError ? "#fca5a5" : "#86efac";
}

async function api(url, options) {
  const token = sessionStorage.getItem("campusflowToken");
  if (!token) {
    window.location.href = "login.html";
    throw new Error("Please log in.");
  }

  const settings = options || {};
  const response = await fetch(url, {
    ...settings,
    headers: {
      ...(settings.headers || {}),
      Authorization: "Bearer " + token
    }
  });

  const result = await response.json().catch(() => ({}));

  if (response.status === 401) {
    sessionStorage.removeItem("campusflowToken");
    window.location.href = "login.html";
    throw new Error(result.message || "Please log in again.");
  }

  if (!response.ok) {
    throw new Error(result.message || "The request could not be completed.");
  }

  return result;
}

function jsonOptions(method, data) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  };
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value !== undefined && value !== null) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function makeButton(label, onClick, className) {
  const button = element("button", label, className || "");
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

function makeCard(container, title, emptyMessage) {
  container.replaceChildren();
  if (!title.length) {
    container.appendChild(element("p", emptyMessage, "empty-state"));
    return null;
  }
  const card = element("article", null, "tracker-item");
  card.appendChild(element("h3", title));
  container.appendChild(card);
  return card;
}

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleDateString();
}

function dateValue(value) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

function localDateString(date) {
  const today = date || new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

async function refreshWorkspace() {
  showMessage("Loading your workspace…", false);
  try {
    const results = await Promise.all([
      api("/api/auth/me"),
      api("/api/dsa"),
      api("/api/tasks"),
      api("/api/projects"),
      api("/api/internships"),
      api("/api/analytics/summary"),
      api("/api/day-review?date=" + localDateString())
    ]);
    state.profile = results[0];
    state.problems = results[1];
    state.tasks = results[2];
    state.projects = results[3];
    state.internships = results[4];
    state.summary = results[5];
    state.dailyReview = results[6];
    renderWorkspace();
    showMessage("", false);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function renderWorkspace() {
  const heading = document.getElementById("welcomeHeading");
  heading.textContent = "Welcome, " + state.profile.fullName;
  document.getElementById("selectedCourseText").textContent =
    "Selected course: " + (state.profile.selectedCourse || "Not selected");

  const linkedLeetCode = Boolean(state.profile.leetcodeUsername);
  const leetcodeStats = state.profile.leetcodeStats || {};
  document.getElementById("leetcodeUsername").value = state.profile.leetcodeUsername || "";
  document.getElementById("totalSolvedLabel").textContent = linkedLeetCode
    ? "LeetCode problems solved"
    : "Manually marked solved";
  const leetcodeStatsText = document.getElementById("leetcodeStatsText");
  leetcodeStatsText.textContent = linkedLeetCode
    ? "@" + state.profile.leetcodeUsername + ": " + leetcodeStats.totalSolved + " solved (Easy " + leetcodeStats.easy + ", Medium " + leetcodeStats.medium + ", Hard " + leetcodeStats.hard + "). Last synced " + formatDate(state.profile.leetcodeSyncedAt) + "."
    : "Connect a public profile to show its solved count here.";
  document.getElementById("targetRole").value = state.profile.targetRole || "Software Engineering Intern";

  const summary = state.summary;
  document.getElementById("totalSolved").textContent = linkedLeetCode ? leetcodeStats.totalSolved : summary.totalDsaSolved;
  document.getElementById("tasksDueToday").textContent = summary.dailyTaskSummary.pendingDueToday;
  document.getElementById("activeProjects").textContent = summary.activeProjects;
  document.getElementById("applicationCount").textContent = summary.internshipStats.total;
  document.getElementById("dailySummary").textContent =
    "Today's plan: " + summary.dailyTaskSummary.dueToday +
    " · Done from today's plan: " + summary.dailyTaskSummary.completedPlannedToday +
    " · Still to do today: " + summary.dailyTaskSummary.remainingToday;
  document.getElementById("dsaProgress").textContent =
    summary.totalDsaSolved + " solved of " + summary.totalDsaQuestions + " tracked";

  renderProblems();
  renderTasks();
  renderProjects();
  renderInternships();
  renderAnalytics();
  renderReadiness();
  renderDailyReview();
}

function renderDailyReview() {
  const date = localDateString();
  if (state.reviewFormDate === date) return;
  const review = state.dailyReview || {};
  const form = document.getElementById("dailyReviewForm");
  form.elements.namedItem("wins").value = review.wins || "";
  form.elements.namedItem("blockers").value = review.blockers || "";
  form.elements.namedItem("tomorrowPlan").value = review.tomorrowPlan || "";
  document.getElementById("dailyReviewSaved").textContent = review.updatedAt ? "Today's check-in is saved." : "";
  state.reviewFormDate = date;
}

function renderReadiness() {
  const role = document.getElementById("targetRole").value;
  const weights = {
    "Software Engineering Intern": { dsa: 45, projects: 35, consistency: 20 },
    "Frontend Developer Intern": { dsa: 20, projects: 60, consistency: 20 },
    "Backend Developer Intern": { dsa: 35, projects: 45, consistency: 20 },
    "Full-Stack Developer Intern": { dsa: 25, projects: 55, consistency: 20 },
    "Data Science Intern": { dsa: 20, projects: 60, consistency: 20 }
  }[role];
  const stats = state.profile.leetcodeStats || {};
  const solved = state.profile.leetcodeUsername ? (stats.totalSolved || 0) : state.summary.totalDsaSolved;
  const dsaScore = Math.min(100, Math.round(solved / 150 * 100));
  const relevantTech = {
    "Software Engineering Intern": [],
    "Frontend Developer Intern": ["javascript", "typescript", "html", "css", "react", "vue", "angular", "svelte"],
    "Backend Developer Intern": ["node", "express", "python", "java", "go", "c#", "ruby", "php", "sql", "mongo"],
    "Full-Stack Developer Intern": ["javascript", "typescript", "html", "css", "react", "vue", "node", "express", "python", "java", "sql", "mongo"],
    "Data Science Intern": ["python", "jupyter", "r", "pandas", "tensorflow", "pytorch", "sql"]
  }[role];
  const projectEvidence = state.projects.filter(project => {
    const evidence = [project.name, project.description, ...(project.technologies || [])].join(" ").toLowerCase();
    return Boolean(project.githubUrl) && (!relevantTech.length || relevantTech.some(tech => evidence.includes(tech)));
  });
  const matureEvidence = projectEvidence.filter(project => project.status === "In Progress" || project.status === "Completed").length;
  const describedEvidence = projectEvidence.filter(project => project.description || (project.technologies || []).length).length;
  const projectScore = Math.min(100, projectEvidence.length * 25 + matureEvidence * 10 + describedEvidence * 10);
  const weeklyPlan = state.summary.weeklyTaskPlan || { planned: 0, completed: 0 };
  const consistencyScore = weeklyPlan.planned ? Math.round(weeklyPlan.completed / weeklyPlan.planned * 100) : 0;
  const score = Math.round((dsaScore * weights.dsa + projectScore * weights.projects + consistencyScore * weights.consistency) / 100);

  document.getElementById("readinessScore").textContent = score + "%";
  document.getElementById("readinessLabel").textContent = score >= 75 ? "Strong progress for this role" : score >= 45 ? "Building a useful foundation" : "A good time to build your evidence";
  document.getElementById("readinessSummary").textContent = "For " + role + ", based on the information currently connected to CampusFlow.";
  const breakdown = document.getElementById("readinessBreakdown");
  breakdown.replaceChildren();
  [
    ["Problem solving", dsaScore, weights.dsa, (state.profile.leetcodeUsername ? "LeetCode" : "Manual DSA tracker") + " · " + solved + " solved"],
    ["Role-related projects", projectScore, weights.projects, projectEvidence.length + " linked repo(s) match the role's tech keywords"],
    ["Task follow-through", consistencyScore, weights.consistency, weeklyPlan.planned ? weeklyPlan.completed + " of " + weeklyPlan.planned + " tasks due this week marked complete" : "Add tasks with deadlines to track this"]
  ].forEach(([label, value, weight, detail]) => {
    const row = element("div", null, "readiness-row");
    const top = element("div", null, "readiness-row-top");
    top.appendChild(element("strong", label));
    top.appendChild(element("span", value + "% · weight " + weight + "%"));
    row.appendChild(top);
    row.appendChild(element("p", detail, "muted"));
    const track = element("div", null, "progress-track");
    const fill = element("div", null, "progress-fill");
    fill.style.width = value + "%";
    track.appendChild(fill);
    row.appendChild(track);
    breakdown.appendChild(row);
  });
}

function renderProblems() {
  const container = document.getElementById("dsaList");
  container.replaceChildren();

  if (!state.problems.length) {
    container.appendChild(element("p", "No DSA problems yet.", "empty-state"));
    return;
  }

  for (const problem of state.problems) {
    const card = element("article", null, "tracker-item");
    card.appendChild(element("h3", problem.name));
    card.appendChild(element("p", problem.platform + " · " + problem.topic));
    const badges = element("div", null, "item-meta");
    badges.appendChild(element("span", problem.difficulty, "badge"));
    badges.appendChild(element("span", problem.solved ? "Solved" : "Not solved", problem.solved ? "badge success" : "badge warning"));
    card.appendChild(badges);
    const revisions = (problem.revisionDates || []).map(formatDate).join(", ") || "None scheduled";
    card.appendChild(element("p", "Revision dates: " + revisions));
    const actions = element("div", null, "item-actions");
    actions.appendChild(makeButton(problem.solved ? "Mark not solved" : "Mark solved", async () => {
      try {
        await api("/api/dsa/" + problem._id, jsonOptions("PUT", { solved: !problem.solved }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }));
    actions.appendChild(makeButton("Add revision date", async () => {
      const date = prompt("Revision date (YYYY-MM-DD):", new Date().toISOString().slice(0, 10));
      if (date === null || !date.trim()) return;
      try {
        await api("/api/dsa/" + problem._id, jsonOptions("PUT", { revisionDate: date.trim() }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }));
    actions.appendChild(makeButton("Delete", async () => {
      if (!confirm("Delete this DSA problem?")) return;
      try {
        await api("/api/dsa/" + problem._id, { method: "DELETE" });
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }, "danger-button"));
    card.appendChild(actions);
    container.appendChild(card);
  }
}

function renderTasks() {
  const container = document.getElementById("taskList");
  container.replaceChildren();
  const filter = document.getElementById("taskFilter").value;
  const visible = state.tasks.filter(task =>
    filter === "all" || (filter === "completed" ? task.completed : !task.completed)
  );

  if (!visible.length) {
    container.appendChild(element("p", "No tasks in this view.", "empty-state"));
    return;
  }

  for (const task of visible) {
    const card = element("article", null, "tracker-item task-row");
    const titleRow = element("div", null, "task-title-row");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Mark task complete");
    checkbox.addEventListener("change", async () => {
      try {
        await api("/api/tasks/" + task._id, jsonOptions("PUT", { completed: checkbox.checked }));
        await refreshWorkspace();
        if (checkbox.checked && task.repeat && task.repeat !== "None") {
          showMessage("Task completed. The next " + task.repeat.toLowerCase() + " occurrence was added.", false);
        }
      } catch (error) { showMessage(error.message, true); }
    });
    titleRow.appendChild(checkbox);
    titleRow.appendChild(element("h3", task.title, task.completed ? "completed-title" : ""));
    card.appendChild(titleRow);
    if (task.description) card.appendChild(element("p", task.description));
    card.appendChild(element("p", "Deadline: " + formatDate(task.deadline)));
    if (task.repeat && task.repeat !== "None") card.appendChild(element("span", "Repeats " + task.repeat.toLowerCase(), "badge"));
    const actions = element("div", null, "item-actions");
    actions.appendChild(makeButton("Edit", async () => {
      const title = prompt("Task title:", task.title);
      if (title === null) return;
      const description = prompt("Description:", task.description || "");
      if (description === null) return;
      const deadline = prompt("Deadline (YYYY-MM-DD, or leave blank):", dateValue(task.deadline));
      if (deadline === null) return;
      const repeat = prompt("Repeat: None, Daily, or Weekly", task.repeat || "None");
      if (repeat === null) return;
      const repeatChoice = { none: "None", daily: "Daily", weekly: "Weekly" }[repeat.trim().toLowerCase()];
      if (!repeatChoice) { showMessage("Repeat must be None, Daily, or Weekly.", true); return; }
      if (repeatChoice !== "None" && !deadline.trim()) { showMessage("Choose a plan date for a repeating task.", true); return; }
      try {
        await api("/api/tasks/" + task._id, jsonOptions("PUT", { title, description, deadline, repeat: repeatChoice }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }));
    actions.appendChild(makeButton("Delete", async () => {
      if (!confirm("Delete this task?")) return;
      try {
        await api("/api/tasks/" + task._id, { method: "DELETE" });
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }, "danger-button"));
    card.appendChild(actions);
    container.appendChild(card);
  }
}

function renderProjects() {
  const container = document.getElementById("projectList");
  container.replaceChildren();

  if (!state.projects.length) {
    container.appendChild(element("p", "No projects yet.", "empty-state"));
    return;
  }

  for (const project of state.projects) {
    const card = element("article", null, "tracker-item");
    card.appendChild(element("h3", project.name));
    if (project.description) card.appendChild(element("p", project.description));
    card.appendChild(element("p", "Technologies: " + ((project.technologies || []).join(", ") || "Not set")));
    const status = document.createElement("select");
    status.className = "inline-status";
    ["Planned", "In Progress", "Completed"].forEach(value => {
      const option = element("option", value);
      option.value = value;
      status.appendChild(option);
    });
    status.value = project.status;
    status.setAttribute("aria-label", "Project status");
    status.addEventListener("change", async () => {
      try {
        await api("/api/projects/" + project._id, jsonOptions("PUT", { status: status.value }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    });
    card.appendChild(element("p", "Status:"));
    card.appendChild(status);
    if (project.githubUrl) {
      const link = element("a", "Open GitHub project");
      link.href = project.githubUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.appendChild(link);
    }
    const actions = element("div", null, "item-actions");
    actions.appendChild(makeButton("Edit details", async () => {
      const name = prompt("Project name:", project.name);
      if (name === null) return;
      const description = prompt("Description:", project.description || "");
      if (description === null) return;
      const githubUrl = prompt("GitHub URL (or leave blank):", project.githubUrl || "");
      if (githubUrl === null) return;
      const tech = prompt("Technologies separated by commas:", (project.technologies || []).join(", "));
      if (tech === null) return;
      try {
        await api("/api/projects/" + project._id, jsonOptions("PUT", {
          name, description, githubUrl,
          technologies: tech.split(",").map(item => item.trim()).filter(Boolean)
        }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }));
    actions.appendChild(makeButton("Delete", async () => {
      if (!confirm("Delete this project?")) return;
      try {
        await api("/api/projects/" + project._id, { method: "DELETE" });
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }, "danger-button"));
    card.appendChild(actions);
    container.appendChild(card);
  }
}

function renderInternships() {
  const container = document.getElementById("internshipList");
  container.replaceChildren();

  if (!state.internships.length) {
    container.appendChild(element("p", "No internship applications yet.", "empty-state"));
    return;
  }

  for (const application of state.internships) {
    const card = element("article", null, "tracker-item");
    card.appendChild(element("h3", application.companyName + " · " + application.role));
    card.appendChild(element("p", "Applied: " + formatDate(application.applicationDate)));
    card.appendChild(element("p", "Interview: " + formatDate(application.interviewDate)));
    if (application.notes) card.appendChild(element("p", application.notes));
    const status = document.createElement("select");
    status.className = "inline-status";
    ["Interested", "Applied", "Assessment", "Interview", "Offer", "Rejected"].forEach(value => {
      const option = element("option", value);
      option.value = value;
      status.appendChild(option);
    });
    status.value = application.status;
    status.setAttribute("aria-label", "Application status");
    status.addEventListener("change", async () => {
      try {
        await api("/api/internships/" + application._id, jsonOptions("PUT", { status: status.value }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    });
    card.appendChild(element("p", "Status:"));
    card.appendChild(status);
    const actions = element("div", null, "item-actions");
    actions.appendChild(makeButton("Edit details", async () => {
      const companyName = prompt("Company:", application.companyName);
      if (companyName === null) return;
      const role = prompt("Role:", application.role);
      if (role === null) return;
      const applicationDate = prompt("Application date (YYYY-MM-DD):", dateValue(application.applicationDate));
      if (applicationDate === null) return;
      const interviewDate = prompt("Interview date (YYYY-MM-DD, or leave blank):", dateValue(application.interviewDate));
      if (interviewDate === null) return;
      const notes = prompt("Notes:", application.notes || "");
      if (notes === null) return;
      try {
        await api("/api/internships/" + application._id, jsonOptions("PUT", {
          companyName, role, applicationDate, interviewDate, notes
        }));
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }));
    actions.appendChild(makeButton("Delete", async () => {
      if (!confirm("Delete this internship application?")) return;
      try {
        await api("/api/internships/" + application._id, { method: "DELETE" });
        await refreshWorkspace();
      } catch (error) { showMessage(error.message, true); }
    }, "danger-button"));
    card.appendChild(actions);
    container.appendChild(card);
  }
}

function renderAnalytics() {
  const summary = state.summary;
  renderWeeklyChart(summary.weeklyProductivity);
  renderTopicChart(summary.topicProgress);

  const taskStats = summary.taskStats;
  const taskPercent = taskStats.total ? Math.round(taskStats.completed / taskStats.total * 100) : 0;
  document.getElementById("taskStatsText").textContent =
    taskStats.completed + " of " + taskStats.total + " tasks completed (" + taskPercent + "%)";
  document.getElementById("taskProgressBar").style.width = taskPercent + "%";

  const daily = summary.dailyTaskSummary;
  const reviewStatus = document.getElementById("todayReviewStatus");
  const reviewText = document.getElementById("todayReviewText");
  if (!daily.dueToday) {
    reviewStatus.textContent = "No tasks planned for today yet.";
    reviewStatus.className = "daily-review-status muted";
    reviewText.textContent = "Add a task and set its Plan / deadline date to today. " + daily.completedToday + " task(s) marked complete today.";
  } else if (daily.remainingToday === 0) {
    reviewStatus.textContent = "Done for the day! You completed all " + daily.dueToday + " task(s) on today's plan.";
    reviewStatus.className = "daily-review-status done";
    reviewText.textContent = daily.completedToday + " task(s) marked complete today.";
  } else {
    reviewStatus.textContent = "Keep going — " + daily.remainingToday + " task(s) left on today's plan.";
    reviewStatus.className = "daily-review-status";
    reviewText.textContent = daily.completedPlannedToday + " of " + daily.dueToday + " planned tasks completed (" + daily.completionPercent + "%). " + daily.completedToday + " task(s) marked complete today.";
  }
  document.getElementById("todayReviewBar").style.width = daily.completionPercent + "%";

  const internshipStats = summary.internshipStats;
  document.getElementById("internshipStatsText").textContent =
    internshipStats.total + " total application(s)";
  const internshipContainer = document.getElementById("internshipChart");
  internshipContainer.replaceChildren();
  const statuses = Object.entries(internshipStats.byStatus);
  if (!statuses.length) {
    internshipContainer.appendChild(element("p", "No applications to chart yet.", "empty-state"));
  } else {
    statuses.forEach(([status, count]) => {
      const row = element("div", null, "chart-row");
      row.appendChild(element("span", status));
      const track = element("div", null, "progress-track");
      const fill = element("div", null, "progress-fill");
      fill.style.width = (internshipStats.total ? count / internshipStats.total * 100 : 0) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(element("span", String(count), "chart-value"));
      internshipContainer.appendChild(row);
    });
  }
}

function renderWeeklyChart(days) {
  const container = document.getElementById("weeklyChart");
  container.replaceChildren();
  const max = Math.max(1, ...days.map(day => day.solvedQuestions + day.completedTasks));

  days.forEach(day => {
    const row = element("div", null, "chart-row");
    const label = new Date(day.date + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short" });
    row.appendChild(element("span", label));
    const bars = element("div", null, "chart-bars");
    const dsaBar = element("div", null, "chart-bar dsa");
    dsaBar.style.width = Math.max(day.solvedQuestions ? 6 : 0, day.solvedQuestions / max * 100) + "%";
    dsaBar.title = day.solvedQuestions + " DSA solved";
    const taskBar = element("div", null, "chart-bar task");
    taskBar.style.width = Math.max(day.completedTasks ? 6 : 0, day.completedTasks / max * 100) + "%";
    taskBar.title = day.completedTasks + " tasks completed";
    bars.appendChild(dsaBar);
    bars.appendChild(taskBar);
    row.appendChild(bars);
    row.appendChild(element("span", day.solvedQuestions + " / " + day.completedTasks, "chart-value"));
    container.appendChild(row);
  });
}

function renderTopicChart(topics) {
  const container = document.getElementById("topicChart");
  container.replaceChildren();
  if (!topics.length) {
    container.appendChild(element("p", "Add DSA problems to see topic progress.", "empty-state"));
    return;
  }
  topics.forEach(topic => {
    const row = element("div", null, "chart-row");
    row.appendChild(element("span", topic.topic));
    const track = element("div", null, "progress-track");
    const fill = element("div", null, "progress-fill");
    fill.style.width = (topic.total ? topic.solved / topic.total * 100 : 0) + "%";
    track.appendChild(fill);
    row.appendChild(track);
    row.appendChild(element("span", topic.solved + "/" + topic.total, "chart-value"));
    container.appendChild(row);
  });
}

document.getElementById("dsaForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    await api("/api/dsa", jsonOptions("POST", data));
    form.reset();
    await refreshWorkspace();
    showMessage("Problem added.", false);
  } catch (error) { showMessage(error.message, true); }
});

const taskDeadlineInput = document.querySelector("#taskForm input[name='deadline']");
taskDeadlineInput.value = localDateString();

document.getElementById("taskForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const isForToday = data.deadline === localDateString();
  try {
    await api("/api/tasks", jsonOptions("POST", data));
    form.reset();
    taskDeadlineInput.value = localDateString();
    await refreshWorkspace();
    showMessage(isForToday ? "Task added to today's plan." : "Task added.", false);
  } catch (error) { showMessage(error.message, true); }
});

document.getElementById("taskFilter").addEventListener("change", renderTasks);

document.getElementById("projectForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  const data = {
    ...values,
    technologies: values.technologies.split(",").map(item => item.trim()).filter(Boolean)
  };
  try {
    await api("/api/projects", jsonOptions("POST", data));
    form.reset();
    await refreshWorkspace();
    showMessage("Project added.", false);
  } catch (error) { showMessage(error.message, true); }
});

document.getElementById("githubSyncForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button[type='submit']");
  button.disabled = true;
  button.textContent = "Syncing…";
  try {
    const username = new FormData(form).get("username").trim();
    const result = await api("/api/projects/sync-github", jsonOptions("POST", { username }));
    await refreshWorkspace();
    showMessage(`Imported ${result.imported} repositories; skipped ${result.skipped} already tracked. Ignored ${result.ignored} forks or archived repositories.`, false);
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = "Sync repositories";
  }
});

document.getElementById("targetRole").addEventListener("change", async event => {
  try {
    state.profile = await api("/api/auth/profile", jsonOptions("PUT", { targetRole: event.currentTarget.value }));
    renderReadiness();
    showMessage("Target role saved.", false);
  } catch (error) { showMessage(error.message, true); }
});

document.getElementById("dailyReviewForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const answers = Object.fromEntries(new FormData(form).entries());
  const date = localDateString();
  try {
    state.dailyReview = await api("/api/day-review", jsonOptions("PUT", { date, ...answers }));
    state.reviewFormDate = date;
    document.getElementById("dailyReviewSaved").textContent = "Today's check-in is saved.";
    showMessage("Daily check-in saved.", false);
  } catch (error) { showMessage(error.message, true); }
});

document.getElementById("internshipForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    await api("/api/internships", jsonOptions("POST", data));
    form.reset();
    await refreshWorkspace();
    showMessage("Internship application added.", false);
  } catch (error) { showMessage(error.message, true); }
});

document.getElementById("logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem("campusflowToken");
  window.location.href = "login.html";
});

refreshWorkspace();


const leetcodeForm = document.getElementById("leetcodeForm");
leetcodeForm.addEventListener("submit", async event => {
  event.preventDefault();
  const username = document.getElementById("leetcodeUsername").value.trim();
  try {
    const result = await api("/api/leetcode/sync", jsonOptions("POST", { username }));
    state.profile.leetcodeUsername = result.username;
    state.profile.leetcodeStats = result.stats;
    state.profile.leetcodeSyncedAt = result.syncedAt;
    renderWorkspace();
    showMessage("LeetCode solved count synced.", false);
  } catch (error) {
    showMessage(error.message, true);
  }
});


