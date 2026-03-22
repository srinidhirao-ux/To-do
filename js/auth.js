(function () {
  var storage = window.StorageHelper;
  var page = document.body.getAttribute("data-page");

  function redirect(path) {
    window.location.href = path;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
  }

  function clearError(id) {
    var node = document.getElementById(id);
    if (node) {
      node.textContent = "";
    }
  }

  function setError(id, message) {
    var node = document.getElementById(id);
    if (node) {
      node.textContent = message;
    }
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
    }, 2800);
  }

  function requireGuest() {
    var session = storage.getSession();
    if (session && page !== "dashboard") {
      redirect("dashboard.html");
    }
  }

  function requireAuth() {
    var session = storage.getSession();
    if (!session && page === "dashboard") {
      redirect("index.html");
    }
  }

  function handleSignup() {
    var form = document.getElementById("signupForm");
    if (!form) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      clearError("signupNameError");
      clearError("signupEmailError");
      clearError("signupPasswordError");

      var name = document.getElementById("signupName").value.trim();
      var email = document.getElementById("signupEmail").value.trim().toLowerCase();
      var password = document.getElementById("signupPassword").value.trim();
      var hasError = false;

      if (name.length < 2) {
        setError("signupNameError", "Please enter your full name.");
        hasError = true;
      }

      if (!isValidEmail(email)) {
        setError("signupEmailError", "Enter a valid email address.");
        hasError = true;
      } else if (storage.findUserByEmail(email)) {
        setError("signupEmailError", "An account with this email already exists.");
        hasError = true;
      }

      if (password.length < 6) {
        setError("signupPasswordError", "Password must be at least 6 characters.");
        hasError = true;
      }

      if (hasError) {
        showAlert("Please fix the highlighted fields.", "error");
        return;
      }

      var user = {
        id: "user_" + Date.now(),
        name: name,
        email: email,
        password: password,
        createdAt: new Date().toISOString()
      };

      storage.createUser(user);
      showAlert("Signup successful. Redirecting to login...", "success");
      form.reset();

      window.setTimeout(function () {
        redirect("index.html");
      }, 1100);
    });
  }

  function handleLogin() {
    var form = document.getElementById("loginForm");
    if (!form) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      clearError("loginEmailError");
      clearError("loginPasswordError");

      var email = document.getElementById("loginEmail").value.trim().toLowerCase();
      var password = document.getElementById("loginPassword").value.trim();
      var hasError = false;

      if (!isValidEmail(email)) {
        setError("loginEmailError", "Enter a valid email address.");
        hasError = true;
      }

      if (password.length < 6) {
        setError("loginPasswordError", "Password must be at least 6 characters.");
        hasError = true;
      }

      if (hasError) {
        showAlert("Please fix the highlighted fields.", "error");
        return;
      }

      var user = storage.findUserByEmail(email);
      if (!user || user.password !== password) {
        showAlert("Invalid email or password.", "error");
        return;
      }

      storage.setSession({
        userId: user.id,
        email: user.email,
        loginAt: new Date().toISOString()
      });

      showAlert("Login successful. Opening dashboard...", "success");

      window.setTimeout(function () {
        redirect("dashboard.html");
      }, 900);
    });
  }

  function init() {
    if (!storage) {
      return;
    }

    requireAuth();
    requireGuest();
    handleSignup();
    handleLogin();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
