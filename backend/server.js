const http = require('node:http');
<<<<<<< HEAD
const { createDatabase } = require('./db');
const {
  hasPermission,
  maskContact,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} = require('./security');

const PORT = Number(process.env.PORT || 4001);
const db = createDatabase();

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
=======
const crypto = require('node:crypto');
const { createDatabase } = require('./db');
const {
  hashPassword,
  hasPermission,
  maskContactNumber,
  sanitizeText,
  signQrPayload,
  signSessionToken,
  validateVisitorBody,
  verifyPassword,
  verifyQrPayload,
  verifySessionToken,
} = require('./security');

const PORT = Number(process.env.PORT || 4000);
const db = createDatabase();

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  });
  res.end(JSON.stringify(payload));
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
<<<<<<< HEAD
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok' });
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    const body = await readBody(req);
    const user = db.prepare('SELECT * FROM users WHERE LOWER(username) = ?').get(String(body.username || '').toLowerCase());
    if (!user || !verifyPassword(String(body.password || ''), user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid credentials' });
    }
    return sendJson(res, 200, { token: signSessionToken(user), role: user.role, fullName: user.full_name });
  }

  const auth = req.headers.authorization || '';
  const decoded = verifySessionToken(auth.startsWith('Bearer ') ? auth.slice(7) : '');
  if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });

  if (req.method === 'GET' && url.pathname === '/api/visitors') {
    if (!hasPermission(decoded.role, 'visitor:view_logs')) {
      return sendJson(res, 403, { error: 'Forbidden' });
    }
    const rows = db.prepare('SELECT * FROM visitors').all();
    const unmask = hasPermission(decoded.role, 'visitor:view_unmasked_pii');
    return sendJson(
      res,
      200,
      rows.map((r) => ({ ...r, contact_number: unmask ? r.contact_number : maskContact(r.contact_number) }))
    );
  }
  return sendJson(res, 404, { error: 'Not found' });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Campus Hub backend running on http://localhost:${PORT}`));
=======
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function appendAudit(actor, action, targetType, summary, targetId = null) {
  db.prepare(`
    INSERT INTO activity_logs (id, timestamp, actor_user_id, actor_name, actor_role, action, target_type, target_id, summary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `log_${crypto.randomUUID().slice(0, 8)}`,
    new Date().toISOString(),
    actor.id,
    actor.full_name || actor.fullName,
    actor.role,
    action,
    targetType,
    targetId,
    summary
  );
}

function authenticate(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const decoded = verifySessionToken(token);
  if (!decoded) return null;

  const user = db.prepare('SELECT * FROM staff_users WHERE id = ?').get(decoded.sub);
  if (!user || !user.is_active) return null;
  return user;
}

function mapVisitorRow(row, canViewUnmaskedPii) {
  return {
    id: row.id,
    badgeCode: row.badge_code,
    fullName: row.full_name,
    contactNumber: canViewUnmaskedPii ? row.contact_number : maskContactNumber(row.contact_number),
    companyOrAddress: row.company_or_address,
    purpose: row.purpose,
    hostEmployee: row.host_employee,
    department: row.department,
    arrivalDate: row.arrival_date,
    timeIn: row.time_in,
    timeOut: row.time_out,
    status: row.status,
    checkInMethod: row.check_in_method,
    qrPayload: row.qr_payload,
    registeredByUserId: row.registered_by_user_id,
    registeredByName: row.registered_by_name,
    approvedByUserId: row.approved_by_user_id,
    approvedByName: row.approved_by_name,
    checkedOutByUserId: row.checked_out_by_user_id,
    checkedOutByName: row.checked_out_by_name,
    notes: row.notes,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at,
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  try {
    // Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', service: 'ovms-backend' });
    }

    // POST /api/auth/login
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readBody(req);
      const username = sanitizeText(body.username).toLowerCase();
      const password = String(body.password || '');

      const user = db
        .prepare('SELECT * FROM staff_users WHERE LOWER(username) = ?')
        .get(username);

      if (!user || !verifyPassword(password, user.password_hash)) {
        appendAudit(
          { id: user?.id || 'unknown', full_name: username || 'unknown', role: 'SYSTEM' },
          'AUTH_LOGIN_FAILED',
          'SESSION',
          `Failed login attempt for "${username}".`
        );
        return sendJson(res, 401, { error: 'Invalid username or password.' });
      }
      if (!user.is_active) {
        return sendJson(res, 403, { error: 'Staff account is deactivated.' });
      }

      const tokenInfo = signSessionToken(user);
      db.prepare('UPDATE staff_users SET last_login_at = ? WHERE id = ?').run(
        tokenInfo.issuedAt,
        user.id
      );
      appendAudit(user, 'AUTH_LOGIN_SUCCESS', 'SESSION', `${user.full_name} signed in.`);

      return sendJson(res, 200, {
        token: tokenInfo.token,
        issuedAt: tokenInfo.issuedAt,
        expiresAt: tokenInfo.expiresAt,
        user: {
          id: user.id,
          username: user.username,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          department: user.department,
          isActive: Boolean(user.is_active),
          createdAt: user.created_at,
          lastLoginAt: tokenInfo.issuedAt,
        },
      });
    }

    // All endpoints below require valid Bearer authentication
    const actor = authenticate(req);
    if (!actor) {
      return sendJson(res, 401, { error: 'Authentication required or session expired.' });
    }

    // GET /api/visitors
    if (req.method === 'GET' && pathname === '/api/visitors') {
      if (!hasPermission(actor.role, 'visitor:view_logs')) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }
      const search = sanitizeText(url.searchParams.get('search') || '').toLowerCase();
      const date = sanitizeText(url.searchParams.get('date') || '');
      const status = sanitizeText(url.searchParams.get('status') || '');

      // Parameterized SQL query (SQLi-safe)
      const likeTerm = `%${search}%`;
      const rows = db
        .prepare(`
          SELECT * FROM visitors
          WHERE (? = '' OR arrival_date = ?)
            AND (? = '' OR ? = 'ALL' OR status = ?)
            AND (? = '' OR LOWER(full_name || ' ' || badge_code || ' ' || purpose || ' ' || host_employee || ' ' || department) LIKE ?)
          ORDER BY updated_at DESC
        `)
        .all(date, date, status, status, status, search, likeTerm);

      const canUnmask = hasPermission(actor.role, 'visitor:view_unmasked_pii');
      return sendJson(
        res,
        200,
        rows.map((r) => mapVisitorRow(r, canUnmask))
      );
    }

    // POST /api/visitors
    if (req.method === 'POST' && pathname === '/api/visitors') {
      if (!hasPermission(actor.role, 'visitor:register')) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }
      const body = await readBody(req);
      const { error, data } = validateVisitorBody(body);
      if (error) return sendJson(res, 400, { error });

      const id = `vis_${crypto.randomUUID().slice(0, 8)}`;
      const count = db.prepare('SELECT COUNT(*) AS cnt FROM visitors').get().cnt;
      const badgeCode = `V-${new Date().getFullYear()}-${1001 + count}`;
      const now = new Date().toISOString();
      const requireApproval = Boolean(body.requireApproval);
      const status = requireApproval ? 'PENDING_APPROVAL' : 'CHECKED_IN';
      const checkInMethod = body.checkInMethod === 'QR_CODE' ? 'QR_CODE' : 'MANUAL';
      const qrPayload = signQrPayload(id, badgeCode);

      db.prepare(`
        INSERT INTO visitors (
          id, badge_code, full_name, contact_number, company_or_address,
          purpose, host_employee, department, arrival_date, time_in, time_out,
          status, check_in_method, qr_payload, registered_by_user_id, registered_by_name,
          notes, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        badgeCode,
        data.fullName,
        data.contactNumber,
        data.companyOrAddress,
        data.purpose,
        data.hostEmployee,
        data.department,
        data.arrivalDate,
        requireApproval ? null : now,
        status,
        checkInMethod,
        qrPayload,
        actor.id,
        actor.full_name,
        data.notes,
        now
      );

      appendAudit(
        actor,
        'VISITOR_REGISTERED',
        'VISITOR',
        `Registered ${data.fullName} (${badgeCode}) with status ${status}.`,
        id
      );

      const created = db.prepare('SELECT * FROM visitors WHERE id = ?').get(id);
      return sendJson(res, 201, mapVisitorRow(created, true));
    }

    // POST /api/visitors/qr-scan
    if (req.method === 'POST' && pathname === '/api/visitors/qr-scan') {
      if (!hasPermission(actor.role, 'visitor:checkin_checkout')) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }
      const body = await readBody(req);
      const verified = verifyQrPayload(body.qrPayload);
      if (!verified.valid) return sendJson(res, 400, { error: verified.reason });

      const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(verified.visitorId);
      if (!visitor) return sendJson(res, 404, { error: 'Visitor not found.' });

      const now = new Date().toISOString();
      if (visitor.status === 'APPROVED') {
        db.prepare(
          'UPDATE visitors SET status = ?, time_in = ?, check_in_method = ?, updated_at = ? WHERE id = ?'
        ).run('CHECKED_IN', now, 'QR_CODE', now, visitor.id);
        appendAudit(actor, 'VISITOR_QR_SCANNED', 'VISITOR', `QR check-in for ${visitor.full_name}.`, visitor.id);
        const updated = db.prepare('SELECT * FROM visitors WHERE id = ?').get(visitor.id);
        return sendJson(res, 200, { visitor: mapVisitorRow(updated, true), action: 'CHECKED_IN' });
      }
      if (visitor.status === 'CHECKED_IN') {
        db.prepare(
          'UPDATE visitors SET status = ?, time_out = ?, checked_out_by_user_id = ?, checked_out_by_name = ?, updated_at = ? WHERE id = ?'
        ).run('CHECKED_OUT', now, actor.id, actor.full_name, now, visitor.id);
        appendAudit(actor, 'VISITOR_CHECKED_OUT', 'VISITOR', `QR time-out for ${visitor.full_name}.`, visitor.id);
        const updated = db.prepare('SELECT * FROM visitors WHERE id = ?').get(visitor.id);
        return sendJson(res, 200, { visitor: mapVisitorRow(updated, true), action: 'CHECKED_OUT' });
      }
      return sendJson(res, 409, { error: `QR scan rejected for status ${visitor.status}.` });
    }

    // POST /api/visitors/:id/checkout
    const checkoutMatch = pathname.match(/^\/api\/visitors\/([^/]+)\/checkout$/);
    if (req.method === 'POST' && checkoutMatch) {
      if (!hasPermission(actor.role, 'visitor:checkin_checkout')) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }
      const visitorId = decodeURIComponent(checkoutMatch[1]);
      const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(visitorId);
      if (!visitor) return sendJson(res, 404, { error: 'Visitor not found.' });
      if (visitor.status !== 'CHECKED_IN') {
        return sendJson(res, 409, { error: 'Visitor is not currently checked in.' });
      }
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE visitors SET status = ?, time_out = ?, checked_out_by_user_id = ?, checked_out_by_name = ?, updated_at = ? WHERE id = ?'
      ).run('CHECKED_OUT', now, actor.id, actor.full_name, now, visitor.id);
      appendAudit(actor, 'VISITOR_CHECKED_OUT', 'VISITOR', `Checked out ${visitor.full_name}.`, visitor.id);
      const updated = db.prepare('SELECT * FROM visitors WHERE id = ?').get(visitor.id);
      return sendJson(res, 200, mapVisitorRow(updated, true));
    }

    // PATCH /api/visitors/:id (Admin-only authorized edit)
    const editMatch = pathname.match(/^\/api\/visitors\/([^/]+)$/);
    if (req.method === 'PATCH' && editMatch) {
      if (!hasPermission(actor.role, 'visitor:edit')) {
        return sendJson(res, 403, { error: 'Only Administrators can edit visitor records.' });
      }
      const visitorId = decodeURIComponent(editMatch[1]);
      const body = await readBody(req);
      const reason = sanitizeText(body.reason || '');
      if (reason.length < 5) {
        return sendJson(res, 400, { error: 'Edit audit reason (5+ chars) is required.' });
      }
      const { error, data } = validateVisitorBody(body);
      if (error) return sendJson(res, 400, { error });

      const now = new Date().toISOString();
      const result = db
        .prepare(`
          UPDATE visitors
          SET full_name = ?, contact_number = ?, company_or_address = ?, purpose = ?,
              host_employee = ?, department = ?, arrival_date = ?, notes = ?, updated_at = ?
          WHERE id = ? AND status != 'ARCHIVED'
        `)
        .run(
          data.fullName,
          data.contactNumber,
          data.companyOrAddress,
          data.purpose,
          data.hostEmployee,
          data.department,
          data.arrivalDate,
          data.notes,
          now,
          visitorId
        );

      if (result.changes === 0) {
        return sendJson(res, 404, { error: 'Visitor not found or record is archived.' });
      }
      appendAudit(actor, 'VISITOR_EDITED', 'VISITOR', `Edited ${visitorId}. Reason: ${reason}`, visitorId);
      const updated = db.prepare('SELECT * FROM visitors WHERE id = ?').get(visitorId);
      return sendJson(res, 200, mapVisitorRow(updated, true));
    }

    // GET /api/audit-logs (Admin only)
    if (req.method === 'GET' && pathname === '/api/audit-logs') {
      if (!hasPermission(actor.role, 'audit:view')) {
        return sendJson(res, 403, { error: 'Only Administrators can view activity logs.' });
      }
      const rows = db.prepare('SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 200').all();
      return sendJson(res, 200, rows);
    }

    return sendJson(res, 404, { error: 'Endpoint not found.' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`OVMS secure backend listening on http://localhost:${PORT}`);
  });
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
}

module.exports = { server, db };
