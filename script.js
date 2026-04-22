/* Clean Single-List Task Manager - Modern UI */

const KEY = "task_manager_v1";
let tasks = loadTasks();

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  renderTasks();
  updateProgress();

  // Theme toggle setup
  $("#theme-toggle").addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    $("#theme-toggle").textContent =
      document.body.classList.contains("light-mode") ? "☀️" : "🌙";
  });
});


function $(q) { return document.querySelector(q); }

/* -------------------- EVENTS -------------------- */

function bindEvents(){
  $("#task-form").addEventListener("submit", handleFormSubmit);
  $("#clear-btn").addEventListener("click", clearAll);

  $("#filter-status").addEventListener("change", renderTasks);
  $("#filter-priority").addEventListener("change", renderTasks);
  $("#filter-category").addEventListener("input", renderTasks);
  $("#search-text").addEventListener("input", renderTasks);

  $("#show-all").addEventListener("click", resetFilters);
}

/* -------------------- CRUD -------------------- */

function handleFormSubmit(e){
  e.preventDefault();

  const id = $("#editing-id").value;
  const task = {
    title: $("#task-title").value.trim(),
    description: $("#task-desc").value.trim(),
    priority: $("#task-priority").value,
    category: $("#task-category").value.trim(),
    dueDate: $("#task-due").value,
    status: "pending",
    createdAt: new Date().toISOString()
  };

  if(id){
    updateTask(id, task);
  } else {
    addTask(task);
  }

  e.target.reset();
  $("#editing-id").value = "";
  $("#save-btn").textContent = "Add Task";
  renderTasks();
}

/* ADD TASK */
function addTask(task){
  task.id = "t_" + Math.random().toString(36).substr(2,9);
  tasks.unshift(task);
  saveTasks();
  updateProgress();
}

/* UPDATE TASK */
function updateTask(id, newData){
  const t = tasks.find(t => t.id === id);
  Object.assign(t, newData);
  saveTasks();
  updateProgress();
}

/* DELETE TASK */
function deleteTask(id){
  if(confirm("Delete this task?")){
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    updateProgress();
  }
}

/* TOGGLE STATUS */
function toggleStatus(id){
  const t = tasks.find(t => t.id === id);
  t.status = t.status === "pending" ? "completed" : "pending";
  saveTasks();
  renderTasks();
  updateProgress();
}

/* CLEAR ALL */
function clearAll(){
  if(confirm("Clear ALL tasks?")){
    tasks = [];
    saveTasks();
    renderTasks();
    updateProgress();
  }
}

/* -------------------- RENDER -------------------- */

function renderTasks(){
  const container = $("#task-list");
  container.innerHTML = "";

  const filtered = applyFilters(tasks);

if(filtered.length === 0){
  container.innerHTML = `<p class="empty-text" style="color:#9ba3b9;">No tasks found in this filter</p>`;
  updateProgress();
  return;
}

  filtered.forEach(task => container.appendChild(buildTaskCard(task)));
  updateProgress();  // move outside if-block, AFTER rendering
}


/* TASK CARD UI */
function buildTaskCard(task){
  const card = document.createElement("div");
  card.className = "task";
  card.draggable = true;
  card.dataset.id = task.id;

  /* Drag + drop */
  card.addEventListener("dragstart", () => card.classList.add("dragging"));
  card.addEventListener("dragend", () => card.classList.remove("dragging"));
  card.addEventListener("dragover", handleDragOver);
  card.addEventListener("drop", handleDrop);

  const meta = `
    <h3>${task.title} ${task.status === "completed" ? "✓" : ""}</h3>
    <p>${task.description || ""}</p>
    <div class="badges">
      <span class="badge priority-${task.priority}">${task.priority}</span>
      ${task.category ? `<span class="badge">${task.category}</span>` : ""}
      ${task.dueDate ? `<span class="badge">Due: ${task.dueDate}</span>` : ""}
    </div>
  `;

  const controls = `
    <button class="icon-btn" onclick="toggleStatus('${task.id}')">
      ${task.status === "pending" ? "Mark Done" : "Mark Pending"}
    </button>

    <button class="icon-btn" onclick="startEdit('${task.id}')">
      Edit
    </button>

    <button class="icon-btn" onclick="deleteTask('${task.id}')">
      Delete
    </button>
  `;

  const metaDiv = document.createElement("div");
  metaDiv.innerHTML = meta;

  const controlsDiv = document.createElement("div");
  controlsDiv.className = "controls";
  controlsDiv.innerHTML = controls;

  card.appendChild(metaDiv);
  card.appendChild(controlsDiv);

  return card;
}

/* -------------------- EDIT -------------------- */

function startEdit(id){
  const t = tasks.find(x => x.id === id);
  $("#task-title").value = t.title;
  $("#task-desc").value = t.description;
  $("#task-priority").value = t.priority;
  $("#task-category").value = t.category;
  $("#task-due").value = t.dueDate;
  $("#editing-id").value = t.id;
  $("#save-btn").textContent = "Update Task";

  window.scrollTo({top:0,behavior:"smooth"});
}

/* -------------------- FILTERS -------------------- */

function applyFilters(list){
  const status = $("#filter-status").value;
  const priority = $("#filter-priority").value;
  const category = $("#filter-category").value.toLowerCase();
  const search = $("#search-text").value.toLowerCase();

  return list.filter(t => {
    if(status !== "all" && t.status !== status) return false;
    if(priority !== "all" && t.priority !== priority) return false;
    if(category && !t.category.toLowerCase().includes(category)) return false;

    if(search){
      const hay = `${t.title} ${t.description} ${t.category}`.toLowerCase();
      if(!hay.includes(search)) return false;
    }
    return true;
  });
}

function resetFilters(){
  $("#filter-status").value = "all";
  $("#filter-priority").value = "all";
  $("#filter-category").value = "";
  $("#search-text").value = "";
  renderTasks();
}

/* -------------------- PROGRESS BAR -------------------- */

function updateProgress(){
  const total = tasks.length;
  const done = tasks.filter(t => t.status === "completed").length;

  if(total === 0){
    $("#progress-fill").style.width = "0%";
    $("#progress-text").textContent = "0% Completed";
    $("#progress-fill").style.background = "var(--accent)";
    return;
  }

  const percent = Math.round((done / total) * 100);
  $("#progress-fill").style.width = percent + "%";
  $("#progress-text").textContent = `${percent}% Completed`;

  // Change color + trigger confetti at 100%
  if(percent === 100){
    $("#progress-fill").style.background = "#22c55e"; // green
    startConfetti();
  } else {
    $("#progress-fill").style.background = "var(--accent)";
  }
}

/* -------------------- DRAG & DROP -------------------- */

function handleDragOver(e){ e.preventDefault(); }

function handleDrop(e){
  e.preventDefault();
  const dragged = document.querySelector(".dragging");
  if(dragged && dragged !== this){
    this.before(dragged);
    reorderTasks();
  }
}

function reorderTasks(){
  const ids = [...document.querySelectorAll(".task")].map(e => e.dataset.id);
  tasks.sort((a,b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  saveTasks();
}

/* -------------------- STORAGE -------------------- */

function saveTasks(){ localStorage.setItem(KEY, JSON.stringify(tasks)); }
function loadTasks(){ return JSON.parse(localStorage.getItem(KEY) || "[]"); }

function startConfetti(){
  confetti({
    particleCount: 120,
    spread: 80,
    origin: { y: 0.6 }
  });
}
