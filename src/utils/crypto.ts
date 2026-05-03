// Optional encryption for record content using WebCrypto AES-GCM

let cachedKey: CryptoKey | null = null;
let currentSaltB64: string | null = null;

async function deriveKey(password: string, salt: ArrayBuffer): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function uint8ToBase64(arr: Uint8Array): string {
  return btoa(String.fromCharCode(...arr));
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function initEncryption(password: string): Promise<void> {
  const stored = localStorage.getItem('encryptionSalt');
  if (stored) {
    currentSaltB64 = stored;
  } else {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    currentSaltB64 = uint8ToBase64(salt);
    localStorage.setItem('encryptionSalt', currentSaltB64);
  }
  const saltBytes = base64ToUint8(currentSaltB64);
  cachedKey = await deriveKey(password, saltBytes.buffer as ArrayBuffer);
}

export async function encryptText(text: string): Promise<string> {
  if (!cachedKey) throw new Error('Encryption not initialized');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    cachedKey,
    enc.encode(text)
  );
  return uint8ToBase64(iv) + '.' + uint8ToBase64(new Uint8Array(encrypted));
}

export async function decryptText(encrypted: string): Promise<string> {
  if (!cachedKey) throw new Error('Encryption not initialized');
  const [ivB64, dataB64] = encrypted.split('.');
  const iv = base64ToUint8(ivB64);
  const data = base64ToUint8(dataB64);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    cachedKey,
    data.buffer as ArrayBuffer
  );
  return new TextDecoder().decode(decrypted);
}

export function isEncryptionEnabled(): boolean {
  return !!localStorage.getItem('encryptionSalt');
}

export function disableEncryption(): void {
  cachedKey = null;
  currentSaltB64 = null;
  localStorage.removeItem('encryptionSalt');
}
