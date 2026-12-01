import * as Crypto from 'expo-crypto';
import jsrsasign from 'jsrsasign';

import { getSecureItem, setSecureItem } from '@/auth/token-store';

const KEY_STORAGE = 'qevent.offline.tokenKey';
const PREFIX = 'v1';
let cachedKey: string | null = null;

type CryptoJs = {
  AES: {
    encrypt: (
      data: unknown,
      key: unknown,
      options: { iv: unknown; mode: unknown; padding: unknown }
    ) => { ciphertext: { toString(encoder: unknown): string } };
    decrypt: (
      data: unknown,
      key: unknown,
      options: { iv: unknown; mode: unknown; padding: unknown }
    ) => { toString(encoder: unknown): string };
  };
  enc: {
    Utf8: { parse(value: string): unknown };
    Hex: { parse(value: string): unknown };
    Base64: { parse(value: string): unknown };
  };
  lib: {
    CipherParams: { create(value: { ciphertext: unknown }): unknown };
  };
  mode: { CBC: unknown };
  pad: { Pkcs7: unknown };
};

const CryptoJS = (jsrsasign as unknown as { CryptoJS: CryptoJs }).CryptoJS;

function toHex(bytes: Uint8Array): string {
  let hex = '';
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
  return hex;
}

async function getKey(): Promise<string> {
  if (cachedKey) return cachedKey;
  const stored = await getSecureItem(KEY_STORAGE);
  if (stored) {
    cachedKey = stored;
    return stored;
  }
  const created = toHex(await Crypto.getRandomBytesAsync(32));
  await setSecureItem(KEY_STORAGE, created);
  cachedKey = created;
  return created;
}

/**
 * QR tokens may sit in the offline queue for hours, so they are never written
 * as plaintext. The AES key lives in SecureStore; the value is `v1:iv:cipher`.
 */
export async function encryptQrToken(token: string): Promise<string> {
  const key = CryptoJS.enc.Hex.parse(await getKey());
  const ivHex = toHex(await Crypto.getRandomBytesAsync(16));
  const encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(token), key, {
    iv: CryptoJS.enc.Hex.parse(ivHex),
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return `${PREFIX}:${ivHex}:${encrypted.ciphertext.toString(CryptoJS.enc.Base64)}`;
}

export async function decryptQrToken(stored: string): Promise<string | null> {
  // Rows written before encryption shipped are still readable once.
  if (!stored.startsWith(`${PREFIX}:`)) return stored;
  const [, ivHex, ciphertextB64] = stored.split(':');
  if (!ivHex || !ciphertextB64) return null;
  try {
    const key = CryptoJS.enc.Hex.parse(await getKey());
    const ciphertext = CryptoJS.lib.CipherParams.create({
      ciphertext: CryptoJS.enc.Base64.parse(ciphertextB64),
    });
    const bytes = CryptoJS.AES.decrypt(ciphertext, key, {
      iv: CryptoJS.enc.Hex.parse(ivHex),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    const token = bytes.toString(CryptoJS.enc.Utf8);
    return token || null;
  } catch {
    return null;
  }
}
