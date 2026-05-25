const modalOverlay = document.getElementById("modal-overlay");
const modalClose = document.getElementById("modal-close");
const btnCancel = document.getElementById("btn-cancel");
const btnSubmit = document.getElementById("btn-submit");
const inputTitle = document.getElementById("inp-title");
const inputDate = document.getElementById("inp-date");
const tagOptions = document.querySelectorAll(".tag-opt");

// tracks which column's Add Task button was clicked
let targetColumn = "backlog";

// functions
function openModal(columnId) {
  targetColumn = columnId;
  modalOverlay.classList.add("open");
  inputTitle.value = "";
  inputDate.value = "";
  clearTagSelection();
  setTimeout(() => inputTitle.focus(), 50);
}

function closeModal() {
  modalOverlay.classList.remove("open");
}

// event listeners
// close button inside the modal
modalClose.addEventListener("click", closeModal);
btnCancel.addEventListener("click", closeModal);

// click outside the modal to close
modalOverlay.addEventListener("click", function (event) {
  if (event.target === modalOverlay) {
    closeModal();
  }
});

// tag selection
function clearTagSelection() {
  tagOptions.forEach(function (tag) {
    tag.classList.remove("selected");
  });
}

// wire up each tag option
tagOptions.forEach(function (tag) {
  tag.addEventListener("click", function () {
    clearTagSelection();
    tag.classList.add("selected");
  });
});

function getSelectedTag() {
  let selected = null;
  tagOptions.forEach(function (tag) {
    if (tag.classList.contains("selected")) {
      selected = tag;
    }
  });
  return selected;
}

// task submission

btnSubmit.addEventListener("click", submitTask);

// also submit when 'enter' is pressed in the title field
document.addEventListener("keydown", function (event) {
  if (event.key === "Enter" && modalOverlay.classList.contains("open")) {
    submitTask();
  }
});

function submitTask() {
  const title = inputTitle.value.trim();

  // validation - shake and abort if title is empty
  if (title === "") {
    inputTitle.classList.add("input-error");
    setTimeout(function () {
      inputTitle.classList.remove("input-error");
    }, 400);
    inputTitle.focus();
    return;
  }

  const date = inputDate.value.trim() || "—";
  const selectedTag = getSelectedTag();
  const tagKey = selectedTag ? selectedTag.dataset.tag : "css";
  const isActive = targetColumn === "inprogress";
  const isDone = targetColumn === "done";

  // build the card HTML string
  const tagClassMap = {
    css: "tag-css",
    js: "tag-js",
    ui: "tag-ui",
    copy: "tag-copy",
  };
  const tagClass = tagClassMap[tagKey] || "tag-css";

  const card = document.createElement("div");
  card.className =
    "task-card card-new" +
    (isActive ? " active-card" : "") +
    (isDone ? " done-card" : "");

  card.innerHTML = `
  <div class="card-top">
    <p class="task-title">${title}</p>
    <span class="card-tag ${tagClass}">${tagKey}</span>
  </div>
  <div class="card-bottom">
    <p class="task-date">${date}</p>
    <div class="card-actions">
      <div class="chk" onclick="markComplete(this.closest('.task-card'))"></div>
      <button class="delete-btn" onclick="deleteCard(this.closest('.task-card'))">&#x2715;</button>
    </div>
  </div>
`;

  // drop it into the right column
  const columnBody = document.getElementById("body-" + targetColumn);
  columnBody.appendChild(card);

  // update stats bar and column badge
  updateStats();

  saveTasks();
  closeModal();
}

function updateStats() {
  const backlogCount = document.getElementById("body-backlog").children.length;
  const inprogressCount =
    document.getElementById("body-inprogress").children.length;
  const doneCount = document.getElementById("body-done").children.length;
  const total = backlogCount + inprogressCount + doneCount;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  document.getElementById("stat-backlog").textContent = backlogCount;
  document.getElementById("stat-inprogress").textContent = inprogressCount;
  document.getElementById("stat-done").textContent = doneCount;
  document.getElementById("stat-pct").textContent = pct + "%";

  document.getElementById("count-backlog").textContent = backlogCount;
  document.getElementById("count-inprogress").textContent = inprogressCount;
  document.getElementById("count-done").textContent = doneCount;
}

function markComplete(card) {
  card.classList.toggle("done-card");
  const checkbox = card.querySelector(".chk");
  checkbox.classList.toggle("on");
  updateStats();
  saveTasks();
}

function deleteCard(card) {
  card.style.transition = "opacity 0.2s ease, transform 0.2s ease";
  card.style.opacity = "0";
  card.style.transform = "scale(0.92)";
  setTimeout(() => {
    card.remove();
    updateStats();
    saveTasks();
  }, 200);
}

// save all tasks to localStorage
function saveTasks() {
  const tasks = [];
  document.querySelectorAll(".task-card").forEach((card) => {
    tasks.push({
      title: card.querySelector(".task-title").textContent,
      date: card.querySelector(".task-date").textContent,
      tag: card.querySelector(".card-tag").textContent,
      column: card.closest(".column-body").id,
      complete: card.classList.contains("done-card"),
    });
  });
  localStorage.setItem("orbit-tasks", JSON.stringify(tasks));
}

// load tasks on page start
function loadTasks() {
  const saved = localStorage.getItem("orbit-tasks");
  if (!saved) return;

  JSON.parse(saved).forEach((task) => {
    const tagClassMap = {
      css: "tag-css",
      js: "tag-js",
      ui: "tag-ui",
      copy: "tag-copy",
    };
    const tagClass = tagClassMap[task.tag] || "tag-css";
    const isActive = task.column === "body-inprogress";
    const isDone = task.column === "body-done";

    const card = document.createElement("div");
    card.className =
      "task-card" +
      (isActive ? " active-card" : "") +
      (isDone ? " done-card" : "");

    card.innerHTML = `
      <div class="card-top">
        <p class="task-title">${task.title}</p>
        <span class="card-tag ${tagClass}">${task.tag || "css"}</span>
      </div>
      <div class="card-bottom">
        <p class="task-date">${task.date}</p>
        <div class="card-actions">
          <div class="chk ${task.complete ? "on" : ""}"
               onclick="markComplete(this.closest('.task-card'))"></div>
          <button class="delete-btn"
                  onclick="deleteCard(this.closest('.task-card'))">&#x2715;</button>
        </div>
      </div>
    `;

    const columnBody = document.getElementById(task.column);
    if (columnBody) {
      columnBody.appendChild(card);
    }
  });

  updateStats();
}

loadTasks();
