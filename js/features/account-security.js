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
        <p class="subtle mb-0">重設連結將寄到此帳號的 Email。</p>
        <p class="account-error" role="alert" hidden></p>
        <div class="account-demo-note" data-demo-email hidden>
          <strong>模擬 Email</strong>
          <p class="my-2" data-recipient></p>
          <p class="mb-2">請在 5 分鐘內開啟連結設定新密碼。重設成功後，連結即失效。</p>
          <a class="btn btn-outline-primary btn-sm" data-reset-link>開啟重設密碼連結</a>
        </div>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>關閉</button>
          <button class="btn btn-primary" type="submit">寄送重設連結</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    const error = form.querySelector('[role=alert]');
    const email = form.querySelector('[data-demo-email]');
    const submit = form.querySelector('button[type=submit]');
    const anchor = form.querySelector('[data-reset-link]');
    form.addEventListener('submit', e => {
      e.preventDefault();
      error.hidden = true;
      try {
        const result = global.DemoCredentials.requestReset(form.elements.account.value.trim().toLowerCase());
        if (!result) {
          error.textContent = '無法寄送。請確認帳號已啟用，且已登記 Email。';
          error.hidden = false;
          return;
        }
        const [local, domain] = result.email.split('@');
        email.querySelector('[data-recipient]').textContent = '已模擬寄送至 ' + local[0] + '***@' + domain;
        anchor.href = '#reset=' + result.token;
        email.hidden = false;
        form.elements.account.readOnly = true;
        submit.textContent = '重新寄送重設連結';
        anchor.focus();
      } catch {
        error.textContent = '此瀏覽器暫時無法產生重設連結，請稍後再試。';
        error.hidden = false;
      }
    });
    return d;
  }
  function password(mode, account, onComplete, { manageCredential = false, currentPassword = '', resetToken } = {}) {
    const first = mode === 'first';
    const forgot = mode === 'forgot';
    const resetting = mode === 'reset';
    let simulatedTokenUntil = 0;
    const displayAccount = manageCredential ? global.DemoCredentials.emailForId(account) : account;
    const title = { first: '首次登入：變更預設密碼', forgot: '忘記密碼／重設密碼', reset: '重設密碼', change: '變更密碼' }[mode];
    const d = modal(title, `
      ${first ? '<p>請先變更預設密碼，完成後即可進入系統。</p>' : ''}
      <form class="account-form">
        <label>帳號（Email）<input name="account" type="email" class="form-control" required maxlength="254" autocomplete="username" value="${esc(displayAccount)}" ${account ? 'readonly' : ''}></label>
        ${forgot ? `<section data-verification>
          <p>重新確認本人身分並完成雙因子驗證。</p>
          <button class="btn btn-outline-primary" type="button" data-simulate>模擬完成本人雙因子驗證</button>
        </section>` : ''}
        <fieldset data-password ${forgot ? 'hidden disabled' : ''}>
          ${forgot ? '<p class="subtle mb-0">已模擬取得一次性重設符記，有效時間為 5 分鐘。</p>' : ''}
          ${mode === 'change' ? '<label>目前密碼<input class="form-control" name="current" type="password" autocomplete="current-password" required></label>' : ''}
          <label>新密碼<input class="form-control" name="password" type="password" autocomplete="new-password" required></label>
          <p class="subtle mb-0">至少 ${policy.length} 碼，英文大寫、小寫、數字、特殊符號至少 ${policy.classes} 類；不得與帳號相同。${manageCredential ? '請勿沿用前 ' + policy.history + ' 次密碼。' : ''}</p>
          <label>確認新密碼<input class="form-control" name="confirm" type="password" autocomplete="new-password" required></label>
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
          const message = await global.DemoCredentials.replacePassword(mode, id, current, value, policy.history, () => d.open, resetToken);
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
  global.AccountSecurity = { modal, esc, policy, password, resetRequest };
})(window);
