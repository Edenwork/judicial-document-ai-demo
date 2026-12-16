(function (global) {
  "use strict";

  const form = document.getElementById("loginForm");
  const accountInput = document.getElementById("loginAccount");
  const passwordInput = document.getElementById("loginPassword");
  const passwordToggle = document.getElementById("togglePassword");
  const loginButton = document.getElementById("loginButton");
  const loginMessage = document.getElementById("loginMessage");
  const forgotButton = document.getElementById("forgotPassword");
  const credentials = global.DemoCredentials;
  const loginButtonContent = loginButton.innerHTML;

  function renderIcons() {
    if (global.lucide) global.lucide.createIcons();
  }

  function showMessage(message) {
    loginMessage.textContent = message;
    loginMessage.hidden = false;
  }

  passwordToggle.addEventListener("click", function () {
    const showPassword = passwordInput.type === "password";
    passwordInput.type = showPassword ? "text" : "password";
    passwordToggle.setAttribute("aria-label", showPassword ? "隱藏密碼" : "顯示密碼");
    passwordToggle.setAttribute("aria-pressed", String(showPassword));
    passwordToggle.innerHTML = '<i data-lucide="' + (showPassword ? "eye-off" : "eye") + '"></i>';
    renderIcons();
  });

  forgotButton.addEventListener("click", function () {
    global.AccountSecurity.password("forgot", accountInput.value.trim(), id => {
      accountInput.value = id;
      passwordInput.value = "";
      form.classList.remove("was-validated");
      showMessage("示範密碼已重設，請使用新密碼登入。");
      passwordInput.focus();
    }, { manageCredential: true });
  });

  function restoreLoginButton() {
    loginButton.disabled = false;
    forgotButton.disabled = false;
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

    const accountMissing = !accountInput.value.trim();
    const passwordMissing = !passwordInput.value;
    accountInput.classList.toggle("is-invalid", accountMissing);
    passwordInput.classList.toggle("is-invalid", passwordMissing);
    if (accountMissing || passwordMissing) {
      showMessage("請輸入使用者帳號與密碼。");
      return;
    }

    loginButton.disabled = true;
    forgotButton.disabled = true;
    loginButton.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>驗證身分中...</span>';
    const enteredAccount = accountInput.value.trim();
    const account = enteredAccount.toLowerCase() === credentials.account ? credentials.account : enteredAccount;
    const password = passwordInput.value;
    try {
      if (account !== credentials.account) {
        enterDemo(account);
        return;
      }
      const result = await credentials.authenticate(account, password);
      if (!result) {
        passwordInput.classList.add("is-invalid");
        showMessage("密碼不正確，可使用「忘記密碼」重設示範密碼。");
        restoreLoginButton();
        passwordInput.focus();
        return;
      }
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
