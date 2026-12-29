(function (global) {
  'use strict';

  const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const stepMs = 30_000;
  const storageKey = username => 'judicial-demo.authenticator.v1.' + username;
  const readBinding = username => global.localStorage.getItem(storageKey(username));
  const isUsableBinding = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);

  function createEnrollment() {
    const bytes = global.crypto.getRandomValues(new Uint8Array(20));
    const binding = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    let setupKey = '';
    let buffer = 0;
    let bits = 0;
    for (const byte of bytes) {
      buffer = (buffer << 8) | byte;
      bits += 8;
      while (bits >= 5) {
        bits -= 5;
        setupKey += base32[(buffer >>> bits) & 31];
      }
    }
    return { binding, setupKey };
  }

  function importKey(binding) {
    const bytes = Uint8Array.from(binding.match(/../g), byte => parseInt(byte, 16));
    return global.crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  }

  // RFC 6238 with the default Authenticator app parameters.
  async function generateCode(key, step) {
    const counter = new DataView(new ArrayBuffer(8));
    counter.setBigUint64(0, BigInt(step));
    const digest = new DataView(await global.crypto.subtle.sign('HMAC', key, counter));
    const offset = digest.getUint8(digest.byteLength - 1) & 15;
    const value = (digest.getUint32(offset) & 0x7fffffff) % 1_000_000;
    return String(value).padStart(6, '0');
  }

  async function matchesCode(key, code) {
    const step = Math.floor(Date.now() / stepMs);
    for (const candidate of [step, step - 1, step + 1]) {
      if (await generateCode(key, candidate) === code) return true;
    }
    return false;
  }

  function saveBinding(username, binding) {
    if (readBinding(username) !== null) return false;
    global.localStorage.setItem(storageKey(username), binding);
    return true;
  }

  function removeBinding(username, expectedBinding) {
    if (readBinding(username) !== expectedBinding) return false;
    global.localStorage.removeItem(storageKey(username));
    return true;
  }

  global.DemoTotp = {
    stepMs, createEnrollment, importKey, generateCode, matchesCode,
    readBinding, isUsableBinding, saveBinding, removeBinding,
  };
})(window);
