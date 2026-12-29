(function (global) {
  'use strict';

  const { modal, esc, codeField, bindCodeField } = global.AccountSecurity;
  const credentials = global.DemoCredentials;
  const issuer = 'Judicial AI Demo';
  const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const stepMs = 30_000;
  const bindingKey = username => 'judicial-demo.authenticator.v1.' + username;

  function encodeKey(secret) {
    let encoded = '';
    let buffer = 0;
    let bits = 0;
    for (const byte of secret) {
      buffer = (buffer << 8) | byte;
      bits += 8;
      while (bits >= 5) {
        bits -= 5;
        encoded += base32[(buffer >>> bits) & 31];
      }
    }
    if (bits) encoded += base32[(buffer << (5 - bits)) & 31];
    return encoded;
  }

  // RFC 6238 with the default Authenticator app parameters.
  async function matchesCode(secret, code) {
    const step = Math.floor(Date.now() / stepMs);
    const crypto = global.crypto.subtle;
    const key = await crypto.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    for (const candidate of [step, step - 1, step + 1]) {
      const counter = new DataView(new ArrayBuffer(8));
      counter.setBigUint64(0, BigInt(candidate));
      const digest = new DataView(await crypto.sign('HMAC', key, counter));
      const offset = digest.getUint8(digest.byteLength - 1) & 15;
      const number = (digest.getUint32(offset) & 0x7fffffff) % 1_000_000;
      if (String(number).padStart(6, '0') === code) return true;
    }
    return false;
  }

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

  function openEnrollment(profile, username) {
    const secret = global.crypto.getRandomValues(new Uint8Array(20));
    const setupKey = encodeKey(secret);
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
        ${codeField('authenticator-code-instructions authenticator-code-error')}
        <p class="account-error" id="authenticator-code-error" role="alert" hidden></p>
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
        const matches = await matchesCode(secret, code);
        if (!d.open) return;
        if (!matches) {
          field.showError('驗證碼錯誤或已過期，請輸入 App 目前顯示的驗證碼。');
          return;
        }
        if (credentials.sessionProfile()?.id.toLowerCase() !== username) {
          field.showError('登入狀態已變更，請重新登入後再試。');
          return;
        }
        global.localStorage.setItem(bindingKey(username), 'bound');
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
      if (global.localStorage.getItem(bindingKey(username)) === 'bound') {
        return showStatus('此帳號已完成 Authenticator 綁定示範。');
      }
      if (global.crypto?.subtle) return openEnrollment(profile, username);
    } catch { /* The preview may restrict browser storage. */ }
    return showStatus('此瀏覽器暫時無法開啟示範綁定，請稍後再試。');
  }

  global.DemoAuthenticator = { openSettings };
})(window);
