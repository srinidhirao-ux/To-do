(function () {
  var storage = window.StorageHelper;
  var page = document.body.getAttribute("data-page");

  if (page !== "dashboard") {
    return;
  }

  var state = {
    currentUser: null,
    tasks: [],
    filter: "all",
    search: "",
    editingTaskId: null,
    draggedTaskId: null
  };

  function getCurrentUser() {
    var session = storage.getSession();
    if (!session) {
      window.location.href = "index.html";
      return null;
    }

    return storage.getUsers().find(function (user) {
      return user.id === session.userId;
    }) || null;
  }

  function showAlert(message, type) {
    var box = document.getElementById("alertBox");
    if (!box) {
      return;
    }

    box.textContent = message;
    box.className = "alert";
    box.classList.add(type === "success" ? "alert-success" : "alert-error");
    box.classList.remove("hidden");

    window.clearTimeout(showAlert.timeoutId);
    showAlert.timeoutId = window.setTimeout(function () {
      box.classList.add("hidden");
    }, 2600);
  }

  function formatDate(dateValue) {
    if (!dateValue) {
      return "No due date";
    }

    var date = new Date(dateValue);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function formatCreatedAt(dateValue) {
    return new Date(dateValue).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function saveTasks() {
    storage.saveTasksByUser(state.currentUser.id, state.tasks);
  }

  function loadTasks() {
    state.tasks = storage.getTasksByUser(state.currentUser.id);
  }

  function applyTheme() {
    var preferences = storage.getUserPreferences(state.currentUser.id);
    document.body.classList.toggle("dark-mode", preferences.theme === "dark");
  }

  function toggleTheme() {
    var preferences = storage.getUserPreferences(state.currentUser.id);
    var nextTheme = preferences.theme === "dark" ? "light" : "dark";
    storage.saveUserPreferences(state.currentUser.id, { theme: nextTheme });
    applyTheme();
    showAlert("Theme updated.", "success");
  }

  function resetForm() {
    document.getElementById("taskForm").reset();
    document.getElementById("taskId").value = "";
    document.getElementById("taskFormTitle").textContent = "Create a task";
    document.getElementById("cancelEditBtn").classList.add("hidden");
    document.getElementById("taskTitleError").textContent = "";
    state.editingTaskId = null;
  }

  function populateUserInfo() {
    document.getElementById("userName").textContent = state.currentUser.name;
    document.getElementById("userEmail").textContent = state.currentUser.email;
  }

  function updateSummary() {
    var total = state.tasks.length;
    var completed = state.tasks.filter(function (task) {
      return task.status === "completed";
    }).length;
    var pending = total - completed;

    document.getElementById("totalTasks").textContent = String(total);
    document.getElementById("completedTasks").textContent = String(completed);
    document.getElementById("pendingTasks").textContent = String(pending);
  }

  function matchesFilter(task) {
    if (state.filter === "completed") {
      return task.status === "completed";
    }

    if (state.filter === "pending") {
      return task.status === "pending";
    }

    return true;
  }

  function matchesSearch(task) {
    var query = state.search.trim().toLowerCase();
    if (!query) {
      return true;
    }

    return task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query);
  }

  function getVisibleTasks() {
    return state.tasks.filter(function (task) {
      return matchesFilter(task) && matchesSearch(task);
    });
  }

  function createTaskCard(task) {
    var article = document.createElement("article");
    article.className = "task-item" + (task.status === "completed" ? " completed" : "");
    article.draggable = true;
    article.dataset.taskId = task.id;

    article.innerHTML = [
      '<div class="task-top">',
      '  <div>',
      '    <h3 class="task-title"></h3>',
      '  </div>',
      '  <span class="badge"></span>',
      '</div>',
      ' <p class="task-description"></p>',
      ' <div class="task-meta">',
      '   <span class="meta-chip created-chip"></span>',
      '   <span class="meta-chip due-chip"></span>',
      ' </div>',
      ' <div class="task-actions">',
      '   <button type="button" class="btn btn-secondary toggle-btn"></button>',
      '   <button type="button" class="btn btn-secondary edit-btn">Edit</button>',
      '   <button type="button" class="btn btn-ghost delete-btn">Delete</button>',
      ' </div>'
    ].join("");

    article.querySelector(".task-title").textContent = task.title;
    article.querySelector(".task-description").textContent = task.description || "No description added.";

    var badge = article.querySelector(".badge");
    badge.textContent = task.status === "completed" ? "Completed" : "Pending";
    badge.classList.add(task.status === "completed" ? "badge-completed" : "badge-pending");

    article.querySelector(".created-chip").textContent = "Created: " + formatCreatedAt(task.createdAt);
    article.querySelector(".due-chip").textContent = "Due: " + formatDate(task.dueDate);
    article.querySelector(".toggle-btn").textContent = task.status === "completed" ? "Mark Pending" : "Mark Completed";

    article.querySelector(".toggle-btn").addEventListener("click", function () {
      toggleTaskStatus(task.id);
    });

    article.querySelector(".edit-btn").addEventListener("click", function () {
      startEdit(task.id);
    });

    article.querySelector(".delete-btn").addEventListener("click", function () {
      deleteTask(task.id);
    });

    article.addEventListener("dragstart", function () {
      state.draggedTaskId = task.id;
      article.classList.add("dragging");
    });

    article.addEventListener("dragend", function () {
      state.draggedTaskId = null;
      article.classList.remove("dragging");
    });

    article.addEventListener("dragover", function (event) {
      event.preventDefault();
    });

    article.addEventListener("drop", function (event) {
      event.preventDefault();
      if (!state.draggedTaskId || state.draggedTaskId === task.id) {
        return;
      }

      reorderTasks(state.draggedTaskId, task.id);
    });

    return article;
  }

  function renderTasks() {
    var list = document.getElementById("taskList");
    var tasks = getVisibleTasks();
    list.innerHTML = "";

    if (!tasks.length) {
      list.innerHTML = '<div class="empty-state">No tasks match your current filter. Add one to get started.</div>';
      updateSummary();
      return;
    }

    tasks.forEach(function (task) {
      list.appendChild(createTaskCard(task));
    });

    updateSummary();
  }

  function createTaskPayload(formValues) {
    return {
      id: "task_" + Date.now(),
      title: formValues.title,
      description: formValues.description,
      status: "pending",
      createdAt: new Date().toISOString(),
      dueDate: formValues.dueDate || ""
    };
  }

  function handleTaskSubmit(event) {
    event.preventDefault();

    var title = document.getElementById("taskTitle").value.trim();
    var description = document.getElementById("taskDescription").value.trim();
    var dueDate = document.getElementById("taskDueDate").value;
    var taskId = document.getElementById("taskId").value;
    var errorNode = document.getElementById("taskTitleError");

    errorNode.textContent = "";
    if (!title) {
      errorNode.textContent = "Task title is required.";
      showAlert("Please add a task title.", "error");
      return;
    }

    if (taskId) {
      state.tasks = state.tasks.map(function (task) {
        if (task.id !== taskId) {
          return task;
        }

        return {
          id: task.id,
          title: title,
          description: description,
          status: task.status,
          createdAt: task.createdAt,
          dueDate: dueDate
        };
      });

      saveTasks();
      renderTasks();
      resetForm();
      showAlert("Task updated successfully.", "success");
      return;
    }

    state.tasks.unshift(createTaskPayload({
      title: title,
      description: description,
      dueDate: dueDate
    }));
    saveTasks();
    renderTasks();
    resetForm();
    showAlert("Task created successfully.", "success");
  }

  function startEdit(taskId) {
    var task = state.tasks.find(function (entry) {
      return entry.id === taskId;
    });

    if (!task) {
      return;
    }

    state.editingTaskId = taskId;
    document.getElementById("taskId").value = task.id;
    document.getElementById("taskTitle").value = task.title;
    document.getElementById("taskDescription").value = task.description;
    document.getElementById("taskDueDate").value = task.dueDate || "";
    document.getElementById("taskFormTitle").textContent = "Edit task";
    document.getElementById("cancelEditBtn").classList.remove("hidden");
    document.getElementById("taskForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteTask(taskId) {
    state.tasks = state.tasks.filter(function (task) {
      return task.id !== taskId;
    });
    saveTasks();
    renderTasks();

    if (state.editingTaskId === taskId) {
      resetForm();
    }

    showAlert("Task deleted.", "success");
  }

  function toggleTaskStatus(taskId) {
    state.tasks = state.tasks.map(function (task) {
      if (task.id !== taskId) {
        return task;
      }

      return {
        id: task.id,
        title: task.title,
        description: task.description,
        status: task.status === "completed" ? "pending" : "completed",
        createdAt: task.createdAt,
        dueDate: task.dueDate || ""
      };
    });

    saveTasks();
    renderTasks();
    showAlert("Task status updated.", "success");
  }

  function reorderTasks(sourceTaskId, targetTaskId) {
    var sourceIndex = state.tasks.findIndex(function (task) {
      return task.id === sourceTaskId;
    });
    var targetIndex = state.tasks.findIndex(function (task) {
      return task.id === targetTaskId;
    });

    if (sourceIndex === -1 || targetIndex === -1) {
      return;
    }

    var movedTask = state.tasks.splice(sourceIndex, 1)[0];
    state.tasks.splice(targetIndex, 0, movedTask);
    saveTasks();
    renderTasks();
    showAlert("Task order updated.", "success");
  }

  function setupFilters() {
    Array.prototype.forEach.call(document.querySelectorAll(".filter-btn"), function (button) {
      button.addEventListener("click", function () {
        state.filter = button.dataset.filter;
        Array.prototype.forEach.call(document.querySelectorAll(".filter-btn"), function (btn) {
          btn.classList.toggle("active", btn === button);
        });
        renderTasks();
      });
    });
  }

  function setupSearch() {
    document.getElementById("searchInput").addEventListener("input", function (event) {
      state.search = event.target.value;
      renderTasks();
    });
  }

  function setupLogout() {
    document.getElementById("logoutBtn").addEventListener("click", function () {
      storage.clearSession();
      window.location.href = "index.html";
    });
  }

  function init() {
    state.currentUser = getCurrentUser();
    if (!state.currentUser) {
      return;
    }

    populateUserInfo();
    loadTasks();
    applyTheme();

    document.getElementById("taskForm").addEventListener("submit", handleTaskSubmit);
    document.getElementById("cancelEditBtn").addEventListener("click", resetForm);
    document.getElementById("themeToggle").addEventListener("click", toggleTheme);

    setupFilters();
    setupSearch();
    setupLogout();
    renderTasks();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
