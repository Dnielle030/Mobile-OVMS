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

export interface PortableQrMeta {
  fullName: string;
  contactNumber?: string;
  companyOrAddress?: string;
  purpose: string;
  hostEmployee: string;
  department: string;
  arrivalDate?: string;
  pendingApproval?: boolean;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out += B64[(n >> 18) & 63];
    out += B64[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += B64[n & 63];
  }
  return out;
}

function fromBase64Url(encoded: string): string {
  const clean = encoded.replace(/=+$/, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64.indexOf(clean[i]);
    const c1 = B64.indexOf(clean[i + 1]);
    const c2 = i + 2 < clean.length ? B64.indexOf(clean[i + 2]) : -1;
    const c3 = i + 3 < clean.length ? B64.indexOf(clean[i + 3]) : -1;
    if (c0 < 0 || c1 < 0) throw new Error('Invalid base64url');
    bytes.push((c0 << 2) | (c1 >> 4));
    if (c2 >= 0) bytes.push(((c1 & 15) << 4) | (c2 >> 2));
    if (c3 >= 0) bytes.push(((c2 & 3) << 6) | c3);
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

export async function signQrPayload(
  visitorId: string,
  badgeCode: string,
  meta?: PortableQrMeta
): Promise<string> {
  if (meta) {
    const encodedMeta = toBase64Url(JSON.stringify(meta));
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${visitorId}|${badgeCode}|${encodedMeta}|${QR_SIGNING_SECRET}`
    );
    return `OVMS2|${visitorId}|${badgeCode}|${encodedMeta}|${digest.slice(0, 12).toUpperCase()}`;
  }
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${visitorId}|${badgeCode}|${QR_SIGNING_SECRET}`
  );
  return `OVMS1|${visitorId}|${badgeCode}|${digest.slice(0, 12).toUpperCase()}`;
}

export async function verifyQrPayload(
  payload: string
): Promise<{
  valid: boolean;
  visitorId?: string;
  badgeCode?: string;
  meta?: PortableQrMeta;
  reason?: string;
}> {
  const parts = payload.trim().split('|');
  if (parts[0] === 'OVMS2' && parts.length === 5) {
    const [, visitorId, badgeCode, encodedMeta, signature] = parts;
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${visitorId}|${badgeCode}|${encodedMeta}|${QR_SIGNING_SECRET}`
    );
    if (signature !== digest.slice(0, 12).toUpperCase()) {
      return { valid: false, reason: 'QR signature verification failed.' };
    }
    try {
      const meta = JSON.parse(fromBase64Url(encodedMeta)) as PortableQrMeta;
      return { valid: true, visitorId, badgeCode, meta };
    } catch {
      return { valid: false, reason: 'Corrupted QR pass metadata.' };
    }
  }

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
