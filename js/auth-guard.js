(function (global) {
  "use strict";

  function requireSession() {
    try {
      if (global.DemoCredentials.currentAccount()) return;
    } catch { /* A session must be readable to open the Demo workspace. */ }
    global.location.replace("login.html");
  }

  requireSession();
  global.addEventListener("pageshow", requireSession);
  global.addEventListener("storage", requireSession);
})(window);
