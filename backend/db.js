const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const { hashPassword, signQrPayload } = require('./security');

<<<<<<< HEAD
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
=======
/**
 * SQLite Persistence Layer using Node's built-in `node:sqlite`
 *
 * Security Control #5 (SQL Injection Prevention):
 * Every query in this file uses parameterized prepared statements (`db.prepare(...).get/all/run`)
 * with bound placeholders (`?`). User input is never concatenated into SQL strings.
 */
function createDatabase(dbPath = path.join(__dirname, 'ovms.sqlite')) {
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS staff_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('RECEPTIONIST', 'ADMIN')),
      department TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    CREATE TABLE IF NOT EXISTS visitors (
      id TEXT PRIMARY KEY,
      badge_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      contact_number TEXT NOT NULL,
<<<<<<< HEAD
=======
      company_or_address TEXT,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
      purpose TEXT NOT NULL,
      host_employee TEXT NOT NULL,
      department TEXT NOT NULL,
      arrival_date TEXT NOT NULL,
<<<<<<< HEAD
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
=======
      time_in TEXT,
      time_out TEXT,
      status TEXT NOT NULL,
      check_in_method TEXT NOT NULL,
      qr_payload TEXT NOT NULL,
      registered_by_user_id TEXT NOT NULL,
      registered_by_name TEXT NOT NULL,
      approved_by_user_id TEXT,
      approved_by_name TEXT,
      checked_out_by_user_id TEXT,
      checked_out_by_name TEXT,
      notes TEXT,
      updated_at TEXT NOT NULL,
      archived_at TEXT
    );

    CREATE TABLE IF NOT EXISTS leave_applications (
      id TEXT PRIMARY KEY,
      staff_user_id TEXT NOT NULL,
      staff_name TEXT NOT NULL,
      department TEXT NOT NULL,
      leave_type TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL,
      reviewed_by_name TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      actor_user_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS retention_policy (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      retention_days INTEGER NOT NULL DEFAULT 90,
      auto_archive_enabled INTEGER NOT NULL DEFAULT 0,
      last_run_at TEXT,
      last_archived_count INTEGER DEFAULT 0
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM staff_users').get().cnt;
  if (userCount === 0) {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);

    const insertUser = db.prepare(`
      INSERT INTO staff_users (id, username, full_name, email, role, department, is_active, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertUser.run(
      'usr_admin_01',
      'admin',
      'Elena Santos',
      'elena.santos@office.gov',
      'ADMIN',
      'Administration & Security',
      1,
      hashPassword('Admin@2026'),
      now
    );
    insertUser.run(
      'usr_recep_01',
      'receptionist',
      'Marco Reyes',
      'marco.reyes@office.gov',
      'RECEPTIONIST',
      'Front Desk',
      1,
      hashPassword('Staff@2026'),
      now
    );

    const insertVisitor = db.prepare(`
      INSERT INTO visitors (
        id, badge_code, full_name, contact_number, company_or_address,
        purpose, host_employee, department, arrival_date, time_in, time_out,
        status, check_in_method, qr_payload, registered_by_user_id, registered_by_name,
        notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertVisitor.run(
      'vis_1001',
      'V-2026-1001',
      'Daniela Cruz',
      '09171234501',
      'Apex Tech Solutions',
      'IT Security Audit Meeting',
      'Engr. Ramon Villanueva',
      'IT Department',
      today,
      now,
      null,
      'CHECKED_IN',
      'QR_CODE',
      signQrPayload('vis_1001', 'V-2026-1001'),
      'usr_recep_01',
      'Marco Reyes',
      'Brought laptop (Asset tag #IT-441)',
      now
    );

    db.prepare(`
      INSERT OR IGNORE INTO retention_policy (id, retention_days, auto_archive_enabled, last_archived_count)
      VALUES (1, 90, 0, 0)
    `).run();
  }

>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  return db;
}

module.exports = { createDatabase };
