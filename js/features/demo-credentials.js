(function (global) {
  'use strict';

  const account = 'wang.xm';
  const initialPassword = 'Demo1234!';
  const credentialKey = 'judicial-demo.credential.v1';
  const accountsKey = 'judicial-demo.accounts.v1';
  const resetKey = 'judicial-demo.password-reset.v1';
  const sessionKey = 'judicial-demo-session';
  const resetLifetime = 5 * 60_000;
  const totp = global.DemoTotp;
  const invalidReset = '重設連結已失效，請從「忘記密碼」重新寄送。';
  const missingAuthenticator = '此帳號尚未完成可用的 Authenticator 綁定，請聯繫系統管理員協助重設密碼。';
  const verifiedResets = new WeakMap();
  const initialAccounts = [
    { id: 'huang.jg', name: '黃建國', unit: '國兩司', orgId: 'directorate', role: '司長', lastLogin: '2026/08/20', status: '啟用' },
    { id: 'chen.ks', name: '陳國勝', unit: '國際科', orgId: 'international', role: '科長', lastLogin: '2026/08/20', status: '啟用' },
    { id: 'wang.xm', name: '王小明', unit: '國際科／亞洲股', orgId: 'asia', role: '股長', lastLogin: '2026/08/20', status: '啟用' },
    { id: 'lin.se', name: '林淑恩', unit: '亞洲股／東南亞', orgId: 'southeast-asia', role: '承辦人', lastLogin: '2026/08/19', status: '啟用' },
    { id: 'hsu.mt', name: '徐美婷', unit: '國際科／美洲股', orgId: 'americas', role: '承辦人', lastLogin: '—', status: '鎖定' },
    { id: 'ho.zh', name: '何宗翰', unit: '兩岸科', orgId: 'cross-strait', role: '承辦人', lastLogin: '2026/08/15', status: '停用' },
  ];

  const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  const credentialKeyFor = username => username === account ? credentialKey : credentialKey + '.' + username;
  const normalizeEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';

  function withEmails(profiles) {
    const reserved = new Set(profiles.map(profile => normalizeEmail(profile.email)).filter(Boolean));
    return profiles.map(profile => {
      const email = normalizeEmail(profile.email);
      if (email) return { ...profile, email };
      const sample = profile.id.toLowerCase() + '@example.com';
      if (!initialAccounts.some(item => item.id === profile.id) || reserved.has(sample)) return { ...profile, email: '' };
      reserved.add(sample);
      return { ...profile, email: sample };
    });
  }

  function profiles() {
    const state = JSON.parse(global.localStorage.getItem(accountsKey));
    return withEmails(state?.accounts ?? initialAccounts);
  }

  function profileForEmail(email) {
    if (!email) return null;
    const matches = profiles().filter(profile => profile.email === email);
    return matches.length === 1 && matches[0].status === '啟用' ? matches[0] : null;
  }

  function emailForId(id) {
    return profiles().find(profile => profile.id.toLowerCase() === id.toLowerCase())?.email || '';
  }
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

  function demoLoginOptions() {
    const accounts = profiles();
    const preferred = accounts.find(profile => profile.id.toLowerCase() === account);
    const usesInitialPassword = profile => profile &&
      profileForEmail(profile.email)?.id === profile.id && !readCredential(profile.id.toLowerCase());
    const alternative = accounts.find(profile =>
      profile.id.toLowerCase() !== account &&
      initialAccounts.some(sample => sample.id === profile.id) &&
      usesInitialPassword(profile));
    return {
      email: preferred?.email || '',
      password: usesInitialPassword(preferred) ? initialPassword : '',
      alternative: alternative ? { email: alternative.email, password: initialPassword } : null,
    };
  }

  const credentialVersion = username => JSON.parse(readCredential(username))?.version ?? null;

  function sessionProfile() {
    const session = global.localStorage.getItem(sessionKey)?.trim().toLowerCase();
    if (!session) return null;
    return session.includes('@') ? profileForEmail(session) :
      profiles().find(profile => profile.id.toLowerCase() === session && profile.status === '啟用') || null;
  }

  function currentAccount() {
    const username = sessionProfile()?.id.toLowerCase();
    return username && (username === account || readCredential(username)) ? username : null;
  }

  function resetLinks() {
    return (JSON.parse(global.localStorage.getItem(resetKey)) || []).filter(link => link.expiresAt > Date.now());
  }

  function requestReset(address) {
    const profile = profileForEmail(normalizeEmail(address));
    if (!profile) return null;
    const { email } = profile;
    const username = profile.id.toLowerCase();
    const token = hex(global.crypto.getRandomValues(new Uint8Array(32)));
    const link = { username, email, token, version: credentialVersion(username), expiresAt: Date.now() + resetLifetime };
    global.localStorage.setItem(resetKey, JSON.stringify([...resetLinks().filter(item => item.username !== username), link]));
    return { email, token };
  }

  function resolveReset(token) {
    if (!token) return null;
    const link = resetLinks().find(item => item.token === token);
    if (!link) return null;
    const profile = profileForEmail(link.email);
    return profile?.id.toLowerCase() === link.username && credentialVersion(link.username) === link.version
      ? link.username : null;
  }

  function resetAuthenticatorMessage(username) {
    return totp.isUsableBinding(totp.readBinding(username)) ? '' : missingAuthenticator;
  }

  async function verifyResetCode(token, code) {
    const username = resolveReset(token);
    if (!username) return { error: invalidReset };
    const binding = totp.readBinding(username);
    if (!totp.isUsableBinding(binding)) return { error: missingAuthenticator };
    const matches = await totp.matchesCode(await totp.importKey(binding), code);
    if (resolveReset(token) !== username) return { error: invalidReset };
    if (totp.readBinding(username) !== binding) {
      return { error: resetAuthenticatorMessage(username) || 'Authenticator 綁定已變更，請使用目前綁定的 App 重新驗證。' };
    }
    if (!matches) return { error: '驗證碼錯誤或已過期，請輸入 App 目前顯示的驗證碼。' };
    const authorization = {};
    verifiedResets.set(authorization, { token, binding });
    return { username, authorization };
  }

  async function authenticate(email, password) {
    const profile = profileForEmail(normalizeEmail(email));
    if (!profile) return null;
    const username = profile.id.toLowerCase();
    const raw = readCredential(username);
    if (!raw) return password === initialPassword ? { username, first: true } : null;
    const record = JSON.parse(raw);
    return await digest(password, record.salt) === record.history[0] && raw === readCredential(username) ? { username, first: false } : null;
  }

  async function replacePassword(mode, username, current, password, historySize, canSave, resetAuthorization) {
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
    if (mode === 'reset') {
      const verified = verifiedResets.get(resetAuthorization);
      if (resolveReset(verified?.token) !== username) return invalidReset;
      if (totp.readBinding(username) !== verified.binding) {
        return resetAuthenticatorMessage(username) || 'Authenticator 綁定已變更，請重新開始驗證。';
      }
    }
    record.history = [next, ...record.history].slice(0, Math.max(1, historySize));
    record.version = hex(global.crypto.getRandomValues(new Uint8Array(16)));
    global.localStorage.setItem(credentialKeyFor(username), JSON.stringify(record));
    if (mode === 'reset' && global.localStorage.getItem(sessionKey)?.toLowerCase() === username) {
      global.localStorage.removeItem(sessionKey);
    }
    return '';
  }

  global.DemoCredentials = {
    accountsKey, initialAccounts: withEmails(initialAccounts), withEmails, emailForId, demoLoginOptions,
    currentAccount, sessionProfile, requestReset, resolveReset, resetAuthenticatorMessage, verifyResetCode, authenticate, replacePassword,
  };
})(window);
