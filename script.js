// ==========================================
// 1. LOAD AND SAVE COURSES THROUGH THE API
// ==========================================

const COURSES_API_URL = "/api/courses";
let courses = [];

function getAuthHeaders() {
    const token = sessionStorage.getItem("campusflowToken");

    if (!token) {
        window.location.href = "login.html";
        return null;
    }

    return {
        Authorization: `Bearer ${token}`
    };
}

function redirectToLogin() {
    sessionStorage.removeItem("campusflowToken");
    window.location.href = "login.html";
}

async function loadCourses() {
    try {
        const headers = getAuthHeaders();

        if (!headers) {
            return;
        }

        const response = await fetch(COURSES_API_URL, { headers });

        if (response.status === 401) {
            redirectToLogin();
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load courses from the server.");
        }

        courses = await response.json();
        renderCourses();
    } catch (error) {
        console.error("Could not load courses: - script.js:48", error);
        alert("Unable to load courses from the server.");
    }
}

async function addCourseToServer(courseData) {
    const headers = getAuthHeaders();

    if (!headers) {
        throw new Error("Please log in.");
    }

    const response = await fetch(COURSES_API_URL, {
        method: "POST",
        headers: {
            ...headers,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(courseData)
    });

    if (response.status === 401) {
        redirectToLogin();
        throw new Error("Please log in again.");
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Could not save the course.");
    }

    return result;
}
async function updateCourseOnServer(courseId, courseData) {
    const headers = getAuthHeaders();

    if (!headers) {
        throw new Error("Please log in.");
    }

    const response = await fetch(`${COURSES_API_URL}/${courseId}`, {
        method: "PUT",
        headers: {
            ...headers,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(courseData)
    });

    if (response.status === 401) {
        redirectToLogin();
        throw new Error("Please log in again.");
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Could not update the course.");
    }

    return result;
}

async function deleteCourseFromServer(courseId) {
    const headers = getAuthHeaders();

    if (!headers) {
        throw new Error("Please log in.");
    }

    const response = await fetch(`${COURSES_API_URL}/${courseId}`, {
        method: "DELETE",
        headers
    });

    if (response.status === 401) {
        redirectToLogin();
        throw new Error("Please log in again.");
    }

    if (!response.ok) {
        throw new Error("Could not delete the course.");
    }
}
// ==========================================
// 2. SAVE COURSES
// ==========================================

function saveCourses() {
    try {
        localStorage.setItem("courses", JSON.stringify(courses));
    } catch (error) {
        console.error("Could not save courses: - script.js:141", error);
        alert("Unable to save courses in this browser.");
    }
}


// Save initial courses if storage is empty
if (localStorage.getItem("courses") === null) {
    saveCourses();
}


// ==========================================
// 3. DASHBOARD ELEMENTS
// ==========================================

const courseForm = document.getElementById("courseForm");
const courseContainer = document.getElementById("courseContainer");
const courseCount = document.getElementById("courseCount");
const activeCount = document.getElementById("activeCount");
const completedCount = document.getElementById("completedCount");

const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const courseMessage = document.getElementById("courseMessage");


// ==========================================
// 4. DISPLAY COURSE CARDS
// ==========================================

function renderCourses() {

    if (!courseContainer) return;

    courseContainer.replaceChildren();

    const searchTerm = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    let displayedCourses = courses.filter(course =>
        course.name.toLowerCase().includes(searchTerm) ||
        course.instructor.toLowerCase().includes(searchTerm) ||
        (course.courseCode || "").toLowerCase().includes(searchTerm)
    );

    // Sorting
    if (sortSelect && sortSelect.value === "ascending") {

        displayedCourses.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

    } else if (sortSelect && sortSelect.value === "descending") {

        displayedCourses.sort((a, b) =>
            b.name.localeCompare(a.name)
        );

    }

    // Empty search result
    if (displayedCourses.length === 0) {

        const message = document.createElement("p");

        message.className = "empty-message";
        message.textContent = "No courses found.";

        courseContainer.appendChild(message);

    }

    // Create course cards
    displayedCourses.forEach(course => {

        const card = document.createElement("div");
        card.className = "course-card";

        const title = document.createElement("h3");
        title.textContent = course.name;

        const instructor = document.createElement("p");
        instructor.textContent = "Instructor: " + course.instructor;

        const courseCode = document.createElement("p");
        if (course.courseCode) courseCode.textContent = "Course code: " + course.courseCode;

        const status = document.createElement("span");
        status.className = "course-status";
        status.textContent = course.status || "Active";

        const editButton = document.createElement("button");
        editButton.className = "primary-btn";
        editButton.style.marginTop = "12px";
        editButton.textContent = "Edit Course";

        editButton.addEventListener("click", async function() {
            const newName = prompt("Course name:", course.name);

            if (newName === null) {
                return;
            }

            const newInstructor = prompt(
                "Instructor name:",
                course.instructor
            );

            if (newInstructor === null) {
                return;
            }

            const newCourseCode = prompt("Course code (optional):", course.courseCode || "");
            if (newCourseCode === null) return;

            const newStatus = prompt(
                'Status: type "Active" or "Completed":',
                course.status || "Active"
            );

            if (newStatus === null) {
                return;
            }

            const cleanStatus = newStatus.trim();

            if (!["Active", "Completed"].includes(cleanStatus)) {
                alert('Status must be "Active" or "Completed".');
                return;
            }

            try {
                const updatedCourse = await updateCourseOnServer(
                    course._id,
                    {
                        name: newName.trim(),
                        instructor: newInstructor.trim(),
                        courseCode: newCourseCode.trim(),
                        status: cleanStatus
                    }
                );

                courses = courses.map(item =>
                    item._id === updatedCourse._id ? updatedCourse : item
                );

                renderCourses();
            } catch (error) {
                console.error("Could not edit course: - script.js:282", error);
                alert("Unable to update the course.");
            }
        });

        const guidance = document.createElement("details");
        guidance.className = "course-guidance";
        const guidanceSummary = document.createElement("summary");
        guidanceSummary.textContent = "Faculty and exam guidance";
        guidance.appendChild(guidanceSummary);

        const linkList = document.createElement("div");
        linkList.className = "course-resource-links";
        const addResourceLink = (label, url) => {
            const link = document.createElement("a");
            link.textContent = label;
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            linkList.appendChild(link);
        };
        addResourceLink("VHelp study materials", "https://www.vhelpcc.com/study-material");
        addResourceLink("VHelp CAT/FAT PYQs", "https://www.vhelpcc.com/pyqs");
        addResourceLink("CodeChef-VIT past papers", "https://www.papers.codechefvit.com/");
        addResourceLink("VIT Chennai papers · PrepNinja", "https://prepninjacc.vercel.app/papers");
        guidance.appendChild(linkList);

        const reviewStatus = document.createElement("p");
        reviewStatus.className = "faculty-review-unavailable";
        reviewStatus.textContent = "Faculty review: Not available in CampusFlow yet. No review text is connected for this course and instructor.";
        guidance.appendChild(reviewStatus);

        const sourceNote = document.createElement("p");
        sourceNote.className = "course-source-note";
        sourceNote.textContent = "Faculty feedback should be read with context: experiences can vary by course, term, and student.";
        guidance.appendChild(sourceNote);

        const prepTitle = document.createElement("h4");
        prepTitle.textContent = "Preparation checklist";
        guidance.appendChild(prepTitle);
        const prepPlans = [
            ["CAT-1", ["Confirm the units and course outcomes announced for CAT-1.", "Review class notes and solve tutorial or assignment questions for each unit.", "Attempt one matching CAT-1 paper with a timer, then review mistakes."]],
            ["CAT-2", ["Check the CAT-2 syllabus and list topics you still find difficult.", "Revise CAT-1 concepts that connect to the new units.", "Attempt a CAT-2 paper under time limits and rework every missed question."]],
            ["FAT", ["Build a checklist from the complete official syllabus and course outcomes.", "Revise from class notes and VHelp materials; practise questions across all units.", "Attempt recent FAT papers under exam conditions and revise your error list."]]
        ];
        prepPlans.forEach(([exam, steps]) => {
            const section = document.createElement("div");
            section.className = "exam-prep-plan";
            const heading = document.createElement("h5");
            heading.textContent = exam;
            section.appendChild(heading);
            const list = document.createElement("ol");
            steps.forEach(step => {
                const item = document.createElement("li");
                item.textContent = step;
                list.appendChild(item);
            });
            section.appendChild(list);
            guidance.appendChild(section);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete Course";

deleteButton.addEventListener("click", async function() {

    const confirmed = confirm(
        "Are you sure you want to delete " + course.name + "?"
    );

    if (!confirmed) {
        return;
    }

    try {
        await deleteCourseFromServer(course._id);
        courses = courses.filter(item => item._id !== course._id);
        renderCourses();
    } catch (error) {
        console.error("Could not delete course: - script.js:306", error);
        alert("Unable to delete the course from the server.");
    }

});

        card.appendChild(title);
        card.appendChild(instructor);
        if (course.courseCode) card.appendChild(courseCode);
        card.appendChild(status);
        card.appendChild(editButton);
        card.appendChild(deleteButton);
        card.appendChild(guidance);

        courseContainer.appendChild(card);

    });

    updateStatistics();

}


// ==========================================
// 5. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStatistics() {

    if (!courseCount || !activeCount || !completedCount) {
        return;
    }

    courseCount.textContent = courses.length;

    const active = courses.filter(
        course => course.status === "Active"
    ).length;

    const completed = courses.filter(
        course => course.status === "Completed"
    ).length;

    activeCount.textContent = active;
    completedCount.textContent = completed;

}


// ==========================================
// 6. ADD NEW COURSE
// ==========================================

if (courseForm) {

    courseForm.addEventListener("submit", async function(event)  {

        event.preventDefault();

        const courseName = document
            .getElementById("courseName")
            .value.trim();

        const instructorName = document
            .getElementById("instructorName")
            .value.trim();

        const courseCode = document.getElementById("courseCode").value.trim();

        if (courseName === "" || instructorName === "") {
            return;
        }

        // Prevent duplicate courses
        const alreadyExists = courses.some(course =>
            course.name.toLowerCase() === courseName.toLowerCase()
        );

        if (alreadyExists) {

            courseMessage.textContent = "This course already exists.";
            courseMessage.style.color = "#ef6464";

            return;
        }

        // Add course
                try {
            const newCourse = await addCourseToServer({
                name: courseName,
                instructor: instructorName,
                courseCode,
                status: "Active"
            });

            courses.push(newCourse);
            courseForm.reset();

            if (searchInput) {
                searchInput.value = "";
            }

            if (sortSelect) {
                sortSelect.value = "default";
            }

            renderCourses();

            courseMessage.textContent = "Course added successfully!";
            courseMessage.style.color = "#22c55e";
        } catch (error) {
            console.error("Could not save course: - script.js:411", error);
            courseMessage.textContent = "Unable to save the course.";
            courseMessage.style.color = "#ef6464";
        }

        // Save and refresh
        saveCourses();

        courseForm.reset();

        if (searchInput) {
            searchInput.value = "";
        }

        if (sortSelect) {
            sortSelect.value = "default";
        }

        renderCourses();

        courseMessage.textContent = "Course added successfully!";
        courseMessage.style.color = "#22c55e";

    });

}


// ==========================================
// 7. SEARCH COURSES
// ==========================================

if (searchInput) {

    searchInput.addEventListener("input", function() {

        renderCourses();

    });

}


// ==========================================
// 8. SORT COURSES
// ==========================================

if (sortSelect) {

    sortSelect.addEventListener("change", function() {

        renderCourses();

    });

}


// ==========================================
// 9. INITIALIZE DASHBOARD
// ==========================================

if (courseContainer) {
    loadCourses();
}


// ==========================================
// 10. REGISTRATION FORM VALIDATION
// ==========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event)  {

        event.preventDefault();

        // Get input values
        const fullName = document
            .getElementById("fullName")
            .value.trim();

        const email = document
            .getElementById("email")
            .value.trim();

        const password = document
            .getElementById("password")
            .value;

        const selectedCourse = document
            .getElementById("selectedCourse")
            .value;

        // Get error elements
        const nameError = document.getElementById("nameError");
        const emailError = document.getElementById("emailError");
        const passwordError = document.getElementById("passwordError");
        const courseError = document.getElementById("courseError");

        const registerMessage =
            document.getElementById("registerMessage");

        // Clear old messages
        nameError.textContent = "";
        emailError.textContent = "";
        passwordError.textContent = "";
        courseError.textContent = "";

        registerMessage.textContent = "";

        let isValid = true;

        // Validate name
        if (fullName === "") {

            nameError.textContent = "Name is required.";
            isValid = false;

        } else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(fullName)) {

            nameError.textContent = "Please enter a valid name.";
            isValid = false;

        }

        // Validate email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {

            emailError.textContent =
                "Enter a valid email address.";

            isValid = false;

        }

        // Validate password
        if (password.length < 6) {

            passwordError.textContent =
                "Password must contain at least 6 characters.";

            isValid = false;

        }

        // Validate course
        if (selectedCourse === "") {

            courseError.textContent =
                "Please select a course.";

            isValid = false;

        }

        // Final result
                // Send valid registration details to the backend
        if (isValid) {
            try {
                const response = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        fullName,
                        email,
                        password,
                        selectedCourse
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    registerMessage.textContent = result.message;
                    registerMessage.style.color = "#ef6464";
                    return;
                }

                registerMessage.textContent =
                    "Registration successful! Welcome to CampusFlow, " +
                    fullName + "!";

                registerMessage.style.color = "#22c55e";
                registerForm.reset();
            } catch (error) {
                console.error("Registration failed: - script.js:603", error);
                registerMessage.textContent =
                    "Could not connect to the server. Please try again.";

                registerMessage.style.color = "#ef6464";
            }
        }

    });

}

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const loginMessage = document.getElementById("loginMessage");

        if (!email || !password) {
            loginMessage.textContent = "Enter your email and password.";
            loginMessage.style.color = "#ef6464";
            return;
        }

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                loginMessage.textContent = result.message;
                loginMessage.style.color = "#ef6464";
                return;
            }

            sessionStorage.setItem("campusflowToken", result.token);
            loginMessage.textContent = "Login successful. Opening your dashboard...";
            loginMessage.style.color = "#22c55e";

            setTimeout(() => {
                window.location.href = "productivity.html";
            }, 800);
        } catch (error) {
            console.error("Login failed: - script.js:656", error);
            loginMessage.textContent =
                "Could not connect to the server. Please try again.";
            loginMessage.style.color = "#ef6464";
        } 
        
    });
}
const logoutLink = document.getElementById("logoutLink");

if (logoutLink) {
    logoutLink.addEventListener("click", function(event) {
        event.preventDefault();
        sessionStorage.removeItem("campusFlowToken");
        window.location.href = "login.html";
    });
}

