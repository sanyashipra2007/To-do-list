
const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

let tasks = JSON.parse(localStorage.getItem("taskflow_tasks")) || [];
let currentFilter = "all";
let editingId = null;

const $ = id => document.getElementById(id);

// Save tasks
function saveTasks() {
    localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
    renderTasks();
}

// Date helper
function dateKey(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

const today = dateKey(new Date());

$("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// Dashboard
function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const progress = total ? Math.round(completed / total * 100) : 0;

    $("totalTasks").textContent = total;
    $("completedTasks").textContent = completed;
    $("pendingTasks").textContent = pending;
    $("progressText").textContent = progress + "%";
    $("progressLabel").textContent = progress + "% Completed";
    $("progressBar").style.width = progress + "%";
}

// Render Tasks
function renderTasks() {
    updateDashboard();

    const search = $("searchInput").value.toLowerCase();
    const priority = $("priorityFilter").value;

    let filtered = tasks.filter(task => {
        const matchesSearch =
            task.name.toLowerCase().includes(search) ||
            task.description.toLowerCase().includes(search);

        const matchesPriority =
            priority === "all" || task.priority === priority;

        let matchesFilter = true;

        if (currentFilter === "today") {
            matchesFilter = task.date === today;
        }

        if (currentFilter === "upcoming") {
            matchesFilter = task.date > today && !task.completed;
        }

        if (currentFilter === "completed") {
            matchesFilter = task.completed;
        }

        if (currentFilter === "pending") {
            matchesFilter = !task.completed;
        }

        return matchesSearch && matchesPriority && matchesFilter;
    });

    taskList.innerHTML = "";

    if (!filtered.length) {
        taskList.innerHTML =
            `<div class="empty">
                <i class="fa-solid fa-clipboard-list"
                style="font-size:30px;margin-bottom:12px"></i>
                <p>No tasks found. Add a new task!</p>
            </div>`;
        return;
    }

    filtered.sort((a, b) => {
        if (a.completed !== b.completed) {
            return Number(a.completed) - Number(b.completed);
        }
        return (a.date || "9999").localeCompare(b.date || "9999");
    });

    filtered.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item" + (task.completed ? " completed" : "");

        const left = document.createElement("div");
        left.className = "task-left";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", "Mark task completed");
        checkbox.addEventListener("change", () => {
            task.completed = checkbox.checked;
            saveTasks();
        });

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.name;

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        const tags = document.createElement("div");
        tags.className = "task-tags";

        const category = document.createElement("span");
        category.className = "tag";
        category.textContent = task.category;

        const priorityTag = document.createElement("span");
        priorityTag.className = "tag priority-" + task.priority.toLowerCase();
        priorityTag.textContent = task.priority + " Priority";

        tags.append(category, priorityTag);

        const date = document.createElement("p");
        date.textContent = "Deadline: " + (task.date || "Not set");

        if (task.reminder) {
            const reminder = document.createElement("p");
            reminder.textContent = "Reminder: " +
                new Date(task.reminder).toLocaleString("en-IN");
            info.append(reminder);
        }

        info.prepend(title, description, tags, date);
        left.append(checkbox, info);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.innerHTML = '<i class="fa-solid fa-pen"></i>';
        edit.title = "Edit task";
        edit.addEventListener("click", () => openEdit(task.id));

        const remove = document.createElement("button");
        remove.innerHTML = '<i class="fa-solid fa-trash"></i>';
        remove.title = "Delete task";
        remove.addEventListener("click", () => deleteTask(task.id));

        actions.append(edit, remove);
        item.append(left, actions);
        taskList.appendChild(item);
    });
}

// Open Modal
function openModal() {
    editingId = null;
    taskForm.reset();
    $("modalTitle").textContent = "Add New Task";
    $("saveTaskBtn").innerHTML = "Save Task";
    $("taskModal").classList.add("show");
    $("taskDate").value = today;
}

function closeModal() {
    $("taskModal").classList.remove("show");
}

$("openTaskBtn").addEventListener("click", openModal);
$("closeModal").addEventListener("click", closeModal);

$("taskModal").addEventListener("click", e => {
    if (e.target === taskModal) closeModal();
});

// Add / Update Task
taskForm.addEventListener("submit", e => {
    e.preventDefault();

    const taskData = {
        name: $("taskName").value.trim(),
        description: $("taskDescription").value.trim(),
        category: $("taskCategory").value,
        priority: $("taskPriority").value,
        date: $("taskDate").value,
        reminder: $("taskReminder").value,
        completed: false
    };

    if (!taskData.name) return;

    if (editingId !== null) {
        const oldTask = tasks.find(t => t.id === editingId);

        if (oldTask) {
            Object.assign(oldTask, taskData);
            taskData.completed = oldTask.completed;
        }
    } else {
        tasks.push({
            id: Date.now() + Math.random(),
            ...taskData
        });
    }

    saveTasks();
    closeModal();
});

// Edit Task
function openEdit(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingId = id;

    $("taskName").value = task.name;
    $("taskDescription").value = task.description;
    $("taskCategory").value = task.category;
    $("taskPriority").value = task.priority;
    $("taskDate").value = task.date;
    $("taskReminder").value = task.reminder;

    $("modalTitle").textContent = "Edit Task";
    $("saveTaskBtn").innerHTML = "Update Task";
    $("taskModal").classList.add("show");
}

// Delete Task
function deleteTask(id) {
    if (confirm("Are you sure you want to delete this task?")) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
    }
}

// Navigation Filters
document.querySelectorAll(".nav-btn[data-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".nav-btn[data-filter]")
            .forEach(b => b.classList.remove("active"));

        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

// Search and Priority
$("searchInput").addEventListener("input", renderTasks);
$("priorityFilter").addEventListener("change", renderTasks);

// Dark / Light Mode
$("themeBtn").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    $("themeBtn").innerHTML = dark
        ? '<i class="fa-solid fa-sun"></i> Light Mode'
        : '<i class="fa-solid fa-moon"></i> Dark Mode';

    localStorage.setItem("taskflow_theme", dark ? "dark" : "light");
});

if (localStorage.getItem("taskflow_theme") === "dark") {
    document.body.classList.add("dark");
    $("themeBtn").innerHTML =
        '<i class="fa-solid fa-sun"></i> Light Mode';
}

// Browser Notifications
$("notificationBtn").addEventListener("click", async () => {
    if (!("Notification" in window)) {
        alert("Your browser does not support notifications.");
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
        alert("Notifications enabled successfully!");
        checkReminders();
    } else {
        alert("Please allow notifications in browser settings.");
    }
});

// Reminder System
function checkReminders() {
    if (!("Notification" in window) ||
        Notification.permission !== "granted") return;

    const now = Date.now();

    tasks.forEach(task => {
        if (!task.completed && task.reminder) {
            const reminderTime = new Date(task.reminder).getTime();

            if (reminderTime <= now && !task.reminded) {
                new Notification("Task Reminder!", {
                    body: task.name
                });

                task.reminded = true;
                localStorage.setItem(
                    "taskflow_tasks",
                    JSON.stringify(tasks)
                );
            }
        }
    });
}

// Check reminders every 15 seconds
setInterval(checkReminders, 15000);

// Initial Load
renderTasks();
checkReminders();
