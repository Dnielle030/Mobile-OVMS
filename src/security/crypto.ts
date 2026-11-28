import * as Crypto from 'expo-crypto';

const QR_SIGNING_SECRET = 'CAMPUS-HUB-OVMS-2026-V1';

export async function generateSalt(byteLength = 12): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(byteLength);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt ?? (await generateSalt(12));
  let digest = `${salt}:${password}`;
  for (let i = 0; i < 48; i += 1) {
    digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, digest);
  }
  return `${salt}$${digest}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt, expected] = storedHash.split('$');
  if (!salt || !expected) return false;
  const computed = await hashPassword(password, salt);
  const actual = computed.split('$')[1];
  if (!actual || actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  }
  return diff === 0;
}

export async function generateSessionToken(): Promise<string> {
  const rand = await generateSalt(16);
  const ts = Date.now().toString(36);
  return `chs_${ts}_${rand}`;
}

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
  const parts = payload.trim().split('|');
  if (parts.length !== 4 || parts[0] !== 'OVMS1') {
    return { valid: false, reason: 'Unrecognized QR pass format.' };
  }
  const [, visitorId, badgeCode, signature] = parts;
  const expected = (await signQrPayload(visitorId, badgeCode)).split('|')[3];
  if (signature !== expected) {
    return { valid: false, reason: 'QR signature verification failed.' };
  }
  return { valid: true, visitorId, badgeCode };
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
