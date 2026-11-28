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
