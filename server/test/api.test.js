/* API flow tests: vendors, phone login, reviews, app link SMS and chat. Run with: npm test (inside server/). */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-api-test-'));
process.env.ENV_FILE = path.join(tmp, 'no.env');
process.env.DATABASE_PATH = path.join(tmp, 'test.db');
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-session-secret';
process.env.ADMIN_KEY = 'test-admin-key';
process.env.ARK_API_KEY = '';
process.env.MSG91_AUTH_KEY = '';
process.env.ALLOWED_ORIGINS = '';

const { handle } = await import('../src/app.js');
const { closeDb } = await import('../src/db.js');
const sms = await import('../src/sms.js');

let server;
let base;

before(async () => {
  server = http.createServer((req, res) => {
    handle(req, res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  closeDb();
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function call(pathname, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  let body;
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  if (opts.cookie) headers.Cookie = opts.cookie;
  const res = await fetch(base + pathname, { method: opts.method || 'GET', headers, body });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  return { status: res.status, data, headers: res.headers };
}

test('health check', async () => {
  const r = await call('/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, true);
});

test('vendors: list, filter, search and bad input', async () => {
  const all = await call('/api/vendors?limit=50');
  assert.equal(all.status, 200);
  assert.equal(all.data.total, 12);
  assert.equal(all.data.items.length, 12);

  const jaipur = await call('/api/vendors?category=Venues&city=Jaipur');
  assert.equal(jaipur.data.total, 1);
  assert.equal(jaipur.data.items[0].name, 'Palace Courtyard Lawns');

  const q = await call('/api/vendors?q=banquet');
  assert.ok(q.data.items.some((v) => v.slug === 'royal-garden-banquets'));

  const badCat = await call('/api/vendors?category=Catering');
  assert.equal(badCat.status, 400);
  assert.equal(badCat.data.error.code, 'INVALID_CATEGORY');

  const bigLimit = await call('/api/vendors?limit=51');
  assert.equal(bigLimit.status, 400);
  assert.equal(bigLimit.data.error.code, 'INVALID_QUERY');

  const page2 = await call('/api/vendors?limit=5&page=2');
  assert.equal(page2.data.items.length, 5);
  assert.equal(page2.data.total, 12);
});

test('login with OTP, post a review, moderate it, logout', async () => {
  const phone = '9876543210';
  const otp = await call('/api/auth/otp', { method: 'POST', body: { phone } });
  assert.equal(otp.status, 200);
  assert.equal(otp.data.expiresIn, 300);
  assert.match(otp.data.devCode, /^\d{6}$/);

  const wrongCode = otp.data.devCode === '000000' ? '111111' : '000000';
  const wrong = await call('/api/auth/verify', { method: 'POST', body: { phone, code: wrongCode } });
  assert.equal(wrong.status, 400);
  assert.equal(wrong.data.error.code, 'INVALID_CODE');

  const ok = await call('/api/auth/verify', { method: 'POST', body: { phone, code: otp.data.devCode } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.phone, phone);
  const setCookie = ok.headers.getSetCookie().find((c) => c.startsWith('wd_session='));
  assert.ok(setCookie, 'session cookie is set');
  assert.match(setCookie, /HttpOnly/);
  const cookie = setCookie.split(';')[0];

  const me = await call('/api/auth/me', { cookie });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.phone, phone);

  const noAuth = await call('/api/reviews', { method: 'POST', body: { body: 'Great site, it helped me plan my wedding quickly.' } });
  assert.equal(noAuth.status, 401);
  assert.equal(noAuth.data.error.code, 'UNAUTHENTICATED');

  const short = await call('/api/reviews', { method: 'POST', cookie, body: { body: 'too short' } });
  assert.equal(short.status, 400);
  assert.equal(short.data.error.code, 'INVALID_REVIEW');

  const created = await call('/api/reviews', { method: 'POST', cookie, body: { body: 'Great site, it helped me plan my wedding quickly.' } });
  assert.equal(created.status, 201);
  assert.equal(created.data.status, 'pending');
  assert.ok(created.data.id > 0);

  const denied = await call('/api/admin/reviews/' + created.data.id, { method: 'PATCH', body: { status: 'approved' } });
  assert.equal(denied.status, 401);

  const approved = await call('/api/admin/reviews/' + created.data.id, {
    method: 'PATCH',
    headers: { 'x-admin-key': 'test-admin-key' },
    body: { status: 'approved' },
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.status, 'approved');

  const out = await call('/api/auth/logout', { method: 'POST', cookie });
  assert.equal(out.status, 200);
  const meAfter = await call('/api/auth/me', { cookie });
  assert.equal(meAfter.status, 200);
  assert.equal(meAfter.data.user, null);
});

test('OTP rate limit per phone', async () => {
  const phone = '9812345678';
  for (let i = 0; i < 3; i++) {
    const r = await call('/api/auth/otp', { method: 'POST', body: { phone } });
    assert.equal(r.status, 200);
  }
  const fourth = await call('/api/auth/otp', { method: 'POST', body: { phone } });
  assert.equal(fourth.status, 429);
  assert.equal(fourth.data.error.code, 'RATE_LIMITED');
  assert.ok(Number(fourth.headers.get('retry-after')) > 0);

  const bad = await call('/api/auth/otp', { method: 'POST', body: { phone: '12345' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.data.error.code, 'INVALID_PHONE');
});

test('app link SMS (dev outbox)', async () => {
  const bad = await call('/api/app-link', { method: 'POST', body: { phone: '12345' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.data.error.code, 'INVALID_PHONE');

  const ok = await call('/api/app-link', { method: 'POST', body: { phone: '9765432109' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.sent, true);
  assert.ok(sms.getOutbox().some((m) => m.kind === 'app-link' && m.phone === '9765432109'));

  const again = await call('/api/app-link', { method: 'POST', body: { phone: '9765432109' } });
  assert.equal(again.status, 429);
  assert.equal(again.data.error.code, 'RATE_LIMITED');
});

test('chat: guest thread, fallback reply, access check', async () => {
  const t = await call('/api/chat/threads', { method: 'POST' });
  assert.equal(t.status, 201);
  assert.ok(t.data.threadId);
  assert.ok(t.data.guestToken);

  const url = '/api/chat/threads/' + t.data.threadId + '/messages';

  const noToken = await call(url, { method: 'POST', body: { message: 'How much should a venue cost?' } });
  assert.equal(noToken.status, 403);

  const ok = await call(url, {
    method: 'POST',
    headers: { 'x-guest-token': t.data.guestToken },
    body: { message: 'How much should a venue cost?' },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.reply.length > 0);
  assert.equal(ok.data.fallback, true);

  const empty = await call(url, {
    method: 'POST',
    headers: { 'x-guest-token': t.data.guestToken },
    body: { message: ' ' },
  });
  assert.equal(empty.status, 400);
  assert.equal(empty.data.error.code, 'INVALID_MESSAGE');

  const missing = await call('/api/chat/threads/00000000-0000-4000-8000-000000000000/messages', {
    method: 'POST',
    body: { message: 'hi' },
  });
  assert.equal(missing.status, 404);
});

test('static site is served and server files are not', async () => {
  const home = await fetch(base + '/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /WeddingDost/);

  const env = await call('/server/.env');
  assert.equal(env.status, 404);

  const docs = await call('/docs/backend-flow.md');
  assert.equal(docs.status, 404);
});
