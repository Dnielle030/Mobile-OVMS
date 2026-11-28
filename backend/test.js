const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  hashPassword,
  verifyPassword,
  signQrPayload,
  verifyQrPayload,
  signSessionToken,
  verifySessionToken,
  hasPermission,
} = require('./security');
const { createDatabase } = require('./db');

<<<<<<< HEAD
const hash = hashPassword('Admin@2026');
assert.equal(verifyPassword('Admin@2026', hash), true);
assert.equal(verifyPassword('Wrong', hash), false);

const token = signSessionToken({ id: 'usr_admin_01', role: 'ADMIN' });
assert.equal(verifySessionToken(token).role, 'ADMIN');
assert.equal(verifySessionToken(`${token}x`), null);

assert.equal(hasPermission('ADMIN', 'visitor:edit'), true);
assert.equal(hasPermission('RECEPTIONIST', 'visitor:edit'), false);
assert.equal(hasPermission('STUDENT', 'visitor:view_logs'), false);
assert.equal(hasPermission('STUDENT', 'campus:view_schedule'), true);

const qr = signQrPayload('vis_1001', 'V-2026-1001');
assert.equal(verifyQrPayload(qr).valid, true);
assert.equal(verifyQrPayload(`${qr}X`).valid, false);

const tmp = path.join(os.tmpdir(), `chs_test_${Date.now()}.sqlite`);
const db = createDatabase(tmp);
try {
  const sqli = db.prepare('SELECT * FROM users WHERE LOWER(username) = ?').get("admin' OR '1'='1");
  assert.equal(sqli, undefined);
  const admin = db.prepare('SELECT * FROM users WHERE LOWER(username) = ?').get('admin');
  assert.equal(admin.full_name, 'Jonathan Coja');
} finally {
  db.close();
  if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
}
console.log('ALL_UNIFIED_SECURITY_TESTS_PASSED');
=======
function runTests() {
  // 1. Password hashing & timing-safe verification
  const hash = hashPassword('Admin@2026');
  assert.ok(hash.includes('$'), 'Password hash must store salt$digest');
  assert.equal(verifyPassword('Admin@2026', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);

  // 2. Session token integrity
  const { token } = signSessionToken({ id: 'u1', username: 'admin', role: 'ADMIN' });
  const decoded = verifySessionToken(token);
  assert.equal(decoded.role, 'ADMIN');
  assert.equal(verifySessionToken(`${token}tampered`), null);

  // 3. RBAC separation
  assert.equal(hasPermission('RECEPTIONIST', 'visitor:register'), true);
  assert.equal(hasPermission('RECEPTIONIST', 'visitor:edit'), false);
  assert.equal(hasPermission('RECEPTIONIST', 'staff:manage'), false);
  assert.equal(hasPermission('ADMIN', 'visitor:edit'), true);
  assert.equal(hasPermission('ADMIN', 'audit:view'), true);

  // 4. QR signature integrity
  const qr = signQrPayload('vis_1001', 'V-2026-1001');
  assert.equal(verifyQrPayload(qr).valid, true);
  assert.equal(verifyQrPayload(`${qr}X`).valid, false);

  // 5. SQLite prepared statement & SQLi resistance
  const tmpDb = path.join(os.tmpdir(), `ovms_test_${Date.now()}.sqlite`);
  const db = createDatabase(tmpDb);
  try {
    const sqliInput = "admin' OR '1'='1";
    const row = db.prepare('SELECT * FROM staff_users WHERE LOWER(username) = ?').get(sqliInput.toLowerCase());
    assert.equal(row, undefined, 'Prepared statement must treat SQLi string as literal parameter');

    const adminRow = db.prepare('SELECT * FROM staff_users WHERE LOWER(username) = ?').get('admin');
    assert.equal(adminRow.role, 'ADMIN');
    assert.equal(verifyPassword('Admin@2026', adminRow.password_hash), true);
  } finally {
    db.close();
    if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
  }

  console.log('ALL_BACKEND_SECURITY_TESTS_PASSED');
}

runTests();
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
