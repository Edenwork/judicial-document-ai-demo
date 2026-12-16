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
  function password(mode, account, onComplete, { manageCredential = false, currentPassword = '' } = {}) {
    const first = mode === 'first';
    const forgot = mode === 'forgot';
    const managedRecovery = forgot && manageCredential;
    const resetLifetime = 5 * 60_000;
    let resetToken = '';
    let tokenUntil = 0;
    const d = modal(first ? '首次登入：變更預設密碼' : forgot ? '忘記密碼／重設密碼' : '變更密碼', `
      ${first ? '<p>請先變更預設密碼，完成後即可進入系統。</p>' : ''}
      <form class="account-form">
        <label>帳號<input name="account" class="form-control" required maxlength="80" autocomplete="username" value="${esc(account)}" ${account && (!forgot || !manageCredential) ? 'readonly' : ''}></label>
        ${managedRecovery ? `<fieldset data-verification>
          <p class="subtle mb-0">輸入帳號後，系統會將一次性驗證碼寄到帳號已登記的 Email。</p>
        </fieldset>` : forgot ? `<section data-verification>
          <p>重新確認本人身分並完成雙因子驗證。</p>
          <button class="btn btn-outline-primary" type="button" data-simulate>模擬完成本人雙因子驗證</button>
        </section>` : ''}
        <fieldset data-password ${forgot ? 'hidden disabled' : ''}>
          ${managedRecovery ? `<legend>輸入 Email 驗證碼與新密碼</legend>
            <p class="subtle mb-0">已模擬寄送至 w***@example.com。驗證碼 5 分鐘內有效，重設成功後即失效。</p>
            <details class="account-demo-note"><summary>查看模擬 Email</summary><div>本次驗證碼 <code data-reset-token></code></div></details>
            <label>Email 驗證碼<input name="token" class="form-control" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code"></label>` :
            forgot ? '<p class="subtle mb-0">已模擬取得一次性重設符記，有效時間為 5 分鐘。</p>' : ''}
          ${mode === 'change' ? '<label>目前密碼<input class="form-control" name="current" type="password" autocomplete="current-password" required></label>' : ''}
          <label>新密碼<input class="form-control" name="password" type="password" autocomplete="new-password" required></label>
          <p class="subtle mb-0">至少 ${policy.length} 碼，英文大寫、小寫、數字、特殊符號至少 ${policy.classes} 類；不得與帳號相同。${manageCredential ? '請勿沿用前 ' + policy.history + ' 次密碼。' : ''}</p>
          <label>確認新密碼<input class="form-control" name="confirm" type="password" autocomplete="new-password" required></label>
          <label class="account-password-visibility"><input type="checkbox" class="form-check-input" data-show-password>顯示密碼</label>
        </fieldset>
        <p class="account-error" role="alert" hidden></p>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>取消</button>
          ${managedRecovery ? '<button class="btn btn-outline-secondary" type="button" data-resend hidden>重新寄送驗證碼</button>' : ''}
          <button class="btn btn-primary" type="submit" ${forgot && !managedRecovery ? 'disabled' : ''}>${managedRecovery ? '寄送驗證碼' : '確認變更'}</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    const error = d.querySelector('[role=alert]');
    const verification = form.querySelector('[data-verification]');
    const passwordFields = form.querySelector('[data-password]');
    const showPassword = form.querySelector('[data-show-password]');
    const passwordInputs = passwordFields.querySelectorAll('input[type=password]');
    const resend = form.querySelector('[data-resend]');
    const submit = form.querySelector('button[type=submit]');
    const fail = message => { error.textContent = message; error.hidden = false; };
    const tokenIsCurrent = () => Boolean(resetToken) && Date.now() < tokenUntil;
    showPassword.onchange = () => {
      passwordInputs.forEach(input => { input.type = showPassword.checked ? 'text' : 'password'; });
    };
    d.addEventListener('close', () => {
      passwordInputs.forEach(input => { input.value = ''; });
      resetToken = '';
      currentPassword = '';
    });
    function issueToken() {
      const previous = resetToken;
      do {
        resetToken = String(global.crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
      } while (resetToken === previous);
      tokenUntil = Date.now() + resetLifetime;
      verification.hidden = verification.disabled = true;
      passwordFields.hidden = passwordFields.disabled = false;
      form.elements.account.readOnly = true;
      if (managedRecovery) {
        passwordFields.querySelector('[data-reset-token]').textContent = resetToken;
        form.elements.token.value = '';
        error.hidden = true;
        resend.hidden = false;
        submit.textContent = '重設密碼';
        form.elements.token.focus();
      } else {
        submit.disabled = false;
        form.elements.password.focus();
      }
    }
    if (resend) resend.onclick = issueToken;
    verification?.querySelector('[data-simulate]')?.addEventListener('click', issueToken);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (submit.disabled) return;
      error.hidden = true;
      const enteredAccount = form.elements.account.value.trim();
      const id = manageCredential ? enteredAccount.toLowerCase() : enteredAccount;
      if (managedRecovery && !verification.hidden) {
        if (id !== global.DemoCredentials.account) {
          fail('請輸入示範帳號 ' + global.DemoCredentials.account + '。');
          return;
        }
        issueToken();
        return;
      }
      if (forgot && !tokenIsCurrent()) {
        fail(managedRecovery ? '驗證碼已到期，請重新寄送。' : '重設符記已到期，請關閉視窗後重試。');
        return;
      }
      if (managedRecovery && form.elements.token.value.trim() !== resetToken) { fail('Email 驗證碼不正確。'); return; }
      const value = form.elements.password.value;
      if (!validPassword(value, id)) { fail('新密碼不符合長度或複雜度規則，或與帳號相同。'); return; }
      if (value !== form.elements.confirm.value) { fail('兩次輸入的新密碼不一致。'); return; }
      const current = form.elements.current?.value || currentPassword;
      if (value === current) { fail('新密碼不可與目前密碼相同。'); return; }
      submit.disabled = true;
      if (resend) resend.disabled = true;
      try {
        if (manageCredential) {
          const message = await global.DemoCredentials.replacePassword(mode, current, value, policy.history,
            () => d.open && (!forgot || tokenIsCurrent()));
          if (message) { fail(message); return; }
        }
        resetToken = '';
        d.close();
        onComplete?.(id);
      } catch {
        fail('此瀏覽器暫時無法儲存示範密碼，請稍後再試。');
      } finally {
        submit.disabled = false;
        if (resend) resend.disabled = false;
      }
    });
    return d;
  }
  global.AccountSecurity = { modal, esc, policy, password };
})(window);
