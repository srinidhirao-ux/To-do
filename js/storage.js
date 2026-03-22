(function () {
  var USERS_KEY = "taskflow_users";
  var SESSION_KEY = "taskflow_session";
  var TASKS_KEY = "taskflow_tasks";
  var PREFERENCES_KEY = "taskflow_preferences";

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getUsers() {
    return read(USERS_KEY, []);
  }

  function saveUsers(users) {
    write(USERS_KEY, users);
  }

  function findUserByEmail(email) {
    var normalized = String(email || "").trim().toLowerCase();
    return getUsers().find(function (user) {
      return user.email === normalized;
    }) || null;
  }

  function createUser(user) {
    var users = getUsers();
    users.push(user);
    saveUsers(users);
    return user;
  }

  function setSession(session) {
    write(SESSION_KEY, session);
  }

  function getSession() {
    return read(SESSION_KEY, null);
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function getTasksMap() {
    return read(TASKS_KEY, {});
  }

  function saveTasksMap(tasksMap) {
    write(TASKS_KEY, tasksMap);
  }

  function getTasksByUser(userId) {
    var tasksMap = getTasksMap();
    return Array.isArray(tasksMap[userId]) ? tasksMap[userId] : [];
  }

  function saveTasksByUser(userId, tasks) {
    var tasksMap = getTasksMap();
    tasksMap[userId] = tasks;
    saveTasksMap(tasksMap);
  }

  function getPreferencesMap() {
    return read(PREFERENCES_KEY, {});
  }

  function savePreferencesMap(preferencesMap) {
    write(PREFERENCES_KEY, preferencesMap);
  }

  function getUserPreferences(userId) {
    var preferencesMap = getPreferencesMap();
    return preferencesMap[userId] || { theme: "light" };
  }

  function saveUserPreferences(userId, preferences) {
    var preferencesMap = getPreferencesMap();
    preferencesMap[userId] = preferences;
    savePreferencesMap(preferencesMap);
  }

  window.StorageHelper = {
    getUsers: getUsers,
    saveUsers: saveUsers,
    findUserByEmail: findUserByEmail,
    createUser: createUser,
    setSession: setSession,
    getSession: getSession,
    clearSession: clearSession,
    getTasksByUser: getTasksByUser,
    saveTasksByUser: saveTasksByUser,
    getUserPreferences: getUserPreferences,
    saveUserPreferences: saveUserPreferences
  };
})();
