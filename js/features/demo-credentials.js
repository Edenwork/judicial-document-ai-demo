(function (global) {
  'use strict';

  const account = 'wang.xm';
  const initialPassword = 'Demo1234!';
  const credentialKey = 'judicial-demo.credential.v1';
  const accountsKey = 'judicial-demo.accounts.v1';
  const resetKey = 'judicial-demo.password-reset.v1';
  const sessionKey = 'judicial-demo-session';
  const resetLifetime = 5 * 60_000;

  const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  const credentialKeyFor = username => username === account ? credentialKey : credentialKey + '.' + username;
  const defaultEmail = username => username === account ? 'wang.xm@example.com' : '';
  async function digest(password, salt) {
    const encoder = new TextEncoder();
    const key = await global.crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const result = await global.crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600_000,
    }, key, 256);
    return hex(new Uint8Array(result));
  }

  function readCredential(username) {
    return global.localStorage.getItem(credentialKeyFor(username));
  }

  const credentialVersion = username => JSON.parse(readCredential(username))?.version ?? null;

  function currentAccount() {
    const username = global.localStorage.getItem(sessionKey)?.toLowerCase();
    return username && (username === account || readCredential(username)) ? username : null;
  }

  function resetDestination(username) {
    const state = JSON.parse(global.localStorage.getItem(accountsKey));
    if (!state) return defaultEmail(username);
    const profile = state.accounts?.find(item => item.id.toLowerCase() === username);
    return profile?.status === '啟用' ? (profile.email ?? defaultEmail(username)) : '';
  }

  function resetLinks() {
    return (JSON.parse(global.localStorage.getItem(resetKey)) || []).filter(link => link.expiresAt > Date.now());
  }

  function requestReset(username) {
    const email = resetDestination(username);
    if (!email) return null;
    const token = hex(global.crypto.getRandomValues(new Uint8Array(32)));
    const link = { username, email, token, version: credentialVersion(username), expiresAt: Date.now() + resetLifetime };
    global.localStorage.setItem(resetKey, JSON.stringify([...resetLinks().filter(item => item.username !== username), link]));
    return { email, token };
  }

  function resolveReset(token) {
    const link = resetLinks().find(item => item.token === token);
    return link && resetDestination(link.username) === link.email && credentialVersion(link.username) === link.version
      ? link.username : null;
  }

  async function authenticate(username, password) {
    const raw = readCredential(username);
    if (!raw) {
      if (username === account) return password === initialPassword ? { first: true } : null;
      return { first: false };
    }
    const record = JSON.parse(raw);
    return await digest(password, record.salt) === record.history[0] && raw === readCredential(username) ? { first: false } : null;
  }

  async function replacePassword(mode, username, current, password, historySize, canSave, resetToken) {
    const raw = readCredential(username);
    const record = raw ? JSON.parse(raw) : {
      salt: hex(global.crypto.getRandomValues(new Uint8Array(16))),
      history: [],
    };
    if (mode === 'first' && (raw || current !== initialPassword)) return '登入狀態已變更，請重新登入。';
    if (mode === 'change') {
      const matches = raw ? await digest(current, record.salt) === record.history[0] : current === initialPassword;
      if (currentAccount() !== username || !matches) return '目前密碼不正確，或登入已失效。';
    }
    const next = await digest(password, record.salt);
    if (password === initialPassword || record.history.slice(0, Math.max(1, historySize)).includes(next)) {
      return '請使用與預設密碼及近期密碼不同的新密碼。';
    }
    if (raw !== readCredential(username)) return '密碼已在另一個視窗變更，請重新開始。';
    if (!canSave()) return '流程已失效，請重新開始。';
    if (mode === 'reset' && resolveReset(resetToken) !== username) return '重設連結已失效，請重新寄送。';
    record.history = [next, ...record.history].slice(0, Math.max(1, historySize));
    record.version = hex(global.crypto.getRandomValues(new Uint8Array(16)));
    global.localStorage.setItem(credentialKeyFor(username), JSON.stringify(record));
    if (mode === 'reset' && global.localStorage.getItem(sessionKey)?.toLowerCase() === username) {
      global.localStorage.removeItem(sessionKey);
    }
    return '';
  }

  global.DemoCredentials = { account, accountsKey, defaultEmail, currentAccount, requestReset, resolveReset, authenticate, replacePassword };
})(window);
