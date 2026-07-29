const STORAGE_KEY = "taskflow.tasks.v1";
const REMINDER_KEY = "taskflow.reminders.v1";
const FIELDS = ["Task ID", "Task Name", "Date", "Time", "Priority", "Category", "Status", "Repeat"];
let view = "all";
let tasks = loadTasks();
let activeReminder = null;
let reminderCloseTimer = null;

const $ = (selector) => document.querySelector(selector);
const dialog = $("#task-dialog");
const form = $("#task-form");

function loadTasks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function persist() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
function reminderMinutes() { return Number($("#reminder-minutes")?.value || localStorage.getItem(REMINDER_KEY) || 5); }
function localDate(value) { return new Date(`${value}T00:00:00`); }
function taskDate(task) { return new Date(`${task.date}T${task.time || "00:00"}:00`); }
function today() { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate()); }
function sameDay(a, b) { return a.toDateString() === b.toDateString(); }
function formatDate(date) { return new Intl.DateTimeFormat(undefined, { month:"short", day:"numeric", year:"numeric" }).format(date); }
function formatTime(time) { return new Intl.DateTimeFormat(undefined, { hour:"numeric", minute:"2-digit" }).format(new Date(`2000-01-01T${time}`)); }
function escapeHTML(value) { const div = document.createElement("div"); div.textContent = value; return div.innerHTML; }
function toast(message) { const element = $("#toast"); element.textContent = message; element.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(() => element.classList.remove("show"), 2800); }

function reminderId(task, kind) { return `taskflow.reminder.${kind}.${task.id}.${task.date}.${task.time}`; }
function hideReminder() {
  clearTimeout(reminderCloseTimer);
  reminderCloseTimer = null;
  const popup = $("#reminder-popup");
  popup.hidden = true;
  popup.style.display = "none";
  activeReminder = null;
}
function displayReminder(task, kind) {
  clearTimeout(reminderCloseTimer);
  activeReminder = task;
  $("#reminder-title").textContent = kind === "due" ? "Your task is due now" : "A task is coming up";
  $("#reminder-message").textContent = kind === "due" ? `“${task.name}” is scheduled for now.` : `“${task.name}” is due at ${formatTime(task.time)}.`;
  const popup = $("#reminder-popup");
  popup.hidden = false;
  popup.style.display = "grid";
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(kind === "due" ? "TaskFlow: task due" : "TaskFlow: reminder", { body: `${task.name} — ${kind === "due" ? "due now" : `due at ${formatTime(task.time)}`}`, tag: reminderId(task, kind), renotify: true });
  }
  reminderCloseTimer = setTimeout(hideReminder, 15_000);
}
function checkReminders() {
  const now = new Date(); const advance = reminderMinutes() * 60_000;
  tasks.filter(task => task.status === "Pending").forEach(task => {
    const due = taskDate(task); const until = due - now;
    const earlyKey = reminderId(task, "early"); const dueKey = reminderId(task, "due");
    if (advance && until <= advance && until > 0 && !localStorage.getItem(earlyKey)) { localStorage.setItem(earlyKey, "1"); displayReminder(task, "early"); }
    if (until <= 0 && until > -60_000 && !localStorage.getItem(dueKey)) { localStorage.setItem(dueKey, "1"); displayReminder(task, "due"); }
  });
}
async function requestNotificationPermission() {
  if (!("Notification" in window)) return toast("This browser does not support desktop alerts. In-app pop-ups are still enabled.");
  try { const permission = await Notification.requestPermission(); toast(permission === "granted" ? "Desktop task alerts are enabled." : "Desktop alerts were not enabled. In-app pop-ups will still appear."); }
  catch { toast("Desktop alerts need HTTPS or localhost. In-app pop-ups will still appear."); }
}
function nextRecurringDate(task) {
  const date = taskDate(task);
  if (task.repeat === "Daily") date.setDate(date.getDate() + 1);
  if (task.repeat === "Weekly") date.setDate(date.getDate() + 7);
  if (task.repeat === "Monthly") {
    const originalDay = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + 1);
    date.setDate(Math.min(originalDay, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function completeTask(task) {
  if (task.repeat === "None") {
    task.status = "Completed";
    return "Task completed.";
  }
  task.date = nextRecurringDate(task);
  task.status = "Pending";
  return `Task completed. Next ${task.repeat.toLowerCase()} occurrence: ${formatDate(localDate(task.date))}.`;
}

function titleForView() { return ({all:"All tasks",today:"Due today",upcoming:"Upcoming tasks",completed:"Completed tasks"})[view]; }
function visibleTasks() {
  const query = $("#search").value.trim().toLowerCase();
  const priority = $("#priority-filter").value;
  const category = $("#category-filter").value;
  const now = today();
  return tasks.filter(task => {
    const due = localDate(task.date);
    const matchesView = view === "all" || (view === "today" && sameDay(due, now) && task.status !== "Completed") || (view === "upcoming" && due > now && task.status !== "Completed") || (view === "completed" && task.status === "Completed");
    const haystack = `${task.name} ${task.category} ${task.priority}`.toLowerCase();
    return matchesView && (priority === "All" || task.priority === priority) && (category === "All" || task.category === category) && (!query || haystack.includes(query));
  }).sort((a, b) => taskDate(a) - taskDate(b));
}

function render() {
  const now = new Date(); const start = today();
  $("#today-label").textContent = new Intl.DateTimeFormat(undefined, { weekday:"long", month:"long", day:"numeric" }).format(now).toUpperCase();
  $("#stat-total").textContent = tasks.length;
  $("#stat-today").textContent = tasks.filter(t => sameDay(localDate(t.date), start) && t.status !== "Completed").length;
  $("#stat-overdue").textContent = tasks.filter(t => localDate(t.date) < start && t.status !== "Completed").length;
  $("#stat-completed").textContent = tasks.filter(t => t.status === "Completed").length;
  $("#list-title").textContent = titleForView();
  document.querySelectorAll(".nav-link[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  const rows = visibleTasks();
  $("#task-count").textContent = `${rows.length} task${rows.length === 1 ? "" : "s"}`;
  $("#task-list").innerHTML = rows.map(task => rowHTML(task)).join("");
  $("#empty-state").hidden = rows.length !== 0;
}

function rowHTML(task) {
  const isDone = task.status === "Completed";
  const due = taskDate(task); const days = Math.round((localDate(task.date) - today()) / 86400000);
  const dateNote = isDone ? "Completed" : days < 0 ? `${Math.abs(days)} day${days === -1 ? "" : "s"} overdue` : days === 0 ? "Due today" : days === 1 ? "Tomorrow" : formatTime(task.time);
  return `<tr>
    <td><div class="task-name"><button class="check ${isDone ? "done" : ""}" data-action="toggle" data-id="${task.id}" aria-label="Mark ${escapeHTML(task.name)} as ${isDone ? "pending" : "completed"}">${isDone ? "✓" : ""}</button><span class="${isDone ? "is-done" : ""}">${escapeHTML(task.name)}</span></div></td>
    <td class="due">${formatDate(due)}<small>${dateNote}</small></td>
    <td><span class="badge priority-${task.priority.toLowerCase()}">${task.priority}</span></td>
    <td>${escapeHTML(task.category)}</td>
    <td><span class="badge status-${task.status.toLowerCase()}">${task.status}</span></td>
    <td><div class="row-actions"><button class="icon-button" data-action="edit" data-id="${task.id}" aria-label="Edit ${escapeHTML(task.name)}">✎</button><button class="icon-button danger" data-action="delete" data-id="${task.id}" aria-label="Delete ${escapeHTML(task.name)}">⌫</button></div></td>
  </tr>`;
}

function openForm(task) {
  form.reset();
  $("#dialog-title").textContent = task ? "Edit task" : "Create a task";
  $("#task-id").value = task?.id || "";
  $("#task-name").value = task?.name || "";
  $("#task-date").value = task?.date || new Date().toISOString().slice(0, 10);
  $("#task-time").value = task?.time || "09:00";
  $("#task-priority").value = task?.priority || "Medium";
  $("#task-category").value = task?.category || "Work";
  $("#task-repeat").value = task?.repeat || "None";
  $("#task-status").value = task?.status || "Pending";
  dialog.showModal(); $("#task-name").focus();
}
function saveTask(event) {
  event.preventDefault();
  const name = $("#task-name").value.trim();
  if (!name || /^\d+$/.test(name)) return toast("Enter a valid task name.");
  const entry = { id: $("#task-id").value || crypto.randomUUID(), name, date: $("#task-date").value, time: $("#task-time").value, priority: $("#task-priority").value, category: $("#task-category").value, repeat: $("#task-repeat").value, status: $("#task-status").value };
  const index = tasks.findIndex(task => task.id === entry.id);
  if (index >= 0) tasks[index] = entry; else tasks.push(entry);
  persist(); dialog.close(); render(); checkReminders(); toast(index >= 0 ? "Task updated." : "Task created.");
}
function handleTaskAction(event) {
  const button = event.target.closest("button[data-action]"); if (!button) return;
  const index = tasks.findIndex(task => task.id === button.dataset.id); if (index < 0) return;
  if (button.dataset.action === "edit") openForm(tasks[index]);
  if (button.dataset.action === "toggle") { const message = tasks[index].status === "Completed" ? (tasks[index].status = "Pending", "Task marked pending.") : completeTask(tasks[index]); persist(); render(); toast(message); }
  if (button.dataset.action === "delete" && confirm(`Delete “${tasks[index].name}”?`)) { tasks.splice(index, 1); persist(); render(); toast("Task deleted."); }
}

function csvRow(values) { return values.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","); }
function exportCSV() {
  const rows = [FIELDS, ...tasks.map((task, index) => [index + 1, task.name, task.date, toCSVTime(task.time), task.priority, task.category, task.status, task.repeat])];
  const file = new Blob([rows.map(csvRow).join("\r\n")], { type:"text/csv;charset=utf-8" });
  const link = Object.assign(document.createElement("a"), { href:URL.createObjectURL(file), download:"tasks.csv" }); link.click(); URL.revokeObjectURL(link.href); toast("tasks.csv downloaded.");
}
function toCSVTime(time) { return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", hour12:true }); }
function parseCSV(text) {
  const records = []; let record = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) { const char = text[i]; if (char === '"') { if (quoted && text[i + 1] === '"') { field += char; i++; } else quoted = !quoted; } else if (char === "," && !quoted) { record.push(field); field = ""; } else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && text[i + 1] === "\n") i++; record.push(field); if (record.some(value => value.trim())) records.push(record); record = []; field = ""; } else field += char; }
  record.push(field); if (record.some(value => value.trim())) records.push(record); return records;
}
function normalizeTime(value) { const input = value.trim(); const match = input.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i); if (!match) return /^\d{2}:\d{2}$/.test(input) ? input : "09:00"; let hours = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0); return `${String(hours).padStart(2,"0")}:${match[2]}`; }
function importCSV(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader(); reader.onload = () => {
    const rows = parseCSV(reader.result); const headers = rows.shift()?.map(value => value.trim());
    if (!headers || !FIELDS.every(field => headers.includes(field))) return toast("This is not a compatible tasks.csv file.");
    const imported = rows.map(row => Object.fromEntries(headers.map((header, i) => [header, row[i] || ""]))).filter(row => row["Task Name"] && row.Date).map(row => ({ id:crypto.randomUUID(), name:row["Task Name"].trim(), date:row.Date.trim(), time:normalizeTime(row.Time), priority:["High","Medium","Low"].includes(row.Priority) ? row.Priority : "Medium", category:["Work","Study","Personal","Others"].includes(row.Category) ? row.Category : "Others", status:row.Status === "Completed" ? "Completed" : "Pending", repeat:["Daily","Weekly","Monthly"].includes(row.Repeat) ? row.Repeat : "None" }));
    if (!imported.length) return toast("No valid tasks were found in the CSV.");
    if (tasks.length && !confirm("Replace the current browser task list with the imported CSV?")) return;
    tasks = imported; persist(); render(); toast(`${tasks.length} task(s) imported.`);
  }; reader.readAsText(file); event.target.value = "";
}

$("#new-task").addEventListener("click", () => openForm());
$(".empty-add").addEventListener("click", () => openForm());
$("#task-form").addEventListener("submit", saveTask);
document.querySelectorAll(".close-dialog").forEach(button => button.addEventListener("click", () => dialog.close()));
$("#task-list").addEventListener("click", handleTaskAction);
$("#search").addEventListener("input", render);
$("#priority-filter").addEventListener("change", render);
$("#category-filter").addEventListener("change", render);
document.querySelectorAll(".nav-link[data-view]").forEach(button => button.addEventListener("click", () => { view = button.dataset.view; render(); }));
$("#export-csv").addEventListener("click", exportCSV);
$("#csv-import").addEventListener("change", importCSV);
$("#notification-access").addEventListener("click", requestNotificationPermission);
$("#reminder-minutes").addEventListener("change", (event) => { localStorage.setItem(REMINDER_KEY, event.target.value); toast(`Reminder set for ${event.target.options[event.target.selectedIndex].text.toLowerCase()}.`); checkReminders(); });
$("#reminder-dismiss").addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); hideReminder(); });
$("#reminder-complete").addEventListener("click", () => { let message = "Task marked completed."; if (activeReminder) { const task = tasks.find(item => item.id === activeReminder.id); if (task) { message = completeTask(task); persist(); render(); } } hideReminder(); toast(message); });
const savedReminder = localStorage.getItem(REMINDER_KEY); if (savedReminder) $("#reminder-minutes").value = savedReminder;
render();
checkReminders();
setInterval(checkReminders, 30_000);
