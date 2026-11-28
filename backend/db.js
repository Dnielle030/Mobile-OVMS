const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const { hashPassword, signQrPayload } = require('./security');

function createDatabase(dbPath = path.join(__dirname, 'campus_hub.sqlite')) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('ADMIN', 'RECEPTIONIST', 'STUDENT')),
      department TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS visitors (
      id TEXT PRIMARY KEY,
      badge_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      contact_number TEXT NOT NULL,
      purpose TEXT NOT NULL,
      host_employee TEXT NOT NULL,
      department TEXT NOT NULL,
      arrival_date TEXT NOT NULL,
      status TEXT NOT NULL,
      qr_payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      summary TEXT NOT NULL
    );
  `);

  const count = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (count === 0) {
    const insUser = db.prepare(
      'INSERT INTO users (id, username, full_name, role, department, is_active, password_hash) VALUES (?, ?, ?, ?, ?, 1, ?)'
    );
    insUser.run('usr_admin_01', 'admin', 'Jonathan Coja', 'ADMIN', 'CEIT', hashPassword('Admin@2026'));
    insUser.run('usr_recep_01', 'receptionist', 'Danielle Peradilla', 'RECEPTIONIST', 'DIT', hashPassword('Staff@2026'));
    insUser.run('usr_stu_01', 'student', 'Harvie Marcelo', 'STUDENT', 'DIT', hashPassword('Student@2026'));

    const today = new Date().toISOString().slice(0, 10);
    db.prepare(
      'INSERT INTO visitors (id, badge_code, full_name, contact_number, purpose, host_employee, department, arrival_date, status, qr_payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'vis_1001',
      'V-2026-1001',
      'Johhny Science',
      '09171234501',
      'Information Assurance Lab Consultation',
      'Jonathan Coja',
      'DIT',
      today,
      'CHECKED_IN',
      signQrPayload('vis_1001', 'V-2026-1001')
    );
  }
  return db;
}

module.exports = { createDatabase };
