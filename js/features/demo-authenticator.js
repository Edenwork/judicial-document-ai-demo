(function (global) {
  'use strict';

  const { modal, esc, codeField, bindCodeField } = global.AccountSecurity;
  const credentials = global.DemoCredentials;
  const totp = global.DemoTotp;
  const issuer = 'Judicial AI Demo';

  function showStatus(message, dialog) {
    const content = `<p class="mb-0" role="status" tabindex="-1">${esc(message)}</p>
      <div class="account-dialog-actions">
        <button class="btn btn-primary" type="button" data-cancel>完成</button>
      </div>`;
    if (!dialog) {
      const statusDialog = modal('Authenticator 設定', content);
      statusDialog.querySelector('[role=status]').focus();
      return statusDialog;
    }
    const form = dialog.querySelector('form');
    form.innerHTML = content;
    form.querySelector('[role=status]').focus();
  }

  function showBoundSettings(username, binding) {
    const message = totp.isUsableBinding(binding)
      ? '此帳號已完成 Authenticator 示範綁定。'
      : '舊版 Demo 綁定未儲存金鑰。請解除示範綁定，再重新掃描 QR Code。';
    const d = modal('Authenticator 設定', `
      <form class="account-form">
        <p class="mb-0">${esc(message)}</p>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>關閉</button>
          <button class="btn btn-outline-danger" type="button" data-unbind>解除示範綁定</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    form.querySelector('[data-unbind]').onclick = () => {
      form.innerHTML = `
        <p class="mb-0" tabindex="-1">確定解除此帳號的示範綁定？下次可重新掃描 QR Code 綁定。</p>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>取消</button>
          <button class="btn btn-danger" type="submit">確認解除</button>
        </div>`;
      form.querySelector('p').focus();
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      try {
        const active = credentials.sessionProfile()?.id.toLowerCase() === username;
        if (active && totp.removeBinding(username, binding)) {
          showStatus('已解除示範綁定。你可在 Authenticator App 刪除舊的 Judicial AI Demo 項目。', d);
          return;
        }
        showStatus('登入或綁定狀態已變更，請重新開啟 Authenticator 設定。', d);
      } catch {
        showStatus('暫時無法解除示範綁定，請稍後再試。', d);
      }
    });
    return d;
  }

  function openEnrollment(profile, username) {
    const { binding, setupKey } = totp.createEnrollment();
    const label = encodeURIComponent(issuer) + ':' + encodeURIComponent(profile.email || username);
    const qr = global.qrcode(0, 'M');
    qr.addData(`otpauth://totp/${label}?secret=${setupKey}&issuer=${encodeURIComponent(issuer)}`);
    qr.make();
    const qrImage = qr.createDataURL(4, 16);
    const d = modal('Authenticator 設定', `
      <form class="account-form" novalidate>
        <p class="mb-0">開啟 Authenticator App，新增帳號並掃描下方 QR Code。</p>
        <img class="account-authenticator-qr" alt="Authenticator 綁定 QR Code">
        <details class="account-demo-note">
          <summary>無法掃描 QR Code？</summary>
          <p class="mt-2 mb-1">在 App 選擇依時間產生驗證碼，並輸入設定金鑰。</p>
          <code class="account-authenticator-key">${setupKey}</code>
        </details>
        <p class="mb-0" id="authenticator-code-instructions">輸入 App 目前顯示的 6 位數驗證碼。</p>
        ${codeField('authenticator-code-instructions authenticator-demo-code authenticator-code-error')}
        <p class="account-error" id="authenticator-code-error" role="alert" hidden></p>
        <p class="account-demo-note mb-0" id="authenticator-demo-code">
          示範驗證碼 <strong class="font-monospace" data-demo-code>產生中</strong><br>
          沒有手機時，可直接輸入此驗證碼。每 30 秒更新。
        </p>
        <p class="subtle mb-0">本機示範。App 內會新增名為 Judicial AI Demo 的項目。</p>
        <div class="account-dialog-actions">
          <button class="btn btn-outline-secondary" type="button" data-cancel>取消</button>
          <button class="btn btn-primary" type="submit">驗證並綁定</button>
        </div>
      </form>`);
    const form = d.querySelector('form');
    form.querySelector('img').src = qrImage;
    const field = bindCodeField(form);
    const submit = form.querySelector('button[type=submit]');
    const codeDisplay = form.querySelector('[data-demo-code]');
    const key = totp.importKey(binding);
    let updateTimer;
    async function updateDemoCode() {
      const step = Math.floor(Date.now() / totp.stepMs);
      try {
        const code = await totp.generateCode(await key, step);
        if (!d.open || !form.contains(codeDisplay)) return;
        codeDisplay.textContent = code;
        const untilNextStep = (step + 1) * totp.stepMs - Date.now();
        updateTimer = global.setTimeout(updateDemoCode, Math.max(0, untilNextStep));
      } catch {
        codeDisplay.textContent = '暫時無法顯示';
      }
    }
    d.addEventListener('close', () => global.clearTimeout(updateTimer), { once: true });
    updateDemoCode();

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const code = field.read();
      if (!code) {
        field.showError('請輸入完整的 6 位數驗證碼。');
        return;
      }
      submit.disabled = true;
      try {
        const matches = await totp.matchesCode(await key, code);
        if (!d.open) return;
        if (!matches) {
          field.showError('驗證碼錯誤或已過期，請輸入 App 或畫面目前顯示的驗證碼。');
          return;
        }
        if (credentials.sessionProfile()?.id.toLowerCase() !== username) {
          field.showError('登入狀態已變更，請重新登入後再試。');
          return;
        }
        if (!totp.saveBinding(username, binding)) {
          field.showError('此帳號已有綁定紀錄，請重新開啟 Authenticator 設定。');
          return;
        }
        global.clearTimeout(updateTimer);
        showStatus('Authenticator 綁定成功。', d);
      } catch {
        if (d.open) field.showError('此瀏覽器暫時無法完成示範綁定，請稍後再試。');
      } finally {
        submit.disabled = false;
      }
    });
  }

  function openSettings() {
    try {
      const profile = credentials.sessionProfile();
      if (!profile) return showStatus('請登入後再設定 Authenticator。');
      const username = profile.id.toLowerCase();
      const binding = totp.readBinding(username);
      if (binding !== null) return showBoundSettings(username, binding);
      if (global.crypto?.subtle) return openEnrollment(profile, username);
    } catch { /* The preview may restrict browser storage. */ }
    return showStatus('此瀏覽器暫時無法開啟示範綁定，請稍後再試。');
  }

  global.DemoAuthenticator = { openSettings };
})(window);
