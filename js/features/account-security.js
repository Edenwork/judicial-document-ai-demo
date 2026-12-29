/* Password dialogs for the interactive Demo. */
(function (global) {
  'use strict';
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const policy = { length: 8, classes: 3, history: 3, age: 0, notice: 0, failures: 5, lock: 15, idle: 20 };
  function modal(title, content) {
    const d = document.createElement('dialog');
    d.className = 'account-dialog';
    const id = 'account-dialog-' + (++modal.count);
    d.setAttribute('aria-labelledby', id);
    d.innerHTML = `<div class="account-dialog-head"><h3 id="${id}">${esc(title)}</h3><button class="icon-btn" type="button" data-dismiss aria-label="關閉">×</button></div>${content}`;
    document.body.append(d);
    const previous = document.activeElement;
    d.querySelector('[data-dismiss]').onclick = () => d.close();
    d.addEventListener('click', e => { if (e.target.closest('[data-cancel]')) d.close(); });
    d.addEventListener('close', () => { d.querySelectorAll('input[type=password]').forEach(i => { i.value = ''; }); d.remove(); if (previous?.isConnected) previous.focus(); });
    d.showModal();
    return d;
  }
  modal.count = 0;
  function validPassword(value, account) {
    const groups = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9\s]/].filter(r => r.test(value)).length;
    return value.length >= policy.length && groups >= policy.classes && value.toLowerCase() !== account.toLowerCase() && !/\s/.test(value);
  }
  function resetRequest(account) {
    const d = modal('忘記密碼', `
      <form class="account-form">
        <label>帳號（Email）<input name="account" type="email" class="form-control" required maxlength="254" autocomplete="username" value="${esc(account)}"></label>
        <div>
          <p class="subtle mb-0">若帳號符合重設資格，系統將寄送密碼重設連結。</p>
          <p class="mb-0 account-request-status" role="status" data-request-status></p>
        </div>
        <p class="account-error" role="alert" hidden></p>
        <div class="account-demo-note" data-demo-email hidden>
          <strong>密碼重設郵件（模擬）</strong>
          <p class="my-2" data-recipient></p>
          <p class="mb-2">請於 5 分鐘內開啟連結，重設您的密碼。</p>
          <a class="btn btn-outline-primary btn-sm" data-reset-link>重設密碼</a>
        </div>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>關閉</button>
          <button class="btn btn-primary" type="submit">寄送重設連結</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    const error = form.querySelector('[role=alert]');
    const status = form.querySelector('[data-request-status]');
    const email = form.querySelector('[data-demo-email]');
    const submit = form.querySelector('button[type=submit]');
    const anchor = form.querySelector('[data-reset-link]');
    form.addEventListener('submit', e => {
      e.preventDefault();
      error.hidden = true;
      status.textContent = '';
      email.hidden = true;
      anchor.removeAttribute('href');
      try {
        const result = global.DemoCredentials.requestReset(form.elements.account.value.trim().toLowerCase());
        status.textContent = '請至電子郵件信箱查收密碼重設通知。';
        submit.textContent = '重新寄送重設連結';
        if (!result) return;
        const [local, domain] = result.email.split('@');
        email.querySelector('[data-recipient]').textContent = '已模擬寄送至 ' + local[0] + '***@' + domain;
        anchor.href = '#reset=' + result.token;
        email.hidden = false;
        form.elements.account.readOnly = true;
        anchor.focus();
      } catch {
        error.textContent = '此瀏覽器暫時無法產生重設連結，請稍後再試。';
        error.hidden = false;
      }
    });
    return d;
  }
  function codeField(descriptionIds, { autofocus = false } = {}) {
    return `<label>動態驗證碼
          <span class="account-code">
            <input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required
              aria-describedby="${esc(descriptionIds)}" ${autofocus ? 'autofocus' : ''}>
            <span class="account-code-digits" aria-hidden="true">${'<span>–</span>'.repeat(6)}</span>
          </span>
        </label>`;
  }
  function bindCodeField(form) {
    const code = form.elements.code;
    const digits = form.querySelectorAll('.account-code-digits > span');
    const error = form.querySelector('[role=alert]');
    function updateDigits() {
      const value = code.value.replace(/[０-９]/g, digit => String(digit.charCodeAt(0) - 0xFF10))
        .replace(/[^0-9]/g, '').slice(0, digits.length);
      if (code.value !== value) code.value = value;
      digits.forEach((digit, index) => { digit.textContent = value[index] ?? '–'; });
      code.removeAttribute('aria-invalid');
      error.hidden = true;
    }
    code.addEventListener('input', updateDigits);
    return {
      read() {
        updateDigits();
        return code.value.length === digits.length ? code.value : '';
      },
      showError(message) {
        error.textContent = message;
        error.hidden = false;
        code.setAttribute('aria-invalid', 'true');
        code.focus();
        code.select();
      },
    };
  }
  function showDemoCode(dialog, note, key) {
    const totp = global.DemoTotp;
    const display = note.querySelector('[data-demo-code]');
    const countdown = note.querySelector('[data-demo-countdown]');
    let displayedStep;
    let timer;
    let stopped = false;
    function stop() {
      stopped = true;
      global.clearTimeout(timer);
    }
    async function update() {
      if (stopped || !dialog.open) return;
      const step = Math.floor(Date.now() / totp.stepMs);
      try {
        const code = displayedStep === step ? null : await totp.generateCode(await key, step);
        if (stopped || !dialog.open) return;
        const remaining = (step + 1) * totp.stepMs - Date.now();
        if (remaining > 0 && remaining <= totp.stepMs) {
          if (code !== null) {
            display.textContent = code;
            displayedStep = step;
          }
          const seconds = String(Math.ceil(remaining / 1000)).padStart(2, '0');
          countdown.textContent = `距更新 ${seconds} 秒`;
          countdown.hidden = false;
          timer = global.setTimeout(update, remaining % 1000 || 1000);
        } else {
          timer = global.setTimeout(update, 0);
        }
      } catch {
        if (!stopped && dialog.open) {
          display.textContent = '暫時無法顯示';
          countdown.hidden = true;
        }
      }
    }
    dialog.addEventListener('close', stop, { once: true });
    update();
    return stop;
  }
  function verifyReset(token, account, onVerified, onPreview) {
    const credentials = global.DemoCredentials;
    const message = credentials.resetAuthenticatorMessage(account);
    if (message) {
      const d = modal('身分驗證', `
        <p class="account-demo-note mb-0" role="status">${esc(message)}</p>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>返回登入</button>
          <button class="btn btn-primary" type="button" data-reset-preview>預覽重設流程</button>
        </div>`);
      d.querySelector('[data-reset-preview]').onclick = () => {
        d.close();
        onPreview();
      };
      return d;
    }
    return resetCodeDialog(code => credentials.verifyResetCode(token, code), onVerified);
  }
  function previewResetVerification(onVerified) {
    const totp = global.DemoTotp;
    const { binding } = totp.createEnrollment();
    const key = totp.importKey(binding);
    return resetCodeDialog(async code => {
      const matches = await totp.matchesCode(await key, code);
      return matches ? {} : { error: '驗證碼錯誤或已過期，請輸入畫面目前顯示的示範碼。' };
    }, onVerified, key);
  }
  function resetCodeDialog(verify, onVerified, previewKey) {
    const instructions = previewKey
      ? '請輸入畫面上的 6 位數示範碼。這是操作預覽，使用獨立的示範驗證碼。'
      : '請開啟已綁定的 Authenticator App，輸入目前顯示的 6 位數驗證碼。';
    const description = 'reset-code-instructions reset-code-error' + (previewKey ? ' reset-preview-code' : '');
    const d = modal(previewKey ? '預覽｜身分驗證' : '身分驗證', `
      <form class="account-form" novalidate>
        <p class="mb-0" id="reset-code-instructions">${instructions}</p>
        ${codeField(description, { autofocus: true })}
        <p class="account-error" id="reset-code-error" role="alert" hidden></p>
        ${previewKey ? `<p class="account-demo-note mb-0" id="reset-preview-code">
          示範驗證碼 <strong class="font-monospace" data-demo-code>產生中</strong>
          <span class="account-code-countdown" role="timer" data-demo-countdown hidden></span>
        </p>` : ''}
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>取消</button>
          <button class="btn btn-primary" type="submit">驗證</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    const field = bindCodeField(form);
    const submit = form.querySelector('button[type=submit]');
    if (previewKey) showDemoCode(d, form.querySelector('#reset-preview-code'), previewKey);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (submit.disabled) return;
      const code = field.read();
      if (!code) {
        field.showError('請輸入完整的 6 位數驗證碼。');
        return;
      }
      let result;
      submit.disabled = true;
      try {
        result = await verify(code);
      } catch {
        result = { error: '此瀏覽器暫時無法完成示範驗證，請稍後再試。' };
      } finally {
        submit.disabled = false;
      }
      if (!d.open) return;
      if (result.error) {
        field.showError(result.error);
        return;
      }
      d.close();
      onVerified(result);
    });
    return d;
  }
  function password(mode, account, onComplete, { manageCredential = false, currentPassword = '', resetAuthorization } = {}) {
    const first = mode === 'first';
    const forgot = mode === 'forgot';
    const preview = mode === 'preview';
    const resetting = mode === 'reset' || preview;
    let simulatedTokenUntil = 0;
    const displayAccount = manageCredential ? global.DemoCredentials.emailForId(account) : account;
    const title = { first: '首次登入：變更預設密碼', forgot: '忘記密碼／重設密碼', reset: '重設密碼', preview: '預覽｜重設密碼', change: '變更密碼' }[mode];
    const d = modal(title, `
      ${first ? '<p>請先變更預設密碼，完成後即可進入系統。</p>' : ''}
      ${preview ? '<p>請使用任意符合規則的測試密碼完成預覽。</p>' : ''}
      <form class="account-form">
        <label>帳號（Email）<input name="account" type="email" class="form-control" required maxlength="254" autocomplete="username" value="${esc(displayAccount)}" ${account ? 'readonly' : ''}></label>
        ${forgot ? `<section data-verification>
          <p>重新確認本人身分並完成雙因子驗證。</p>
          <button class="btn btn-outline-primary" type="button" data-simulate>模擬完成本人雙因子驗證</button>
        </section>` : ''}
        <fieldset data-password ${forgot ? 'hidden disabled' : ''}>
          ${forgot ? '<p class="subtle mb-0">已模擬取得一次性重設符記，有效時間為 5 分鐘。</p>' : ''}
          ${mode === 'change' ? '<label>目前密碼<input class="form-control" name="current" type="password" autocomplete="current-password" required></label>' : ''}
          <label>新密碼<input class="form-control" name="password" type="password" autocomplete="new-password" ${resetting ? 'placeholder="請輸入新密碼"' : ''} required></label>
          <p class="subtle mb-0">至少 ${policy.length} 碼，英文大寫、小寫、數字、特殊符號至少 ${policy.classes} 類；不得與帳號相同。${manageCredential ? '請勿沿用前 ' + policy.history + ' 次密碼。' : ''}</p>
          <label>確認新密碼<input class="form-control" name="confirm" type="password" autocomplete="new-password" ${resetting ? 'placeholder="請再次輸入新密碼"' : ''} required></label>
          <label class="account-password-visibility"><input type="checkbox" class="form-check-input" data-show-password>顯示密碼</label>
        </fieldset>
        <p class="account-error" role="alert" hidden></p>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>取消</button>
          <button class="btn btn-primary" type="submit" ${forgot ? 'disabled' : ''}>${resetting ? '重設密碼' : '確認變更'}</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    const error = d.querySelector('[role=alert]');
    const verification = form.querySelector('[data-verification]');
    const passwordFields = form.querySelector('[data-password]');
    const showPassword = form.querySelector('[data-show-password]');
    const passwordInputs = passwordFields.querySelectorAll('input[type=password]');
    const submit = form.querySelector('button[type=submit]');
    const fail = message => { error.textContent = message; error.hidden = false; };
    showPassword.onchange = () => {
      passwordInputs.forEach(input => { input.type = showPassword.checked ? 'text' : 'password'; });
    };
    d.addEventListener('close', () => {
      passwordInputs.forEach(input => { input.value = ''; });
      currentPassword = '';
    });
    verification?.querySelector('[data-simulate]')?.addEventListener('click', () => {
      if (!form.elements.account.reportValidity()) return;
      simulatedTokenUntil = Date.now() + 300_000;
      verification.hidden = true;
      passwordFields.hidden = passwordFields.disabled = false;
      form.elements.account.readOnly = true;
      submit.disabled = false;
      form.elements.password.focus();
    });
    if (resetting) form.elements.password.focus();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (submit.disabled) return;
      error.hidden = true;
      const enteredAccount = form.elements.account.value.trim();
      const id = manageCredential ? account : enteredAccount.toLowerCase();
      if (forgot && Date.now() >= simulatedTokenUntil) {
        fail('重設符記已到期，請關閉視窗後重試。');
        return;
      }
      const value = form.elements.password.value;
      if (!validPassword(value, enteredAccount)) { fail('新密碼不符合長度或複雜度規則，或與帳號相同。'); return; }
      if (value !== form.elements.confirm.value) { fail('兩次輸入的新密碼不一致。'); return; }
      const current = form.elements.current?.value || currentPassword;
      if (value === current) { fail('新密碼不可與目前密碼相同。'); return; }
      submit.disabled = true;
      try {
        if (manageCredential) {
          const message = await global.DemoCredentials.replacePassword(mode, id, current, value, policy.history, () => d.open, resetAuthorization);
          if (message) { fail(message); return; }
        }
        d.close();
        onComplete?.(id);
      } catch {
        fail('此瀏覽器暫時無法儲存示範密碼，請稍後再試。');
      } finally {
        submit.disabled = false;
      }
    });
    return d;
  }
  global.AccountSecurity = {
    modal, esc, policy, password, resetRequest, verifyReset, previewResetVerification, codeField, bindCodeField, showDemoCode,
  };
})(window);
