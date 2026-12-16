(function (global) {
  'use strict';

  const account = 'wang.xm';
  const initialPassword = 'Demo1234!';
  const credentialKey = 'judicial-demo.credential.v1';
  const sessionKey = 'judicial-demo-session';

  const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  async function digest(password, salt) {
    const encoder = new TextEncoder();
    const key = await global.crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const result = await global.crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600_000,
    }, key, 256);
    return hex(new Uint8Array(result));
  }

  function readCredential() {
    return global.localStorage.getItem(credentialKey);
  }

  function currentAccount() {
    return global.localStorage.getItem(sessionKey) === account ? account : null;
  }

  async function authenticate(username, password) {
    if (username !== account) return null;
    const raw = readCredential();
    if (!raw) return password === initialPassword ? { first: true } : null;
    const record = JSON.parse(raw);
    return await digest(password, record.salt) === record.history[0] && raw === readCredential() ? { first: false } : null;
  }

  async function replacePassword(mode, current, password, historySize, canSave) {
    const raw = readCredential();
    const record = raw ? JSON.parse(raw) : {
      salt: hex(global.crypto.getRandomValues(new Uint8Array(16))),
      history: [],
    };
    if (mode === 'first' && (raw || current !== initialPassword)) return '登入狀態已變更，請重新登入。';
    if (mode === 'change') {
      const matches = raw ? await digest(current, record.salt) === record.history[0] : current === initialPassword;
      if (!currentAccount() || !matches) return '目前密碼不正確，或登入已失效。';
    }
    const next = await digest(password, record.salt);
    if (password === initialPassword || record.history.slice(0, Math.max(1, historySize)).includes(next)) {
      return '請使用與預設密碼及近期密碼不同的新密碼。';
    }
    if (raw !== readCredential()) return '密碼已在另一個視窗變更，請重新開始。';
    if (!canSave()) return '流程已失效，請重新開始。';
    if (mode === 'forgot') global.localStorage.removeItem(sessionKey);
    record.history = [next, ...record.history].slice(0, Math.max(1, historySize));
    global.localStorage.setItem(credentialKey, JSON.stringify(record));
    return '';
  }

  global.DemoCredentials = { account, currentAccount, authenticate, replacePassword };
})(window);
