import * as Crypto from 'expo-crypto';

<<<<<<< HEAD
const QR_SIGNING_SECRET = 'CAMPUS-HUB-OVMS-2026-V1';

export async function generateSalt(byteLength = 12): Promise<string> {
=======
/**
 * Cryptographic & Session Security Utilities
 *
 * Security Control #3 & #9:
 * - Passwords are never stored in plaintext. Local mock mode hashes passwords with
 *   per-user random salts and iterated SHA-256 stretching; the reference backend
 *   uses Node's native `crypto.scryptSync`.
 * - QR visitor passes include an integrity signature so forged QR codes are rejected.
 */

const QR_SIGNING_SECRET = 'OVMS-INTEGRITY-KEY-2026-V1';

export async function generateSalt(byteLength = 16): Promise<string> {
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  const bytes = await Crypto.getRandomBytesAsync(byteLength);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt ?? (await generateSalt(12));
  let digest = `${salt}:${password}`;
<<<<<<< HEAD
  for (let i = 0; i < 48; i += 1) {
=======
  // Key-stretching rounds via expo-crypto SHA-256
  for (let i = 0; i < 64; i += 1) {
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, digest);
  }
  return `${salt}$${digest}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
<<<<<<< HEAD
  const [salt, expected] = storedHash.split('$');
  if (!salt || !expected) return false;
  const computed = await hashPassword(password, salt);
  const actual = computed.split('$')[1];
  if (!actual || actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
=======
  const parts = storedHash.split('$');
  if (parts.length !== 2) return false;
  const [salt, expectedDigest] = parts;
  const computed = await hashPassword(password, salt);
  const computedDigest = computed.split('$')[1];
  if (!computedDigest || computedDigest.length !== expectedDigest.length) return false;

  // Constant-time string comparison
  let diff = 0;
  for (let i = 0; i < expectedDigest.length; i += 1) {
    diff |= expectedDigest.charCodeAt(i) ^ computedDigest.charCodeAt(i);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  }
  return diff === 0;
}

export async function generateSessionToken(): Promise<string> {
<<<<<<< HEAD
  const rand = await generateSalt(16);
  const ts = Date.now().toString(36);
  return `chs_${ts}_${rand}`;
}

=======
  const random = await generateSalt(24);
  const ts = Date.now().toString(36);
  const sig = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${random}.${ts}.${QR_SIGNING_SECRET}`
  );
  return `ovms_${ts}_${random}_${sig.slice(0, 16)}`;
}

/**
 * Generates a tamper-evident QR code payload:
 * Format: OVMS1|<visitorId>|<badgeCode>|<signature8>
 */
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
export async function signQrPayload(visitorId: string, badgeCode: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${visitorId}|${badgeCode}|${QR_SIGNING_SECRET}`
  );
  return `OVMS1|${visitorId}|${badgeCode}|${digest.slice(0, 12).toUpperCase()}`;
}

export async function verifyQrPayload(
  payload: string
): Promise<{ valid: boolean; visitorId?: string; badgeCode?: string; reason?: string }> {
<<<<<<< HEAD
  const parts = payload.trim().split('|');
=======
  const trimmed = payload.trim();
  const parts = trimmed.split('|');
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  if (parts.length !== 4 || parts[0] !== 'OVMS1') {
    return { valid: false, reason: 'Unrecognized QR pass format.' };
  }
  const [, visitorId, badgeCode, signature] = parts;
<<<<<<< HEAD
  const expected = (await signQrPayload(visitorId, badgeCode)).split('|')[3];
  if (signature !== expected) {
    return { valid: false, reason: 'QR signature verification failed.' };
=======
  const expected = await signQrPayload(visitorId, badgeCode);
  const expectedSig = expected.split('|')[3];
  if (signature !== expectedSig) {
    return { valid: false, reason: 'QR pass signature verification failed (tampered code).' };
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  }
  return { valid: true, visitorId, badgeCode };
}

export function createId(prefix: string): string {
<<<<<<< HEAD
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
=======
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}
