# CampusFlow

CampusFlow is a student productivity dashboard for organizing coursework, coding practice, projects, internship applications, and daily tasks in one place.

**Live app:** https://campusflow-2gxu.onrender.com

## Features

- **Accounts:** Register, log in, and access a protected dashboard.
- **Dashboard:** View study and productivity summaries, including DSA progress, daily tasks, projects, and internship applications.
- **DSA Tracker:** Record coding problems, platforms, topics, difficulty, solve status, and revision dates.
- **Task Manager:** Add, edit, delete, complete, and filter tasks. Review tasks due today and see a daily completion message when your planned tasks are done.
- **Project Tracker:** Record project details, status, technologies, and GitHub links.
- **Internship Tracker:** Track companies, roles, application dates, statuses, interviews, and notes.
- **Analytics:** Review productivity trends, task completion, DSA topics, and internship application statuses.
- **LeetCode and GitHub:** Use coding progress and project activity to help assess internship readiness for a role.
- **VIT Chennai subject guidance:** Find available faculty reviews and preparation guidance for CAT-1, CAT-2, and FAT, along with relevant PYQ information. Information may be marked unavailable when it cannot be found.

## Technology

- HTML, CSS, and JavaScript
- Node.js and Express
- MongoDB Atlas

## Run locally

1. Clone the repository and open its folder:

   ```powershell
   git clone https://github.com/subhi1-crypto/campusflow.git
   cd campusflow
   ```

2. Install the backend packages:

   ```powershell
   npm.cmd --prefix backend install
   ```

3. Create a file named `backend/.env` with your own MongoDB connection string and a long, private JWT secret:

   ```env
   MONGODB_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=your_private_random_secret
   ```

   Replace the example values with your own. Do not commit `.env` or share its contents.

4. Start the backend:

   ```powershell
   npm.cmd --prefix backend start
   ```

5. Open the app in your browser at `http://localhost:3000`.

## Deployment

CampusFlow is deployed on Render and uses MongoDB Atlas for database storage. Set `MONGODB_URI` and `JWT_SECRET` in the Render service’s environment settings. Keep these values private and out of GitHub.

The free Render service may take a little while to respond after a period of inactivity.

## Security

- Keep database credentials and secret keys out of source control.
- Use a restricted MongoDB Atlas IP access list.
- Never put private credentials in frontend JavaScript.
