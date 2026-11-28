const http = require('node:http');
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
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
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
}

module.exports = { server, db };
