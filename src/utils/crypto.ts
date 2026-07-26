const SALT_KEY = 'timeCapsuleVaultSalt';
const VERIFIER_KEY = 'timeCapsuleVaultVerifier';
const LEGACY_SALT_KEY = 'encryptionSalt';
const VERIFIER_TEXT = 'timecapsule-vault-v1';
const PBKDF2_ITERATIONS = 310000;

let cachedKey: CryptoKey | null = null;

function toBufferSource(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toBufferSource(salt), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getStoredSalt(): Uint8Array | null {
  const stored = localStorage.getItem(SALT_KEY) ?? localStorage.getItem(LEGACY_SALT_KEY);
  return stored ? base64ToBytes(stored) : null;
}

function setStoredSalt(salt: Uint8Array): void {
  localStorage.setItem(SALT_KEY, bytesToBase64(salt));
  localStorage.removeItem(LEGACY_SALT_KEY);
}

export async function createVault(password: string): Promise<void> {
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  cachedKey = await deriveKey(password, salt);
  setStoredSalt(salt);
  localStorage.setItem(VERIFIER_KEY, await encryptText(VERIFIER_TEXT));
}

export async function unlockVault(password: string): Promise<void> {
  const salt = getStoredSalt();
  const verifier = localStorage.getItem(VERIFIER_KEY);
  if (!salt || !verifier) {
    throw new Error('Vault is not configured.');
  }

  const key = await deriveKey(password, salt);
  cachedKey = key;

  try {
    const decrypted = await decryptText(verifier);
    if (decrypted !== VERIFIER_TEXT) throw new Error('Invalid verifier.');
  } catch {
    cachedKey = null;
    throw new Error('Invalid password.');
  }
}

export async function initEncryption(password: string): Promise<void> {
  if (isVaultConfigured()) {
    await unlockVault(password);
  } else {
    await createVault(password);
  }
}

export async function encryptBytes(bytes: Uint8Array): Promise<string> {
  if (!cachedKey) throw new Error('Vault is locked.');

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toBufferSource(iv) },
    cachedKey,
    toBufferSource(bytes)
  );

  return `${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(encrypted))}`;
}

export async function decryptBytes(encrypted: string): Promise<Uint8Array> {
  if (!cachedKey) throw new Error('Vault is locked.');

  const parts = encrypted.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error('Malformed encrypted payload.');
  }

  const iv = base64ToBytes(parts[0]);
  const data = base64ToBytes(parts[1]);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toBufferSource(iv) },
    cachedKey,
    toBufferSource(data)
  );
  return new Uint8Array(decrypted);
}

export async function encryptText(text: string): Promise<string> {
  return encryptBytes(new TextEncoder().encode(text));
}

export async function decryptText(encrypted: string): Promise<string> {
  return new TextDecoder().decode(await decryptBytes(encrypted));
}

export async function encryptJson(value: unknown): Promise<string> {
  return encryptText(JSON.stringify(value));
}

export async function decryptJson<T>(encrypted: string): Promise<T> {
  return JSON.parse(await decryptText(encrypted)) as T;
}

export async function encryptWithPassword(text: string, password: string): Promise<{ salt: string; payload: string }> {
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const previous = cachedKey;
  cachedKey = await deriveKey(password, salt);
  try {
    return {
      salt: bytesToBase64(salt),
      payload: await encryptText(text),
    };
  } finally {
    cachedKey = previous;
  }
}

export async function decryptWithPassword(payload: string, saltBase64: string, password: string): Promise<string> {
  const previous = cachedKey;
  cachedKey = await deriveKey(password, base64ToBytes(saltBase64));
  try {
    return await decryptText(payload);
  } finally {
    cachedKey = previous;
  }
}

export function isVaultConfigured(): boolean {
  return !!getStoredSalt() && !!localStorage.getItem(VERIFIER_KEY);
}

export function isVaultUnlocked(): boolean {
  return cachedKey !== null;
}

export function lockVault(): void {
  cachedKey = null;
}

export function isEncryptionEnabled(): boolean {
  return isVaultConfigured();
}

export function disableEncryption(): void {
  lockVault();
  localStorage.removeItem(SALT_KEY);
  localStorage.removeItem(VERIFIER_KEY);
  localStorage.removeItem(LEGACY_SALT_KEY);
}
