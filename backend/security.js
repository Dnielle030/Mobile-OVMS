const crypto = require('node:crypto');

const TOKEN_SECRET = process.env.OVMS_TOKEN_SECRET || 'ovms-dev-hmac-secret-change-in-prod';
const QR_SIGNING_SECRET = process.env.OVMS_QR_SECRET || 'OVMS-INTEGRITY-KEY-2026-V1';

const ROLE_PERMISSIONS = {
  RECEPTIONIST: new Set([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_current',
    'visitor:view_logs',
    'approval:view',
  ]),
  ADMIN: new Set([
    'visitor:register',
    'visitor:checkin_checkout',
    'visitor:view_current',
    'visitor:view_logs',
    'visitor:view_unmasked_pii',
    'visitor:edit',
    'visitor:archive',
    'approval:view',
    'approval:decide',
    'report:generate',
    'staff:manage',
    'audit:view',
  ]),
};

/**
 * Security Control #3: Password Hashing with per-user salt and scrypt.
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash).split('$');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Security Control #9: Signed HMAC-SHA256 Session Token (JWT-style).
 */
function signSessionToken(user) {
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + 1000 * 60 * 60 * 8);
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      username: user.username,
      role: user.role,
      exp: expiresAt.getTime(),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return {
    token: `${payload}.${sig}`,
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

function verifySessionToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || Date.now() > decoded.exp) return null;
    return decoded;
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
    .update(`${visitorId}|${badgeCode}|${QR_SIGNING_SECRET}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
  return `OVMS1|${visitorId}|${badgeCode}|${digest}`;
}

function verifyQrPayload(qrPayload) {
  const parts = String(qrPayload || '').trim().split('|');
  if (parts.length !== 4 || parts[0] !== 'OVMS1') {
    return { valid: false, reason: 'Invalid QR pass format.' };
  }
  const [, visitorId, badgeCode, signature] = parts;
  const expected = signQrPayload(visitorId, badgeCode).split('|')[3];
  if (signature !== expected) {
    return { valid: false, reason: 'QR signature mismatch.' };
  }
  return { valid: true, visitorId, badgeCode };
}

function sanitizeText(val) {
  return String(val || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function validateVisitorBody(body) {
  const fullName = sanitizeText(body.fullName);
  const contactNumber = sanitizeText(body.contactNumber);
  const companyOrAddress = body.companyOrAddress ? sanitizeText(body.companyOrAddress) : null;
  const purpose = sanitizeText(body.purpose);
  const hostEmployee = sanitizeText(body.hostEmployee);
  const department = sanitizeText(body.department);
  const arrivalDate = sanitizeText(body.arrivalDate);
  const notes = body.notes ? sanitizeText(body.notes) : null;

  if (fullName.length < 2 || fullName.length > 80) {
    return { error: 'Visitor full name must be 2 to 80 characters.' };
  }
  const digits = contactNumber.replace(/[\s+()-]/g, '');
  if (!/^\d{7,15}$/.test(digits)) {
    return { error: 'Contact number must contain 7 to 15 digits.' };
  }
  if (purpose.length < 3 || purpose.length > 160) {
    return { error: 'Purpose must be 3 to 160 characters.' };
  }
  if (hostEmployee.length < 2 || hostEmployee.length > 80) {
    return { error: 'Employee to visit must be 2 to 80 characters.' };
  }
  if (department.length < 2 || department.length > 60) {
    return { error: 'Department must be 2 to 60 characters.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrivalDate)) {
    return { error: 'Arrival date must be YYYY-MM-DD.' };
  }

  return {
    data: {
      fullName,
      contactNumber,
      companyOrAddress,
      purpose,
      hostEmployee,
      department,
      arrivalDate,
      notes,
    },
  };
}

function maskContactNumber(contact) {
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
  sanitizeText,
  validateVisitorBody,
  maskContactNumber,
};
