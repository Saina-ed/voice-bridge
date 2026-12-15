import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytes } from 'expo-crypto';

/** The PIN is never stored, only a salted SHA-256 hash of it. */
export async function hashPin(pin: string, salt: string): Promise<string> {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

export function newSalt(): string {
  return Array.from(getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function checkPin(pin: string, salt: string | null, hash: string | null): Promise<boolean> {
  if (!salt || !hash) return false;
  return (await hashPin(pin, salt)) === hash;
}
