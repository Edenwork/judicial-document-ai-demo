(function (global) {
  "use strict";

  const form = document.getElementById("loginForm");
  const accountInput = document.getElementById("loginAccount");
  const passwordInput = document.getElementById("loginPassword");
  const passwordToggle = document.getElementById("togglePassword");
  const loginButton = document.getElementById("loginButton");
  const loginMessage = document.getElementById("loginMessage");
  const forgotButton = document.getElementById("forgotPassword");
  const alternateButton = document.getElementById("alternateDemoAccount");
  const credentials = global.DemoCredentials;
  const loginButtonContent = loginButton.innerHTML;
  let resetRequestDialog;
  let resetDialog;

  function renderIcons() {
    if (global.lucide) global.lucide.createIcons();
  }

  function showMessage(message) {
    loginMessage.textContent = message;
    loginMessage.hidden = false;
  }

  function prepareDemoLogin() {
    try {
      const options = credentials.demoLoginOptions();
      accountInput.value = options.email;
      passwordInput.value = options.password;
      alternateButton.hidden = Boolean(options.password) || !options.alternative;
      if (!options.password) {
        showMessage("此帳號目前無法使用預設密碼。請輸入可用的帳號與目前密碼。");
      }
    } catch {
      showMessage("此瀏覽器暫時無法讀取 Demo 帳號。");
    }
  }

  alternateButton.addEventListener("click", function () {
    try {
      const { alternative } = credentials.demoLoginOptions();
      if (alternative) {
        accountInput.value = alternative.email;
        passwordInput.value = alternative.password;
        accountInput.classList.remove("is-invalid");
        passwordInput.classList.remove("is-invalid");
        form.classList.remove("was-validated");
        showMessage("已填入另一個可用的 Demo 帳號。首次登入時請變更預設密碼。");
        loginButton.focus();
        alternateButton.hidden = true;
        return;
      }
    } catch { /* The browser may restrict Demo storage. */ }
    showMessage("目前無其他可用預設密碼登入的 Demo 帳號。請使用你的帳號與目前密碼。");
  });

  passwordToggle.addEventListener("click", function () {
    const showPassword = passwordInput.type === "password";
    passwordInput.type = showPassword ? "text" : "password";
    passwordToggle.setAttribute("aria-label", showPassword ? "隱藏密碼" : "顯示密碼");
    passwordToggle.setAttribute("aria-pressed", String(showPassword));
    passwordToggle.innerHTML = '<i data-lucide="' + (showPassword ? "eye-off" : "eye") + '"></i>';
    renderIcons();
  });

  forgotButton.addEventListener("click", function () {
    resetRequestDialog = global.AccountSecurity.resetRequest(accountInput.value.trim());
  });

  function openResetPreview() {
    try {
      resetDialog = global.AccountSecurity.previewResetVerification(() => {
        const previewDialog = global.AccountSecurity.password("preview", "preview@example.com", () => {
          showMessage("密碼重設預覽完成。");
          previewDialog.addEventListener("close", () => forgotButton.focus(), { once: true });
        });
        resetDialog = previewDialog;
      });
    } catch {
      showMessage("此瀏覽器暫時無法開啟密碼重設預覽。");
    }
  }

  function openResetLink() {
    if (!global.location.hash.startsWith("#reset=")) {
      if (resetDialog?.open) resetDialog.close();
      return;
    }
    const token = global.location.hash.slice("#reset=".length);
    let account = null;
    try {
      if (/^[a-f0-9]{64}$/.test(token)) account = credentials.resolveReset(token);
    } catch { /* The Demo link requires browser storage. */ }
    if (resetRequestDialog?.open) resetRequestDialog.close();
    if (resetDialog?.open) resetDialog.close();
    if (!account) {
      showMessage("重設連結已失效，請從「忘記密碼」重新寄送。");
      return;
    }
    loginMessage.hidden = true;
    resetDialog = global.AccountSecurity.verifyReset(token, account, ({ username, authorization }) => {
      const passwordDialog = global.AccountSecurity.password("reset", username, id => {
        accountInput.value = credentials.emailForId(id);
        passwordInput.value = "";
        passwordInput.classList.remove("is-invalid");
        form.classList.remove("was-validated");
        global.history.replaceState(null, "", global.location.pathname + global.location.search);
        showMessage("密碼重設成功，請重新登入。");
        passwordDialog.addEventListener("close", () => passwordInput.focus(), { once: true });
      }, { manageCredential: true, resetAuthorization: authorization });
      resetDialog = passwordDialog;
    }, openResetPreview);
  }

  global.addEventListener("hashchange", openResetLink);
  prepareDemoLogin();
  openResetLink();

  function restoreLoginButton() {
    loginButton.disabled = false;
    forgotButton.disabled = false;
    alternateButton.disabled = false;
    loginButton.innerHTML = loginButtonContent;
    renderIcons();
  }

  function enterDemo(account) {
    global.localStorage.setItem("judicial-demo-session", account);
    global.location.replace("index.html");
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (loginButton.disabled) return;
    form.classList.add("was-validated");
    loginMessage.hidden = true;

    const accountInvalid = !accountInput.validity.valid;
    const passwordMissing = !passwordInput.value;
    accountInput.classList.toggle("is-invalid", accountInvalid);
    passwordInput.classList.toggle("is-invalid", passwordMissing);
    if (accountInvalid || passwordMissing) {
      showMessage("請輸入有效的 Email 帳號與密碼。");
      return;
    }

    loginButton.disabled = true;
    forgotButton.disabled = true;
    alternateButton.disabled = true;
    loginButton.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>驗證身分中...</span>';
    const email = accountInput.value.trim();
    const password = passwordInput.value;
    try {
      const result = await credentials.authenticate(email, password);
      if (!result) {
        passwordInput.classList.add("is-invalid");
        showMessage("Email 或密碼不正確，可使用「忘記密碼」重設示範密碼。");
        alternateButton.hidden = !credentials.demoLoginOptions().alternative;
        restoreLoginButton();
        passwordInput.focus();
        return;
      }
      const account = result.username;
      if (result.first) {
        global.localStorage.removeItem("judicial-demo-session");
        const dialog = global.AccountSecurity.password("first", account, () => enterDemo(account), {
          manageCredential: true,
          currentPassword: password,
        });
        dialog.addEventListener("close", () => {
          restoreLoginButton();
          passwordInput.focus();
        });
        return;
      }
      enterDemo(account);
    } catch {
      showMessage("此瀏覽器暫時無法完成示範登入，請稍後再試。");
      restoreLoginButton();
    }
  });

  [accountInput, passwordInput].forEach(function (input) {
    input.addEventListener("input", function () { input.classList.remove("is-invalid"); });
  });

  renderIcons();
})(window);
