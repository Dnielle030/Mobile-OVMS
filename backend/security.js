const crypto = require('node:crypto');

const TOKEN_SECRET = process.env.CHS_TOKEN_SECRET || 'campus-hub-dev-secret-2026';
const QR_SECRET = process.env.CHS_QR_SECRET || 'CAMPUS-HUB-OVMS-2026-V1';

const ROLE_PERMISSIONS = {
  ADMIN: new Set([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_logs',
    'visitor:view_unmasked_pii',
    'visitor:edit',
    'approval:decide',
    'audit:view',
    'book:browse',
    'book:review',
    'campus:manage_tasks',
    'campus:manage_schedule',
  ]),
  RECEPTIONIST: new Set([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_logs',
    'book:browse',
    'book:review',
  ]),
  STUDENT: new Set([
    'book:browse',
    'book:review',
    'campus:view_schedule',
    'campus:attendance_self',
  ]),
};

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, expectedHex] = String(storedHash).split('$');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ sub: user.id, role: user.role, exp: Date.now() + 1000 * 60 * 60 * 8 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return decoded.exp > Date.now() ? decoded : null;
  } catch {
    return null;
  }
}

function hasPermission(role, permission) {
  return Boolean(ROLE_PERMISSIONS[role] && ROLE_PERMISSIONS[role].has(permission));
}

function signQrPayload(visitorId, badgeCode) {
  const digest = crypto
    .createHash('sha256')
    .update(`${visitorId}|${badgeCode}|${QR_SECRET}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
  return `OVMS1|${visitorId}|${badgeCode}|${digest}`;
}

function verifyQrPayload(qrPayload) {
  const parts = String(qrPayload || '').trim().split('|');
  if (parts.length !== 4 || parts[0] !== 'OVMS1') return { valid: false };
  const [, visitorId, badgeCode, sig] = parts;
  return {
    valid: sig === signQrPayload(visitorId, badgeCode).split('|')[3],
    visitorId,
    badgeCode,
  };
}

function maskContact(contact) {
  const clean = String(contact || '').trim();
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 3)}${'•'.repeat(Math.max(3, clean.length - 6))}${clean.slice(-3)}`;
}

module.exports = {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  hasPermission,
  signQrPayload,
  verifyQrPayload,
  maskContact,
};
