/* WeddingDost API: request router for the site features and the static files. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config, ROOT_DIR } from './config.js';
import { getDb } from './db.js';
import { HttpError, sendJson, readJson, parseCookies, buildCookie, getClientIp } from './http.js';
import { rateLimit } from './rate-limit.js';
import { CATEGORIES, normalizePhone } from './validate.js';
import { hashToken, hashCode, safeEqual, publicUser, tooMany } from './auth.js';
import { chatReply } from './ai.js';
import * as sms from './sms.js';

const STATIC_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/* Public images live in assets/img. Nothing outside that folder is served. */
const ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'img');
/* The hero scroll video lives in assets/video. */
const VIDEO_DIR = path.join(ROOT_DIR, 'assets', 'video');

/* Only these public files are served. server/, .git and docs/ are never exposed. */
const STATIC_PATHS = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js'],
  ['/font.css', 'font.css'],
  ['/OFL.txt', 'OFL.txt'],
  /* Venues page lives in its own folder and uses ../ for shared files. */
  ['/venues', 'venues/index.html'],
  ['/venues/', 'venues/index.html'],
  ['/venues/index.html', 'venues/index.html'],
  ['/venues/venues.css', 'venues/venues.css'],
  ['/venues/venues.js', 'venues/venues.js'],
  ['/venues/venue-data.js', 'venues/venue-data.js'],
  /* Venue details page, one venue from ?venue=slug. */
  ['/venues/venue', 'venues/venue.html'],
  ['/venues/venue.html', 'venues/venue.html'],
  ['/venues/venue.css', 'venues/venue.css'],
  ['/venues/venue.js', 'venues/venue.js'],
  /* All Vendors page lives in its own folder. */
  ['/vendors', 'vendors/index.html'],
  ['/vendors/', 'vendors/index.html'],
  ['/vendors/index.html', 'vendors/index.html'],
  ['/vendors/vendors.css', 'vendors/vendors.css'],
  ['/vendors/vendors.js', 'vendors/vendors.js'],
  ['/vendors/vendor-data.js', 'vendors/vendor-data.js'],
  /* All Vendors list with filters, moved out of the All Vendors page. */
  ['/vendors/all', 'vendors/all/index.html'],
  ['/vendors/all/', 'vendors/all/index.html'],
  ['/vendors/all/index.html', 'vendors/all/index.html'],
  ['/vendors/all/all.css', 'vendors/all/all.css'],
  ['/vendors/all/all.js', 'vendors/all/all.js'],
  /* Vendor profile page, one vendor from ?vendor=slug. */
  ['/vendors/profile', 'vendors/profile/index.html'],
  ['/vendors/profile/', 'vendors/profile/index.html'],
  ['/vendors/profile/index.html', 'vendors/profile/index.html'],
  ['/vendors/profile/profile.css', 'vendors/profile/profile.css'],
  ['/vendors/profile/profile.js', 'vendors/profile/profile.js'],
  /* Shared Supabase config and helpers. */
  ['/js/supabase-config.js', 'js/supabase-config.js'],
  ['/js/wd-supabase.js', 'js/wd-supabase.js'],
  ['/js/wd-login.js', 'js/wd-login.js'],
  /* Login and sign up page. */
  ['/login', 'login/index.html'],
  ['/login/', 'login/index.html'],
  ['/login/index.html', 'login/index.html'],
  ['/login/login.css', 'login/login.css'],
  ['/login/login.js', 'login/login.js'],
  /* Guest profile page. */
  ['/account', 'account/index.html'],
  ['/account/', 'account/index.html'],
  ['/account/index.html', 'account/index.html'],
  ['/account/account.css', 'account/account.css'],
  ['/account/account.js', 'account/account.js'],
  /* Admin panel. */
  ['/admin', 'admin/index.html'],
  ['/admin/', 'admin/index.html'],
  ['/admin/index.html', 'admin/index.html'],
  ['/admin/admin.css', 'admin/admin.css'],
  ['/admin/admin.js', 'admin/admin.js'],
  /* Coming Soon page for Photos, Real Weddings, Inspiration and Write a Review. */
  ['/coming-soon', 'coming-soon/index.html'],
  ['/coming-soon/', 'coming-soon/index.html'],
  ['/coming-soon/index.html', 'coming-soon/index.html'],
  ['/coming-soon/coming-soon.css', 'coming-soon/coming-soon.css'],
  ['/coming-soon/coming-soon.js', 'coming-soon/coming-soon.js'],
]);

const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function handle(req, res) {
  const started = Date.now();
  const requestId = crypto.randomUUID();
  let pathname = '/';
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      throw new HttpError(400, 'INVALID_PATH', 'Bad path.');
    }

    const origin = req.headers.origin;
    const originAllowed = typeof origin === 'string' && config.allowedOrigins.includes(origin);
    if (originAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
      if (originAllowed) {
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Guest-Token');
        res.setHeader('Access-Control-Max-Age', '600');
      }
      res.writeHead(204);
      res.end();
      return;
    }

    if (pathname.startsWith('/api/')) await routeApi(req, res, { url, pathname });
    else serveStatic(req, res, pathname);
  } catch (err) {
    if (res.headersSent) {
      res.end();
      return;
    }
    if (err instanceof HttpError) {
      if (err.retryAfterSec) res.setHeader('Retry-After', String(err.retryAfterSec));
      sendJson(res, err.status, { error: { code: err.code, message: err.message } });
    } else {
      console.error('[api] error', requestId, err);
      sendJson(res, 500, { error: { code: 'INTERNAL', message: 'Something went wrong. Try again.' } });
    }
  } finally {
    if (pathname.startsWith('/api/')) {
      console.log(`[api] ${req.method} ${pathname} -> ${res.statusCode} ${Date.now() - started}ms ${requestId}`);
    }
  }
}

/* ---------- Static site ---------- */

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Use GET.');
  if (pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  let filePath = null;
  let typePath = null;
  if (pathname.startsWith('/assets/img/')) {
    const name = pathname.slice('/assets/img/'.length);
    if (/^[a-z0-9][a-z0-9-]*\.(jpg|jpeg|png|webp|svg)$/i.test(name)) {
      filePath = path.join(ASSETS_DIR, name);
      typePath = name;
    }
  } else if (pathname.startsWith('/assets/video/')) {
    const name = pathname.slice('/assets/video/'.length);
    if (/^[a-z0-9][a-z0-9-]*\.(mp4|webm)$/i.test(name)) {
      filePath = path.join(VIDEO_DIR, name);
      typePath = name;
    }
  } else {
    const rel = STATIC_PATHS.get(pathname);
    if (rel) {
      filePath = path.join(ROOT_DIR, rel);
      typePath = rel;
    }
  }
  if (!filePath) throw new HttpError(404, 'NOT_FOUND', 'Not found.');
  const type = STATIC_TYPES[path.extname(typePath)] || 'application/octet-stream';
  if (type.startsWith('video/')) {
    serveVideo(req, res, filePath, type);
    return;
  }
  let data;
  try {
    data = fs.readFileSync(filePath);
  } catch {
    throw new HttpError(404, 'NOT_FOUND', 'Not found.');
  }
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': data.length,
    /* Images can be cached. Pages, styles and scripts must refresh on each visit. */
    'Cache-Control': type.startsWith('image/') ? 'public, max-age=3600' : 'no-cache',
  });
  res.end(req.method === 'HEAD' ? undefined : data);
}

/* Videos support Range requests, so the browser can jump to any frame while it scrubs. */
function serveVideo(req, res, filePath, type) {
  let size;
  try {
    size = fs.statSync(filePath).size;
  } catch {
    throw new HttpError(404, 'NOT_FOUND', 'Not found.');
  }
  const headers = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=3600',
  };
  let start = 0;
  let end = size - 1;
  const range = req.headers.range;
  if (typeof range === 'string') {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (match[1] === '' && match[2] === '')) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size });
      res.end();
      return;
    }
    if (match[1] === '') start = Math.max(0, size - Number(match[2]));
    else {
      start = Number(match[1]);
      if (match[2] !== '') end = Math.min(size - 1, Number(match[2]));
    }
    if (start > end || start >= size) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size });
      res.end();
      return;
    }
    res.writeHead(206, {
      ...headers,
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Content-Length': end - start + 1,
    });
  } else {
    res.writeHead(200, { ...headers, 'Content-Length': size });
  }
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  const stream = fs.createReadStream(filePath, { start, end });
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

/* ---------- Router ---------- */

async function routeApi(req, res, ctx) {
  const { pathname } = ctx;
  const method = req.method || 'GET';

  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    return;
  }
  if (pathname === '/api/vendors' && method === 'GET') {
    listVendors(ctx, res);
    return;
  }
  if (pathname === '/api/auth/otp' && method === 'POST') {
    await sendOtp(req, res);
    return;
  }
  if (pathname === '/api/auth/verify' && method === 'POST') {
    await verifyOtp(req, res);
    return;
  }
  if (pathname === '/api/auth/me' && method === 'GET') {
    sendMe(req, res);
    return;
  }
  if (pathname === '/api/auth/logout' && method === 'POST') {
    logout(req, res);
    return;
  }
  if (pathname === '/api/reviews' && method === 'POST') {
    await createReview(req, res);
    return;
  }
  const adminMatch = /^\/api\/admin\/reviews\/(\d+)$/.exec(pathname);
  if (adminMatch && method === 'PATCH') {
    await moderateReview(req, res, Number(adminMatch[1]));
    return;
  }
  if (pathname === '/api/app-link' && method === 'POST') {
    await sendAppLink(req, res);
    return;
  }
  if (pathname === '/api/chat/threads' && method === 'POST') {
    createThread(req, res);
    return;
  }
  const chatMatch = /^\/api\/chat\/threads\/([0-9a-fA-F-]{36})\/messages$/.exec(pathname);
  if (chatMatch && method === 'POST') {
    await postChatMessage(req, res, chatMatch[1]);
    return;
  }
  throw new HttpError(404, 'NOT_FOUND', 'Not found.');
}

/* ---------- Shared helpers ---------- */

function currentUser(req, db) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies.wd_session;
  if (!token) return null;
  const row = db
    .prepare('select u.id, u.phone, u.name from sessions s join users u on u.id = s.user_id where s.token_hash = ? and s.expires_at > ?')
    .get(hashToken(token), Date.now());
  return row || null;
}

function requireUser(req, db) {
  const user = currentUser(req, db);
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Log in to continue.');
  return user;
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function intParam(raw, name, def, min, max) {
  if (raw === null || raw === '') return def;
  if (!/^\d+$/.test(raw)) throw new HttpError(400, 'INVALID_QUERY', name + ' must be a number.');
  const n = Number(raw);
  if (n < min) throw new HttpError(400, 'INVALID_QUERY', name + ' must be at least ' + min + '.');
  if (n > max) throw new HttpError(400, 'INVALID_QUERY', name + ' must be at most ' + max + '.');
  return n;
}

/* ---------- Vendors ---------- */

function listVendors(ctx, res) {
  const sp = ctx.url.searchParams;
  const category = (sp.get('category') || '').trim();
  const city = (sp.get('city') || '').trim().slice(0, 60);
  const q = (sp.get('q') || '').trim().slice(0, 100);
  if (category && !CATEGORIES.includes(category)) {
    throw new HttpError(400, 'INVALID_CATEGORY', 'Pick a valid vendor category.');
  }
  const page = intParam(sp.get('page'), 'page', 1, 1, 10000);
  const limit = intParam(sp.get('limit'), 'limit', 12, 1, 50);

  const where = ['is_active = 1'];
  const params = [];
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  if (city) {
    where.push('city = ?');
    params.push(city);
  }
  /* Each word must match the name, category, city or price. Max 6 words. */
  const words = q.split(/\s+/).filter(Boolean).slice(0, 6);
  for (const word of words) {
    const pattern = '%' + escapeLike(word) + '%';
    where.push("(name LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR city LIKE ? ESCAPE '\\' OR CAST(price AS TEXT) LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern, pattern, pattern);
  }

  const db = getDb();
  const whereSql = where.join(' AND ');
  const total = Number(db.prepare('select count(*) as n from vendors where ' + whereSql).get(...params).n);
  const rows = db
    .prepare(
      'select slug, name, category, city, price, unit, rating_avg, review_count from vendors where ' +
        whereSql +
        ' order by rating_avg desc, review_count desc, id asc limit ? offset ?'
    )
    .all(...params, limit, (page - 1) * limit);

  sendJson(res, 200, {
    items: rows.map((v) => ({
      slug: v.slug,
      name: v.name,
      category: v.category,
      city: v.city,
      price: Number(v.price),
      unit: v.unit,
      rating: Number(v.rating_avg),
      reviews: Number(v.review_count),
    })),
    total,
    page,
    limit,
  });
}

/* ---------- Auth (phone OTP) ---------- */

function smsReadyOrThrow() {
  if (sms.isDevSms() && config.nodeEnv === 'production') {
    throw new HttpError(503, 'SMS_NOT_CONFIGURED', 'SMS is not set up.');
  }
}

async function sendOtp(req, res) {
  smsReadyOrThrow();
  const body = await readJson(req);
  const phone = normalizePhone(body.phone);
  if (!phone) throw new HttpError(400, 'INVALID_PHONE', 'Enter a 10 digit mobile number.');

  const ip = getClientIp(req);
  const ipLimit = rateLimit('otp:ip:' + ip, 10, 60 * 60 * 1000);
  if (!ipLimit.ok) throw tooMany(ipLimit.retryAfterSec, 'Too many codes requested from this network. Try again later.');
  const phoneLimit = rateLimit('otp:phone:' + phone, 3, 10 * 60 * 1000);
  if (!phoneLimit.ok) throw tooMany(phoneLimit.retryAfterSec, 'Too many codes for this number. Try again later.');

  const db = getDb();
  const now = Date.now();
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  db.prepare('update otp_codes set consumed_at = ? where phone = ? and consumed_at is null').run(now, phone);
  db.prepare('insert into otp_codes (phone, code_hash, expires_at) values (?, ?, ?)').run(
    phone,
    hashCode(code, phone),
    now + 5 * 60 * 1000
  );

  try {
    await sms.sendOtp(phone, code);
  } catch (err) {
    console.error('[api] sms otp failed:', err && err.message);
    throw new HttpError(502, 'SMS_FAILED', 'We could not send the code. Try again in a minute.');
  }

  const data = { expiresIn: 300 };
  /* Dev only, when no SMS gateway is set and NODE_ENV is not production. */
  if (sms.isDevSms()) data.devCode = code;
  sendJson(res, 200, data);
}

async function verifyOtp(req, res) {
  const body = await readJson(req);
  const phone = normalizePhone(body.phone);
  if (!phone) throw new HttpError(400, 'INVALID_PHONE', 'Enter a 10 digit mobile number.');
  const code = typeof body.code === 'string' || typeof body.code === 'number' ? String(body.code).trim() : '';
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'INVALID_CODE', 'Enter the 6 digit code.');

  const ip = getClientIp(req);
  const ipLimit = rateLimit('verify:ip:' + ip, 30, 10 * 60 * 1000);
  if (!ipLimit.ok) throw tooMany(ipLimit.retryAfterSec, 'Too many attempts. Try again later.');

  const db = getDb();
  const now = Date.now();
  const row = db.prepare('select * from otp_codes where phone = ? order by id desc limit 1').get(phone);
  const invalid = new HttpError(400, 'INVALID_CODE', 'That code is wrong or expired. Ask for a new code.');
  if (!row || row.consumed_at || Number(row.expires_at) <= now || Number(row.attempts) >= 5) throw invalid;
  if (!safeEqual(row.code_hash, hashCode(code, phone))) {
    db.prepare('update otp_codes set attempts = attempts + 1 where id = ?').run(row.id);
    throw invalid;
  }
  db.prepare('update otp_codes set consumed_at = ? where id = ?').run(now, row.id);

  let user = db.prepare('select id, phone, name from users where phone = ?').get(phone);
  if (!user) {
    const r = db.prepare('insert into users (phone) values (?)').run(phone);
    user = db.prepare('select id, phone, name from users where id = ?').get(r.lastInsertRowid);
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('insert into sessions (user_id, token_hash, expires_at) values (?, ?, ?)').run(
    user.id,
    hashToken(token),
    now + SESSION_MS
  );
  const secure =
    config.nodeEnv === 'production' || req.headers['x-forwarded-proto'] === 'https' || config.cookieSameSite === 'None';
  res.setHeader('Set-Cookie', buildCookie('wd_session', token, { maxAge: SESSION_MS / 1000, secure, sameSite: config.cookieSameSite }));
  sendJson(res, 200, { user: publicUser(user) });
}

function sendMe(req, res) {
  /* Guests get 200 with a null user, so the page load does not log a 401 error. Other routes still use 401. */
  const user = currentUser(req, getDb());
  sendJson(res, 200, { user: user ? publicUser(user) : null });
}

function logout(req, res) {
  const db = getDb();
  const cookies = parseCookies(req.headers.cookie || '');
  if (cookies.wd_session) {
    db.prepare('delete from sessions where token_hash = ?').run(hashToken(cookies.wd_session));
  }
  const secure =
    config.nodeEnv === 'production' || req.headers['x-forwarded-proto'] === 'https' || config.cookieSameSite === 'None';
  res.setHeader('Set-Cookie', buildCookie('wd_session', '', { maxAge: 0, secure, sameSite: config.cookieSameSite }));
  sendJson(res, 200, { ok: true });
}

/* ---------- Reviews ---------- */

async function createReview(req, res) {
  const db = getDb();
  const user = requireUser(req, db);
  const body = await readJson(req);
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  if (text.length < 20 || text.length > 1000) {
    throw new HttpError(400, 'INVALID_REVIEW', 'Write between 20 and 1000 characters.');
  }
  const now = Date.now();
  const count = Number(
    db.prepare('select count(*) as n from reviews where user_id = ? and created_at > ?').get(user.id, now - DAY_MS).n
  );
  if (count >= 3) throw tooMany(Math.ceil(DAY_MS / 1000), 'You can post up to 3 reviews a day.');
  const r = db.prepare('insert into reviews (user_id, body, status) values (?, ?, ?)').run(user.id, text, 'pending');
  sendJson(res, 201, { id: Number(r.lastInsertRowid), status: 'pending' });
}

async function moderateReview(req, res, id) {
  if (!config.adminKey) throw new HttpError(503, 'ADMIN_DISABLED', 'Admin actions are not set up.');
  const key = req.headers['x-admin-key'];
  if (typeof key !== 'string' || !safeEqual(key, config.adminKey)) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Wrong admin key.');
  }
  const body = await readJson(req);
  const status = body.status;
  if (status !== 'approved' && status !== 'rejected') {
    throw new HttpError(400, 'INVALID_STATUS', 'Status must be approved or rejected.');
  }
  const r = getDb().prepare('update reviews set status = ? where id = ?').run(status, id);
  if (Number(r.changes) === 0) throw new HttpError(404, 'NOT_FOUND', 'Review not found.');
  sendJson(res, 200, { id, status });
}

/* ---------- App download link ---------- */

async function sendAppLink(req, res) {
  smsReadyOrThrow();
  const body = await readJson(req);
  const phone = normalizePhone(body.phone);
  if (!phone) throw new HttpError(400, 'INVALID_PHONE', 'Enter a 10 digit mobile number.');

  const ip = getClientIp(req);
  const ipLimit = rateLimit('applink:ip:' + ip, 5, 60 * 60 * 1000);
  if (!ipLimit.ok) throw tooMany(ipLimit.retryAfterSec, 'Too many link requests from this network. Try again later.');
  const phoneLimit = rateLimit('applink:phone:' + phone, 1, 5 * 60 * 1000);
  if (!phoneLimit.ok) throw tooMany(phoneLimit.retryAfterSec, 'We just sent a link to this number. Wait a few minutes.');

  try {
    await sms.sendAppLink(phone, config.appDownloadUrl);
  } catch (err) {
    console.error('[api] sms app link failed:', err && err.message);
    throw new HttpError(502, 'SMS_FAILED', 'We could not send the link. Try again in a minute.');
  }
  getDb().prepare('insert into app_link_requests (phone) values (?)').run(phone);
  const data = { sent: true };
  if (sms.isDevSms()) data.dev = true;
  sendJson(res, 200, data);
}

/* ---------- Dost AI chat ---------- */

function createThread(req, res) {
  const db = getDb();
  const user = currentUser(req, db);
  const id = crypto.randomUUID();
  if (user) {
    db.prepare('insert into chat_threads (id, user_id) values (?, ?)').run(id, user.id);
    sendJson(res, 201, { threadId: id });
    return;
  }
  const guestToken = crypto.randomBytes(24).toString('hex');
  db.prepare('insert into chat_threads (id, guest_token_hash) values (?, ?)').run(id, hashToken(guestToken));
  sendJson(res, 201, { threadId: id, guestToken });
}

async function postChatMessage(req, res, threadId) {
  const db = getDb();
  const thread = db.prepare('select * from chat_threads where id = ?').get(threadId);
  if (!thread) throw new HttpError(404, 'NOT_FOUND', 'Chat not found. Start a new chat.');

  const user = currentUser(req, db);
  let allowed = false;
  if (thread.user_id !== null && thread.user_id !== undefined) {
    allowed = !!user && Number(user.id) === Number(thread.user_id);
  } else {
    const guest = req.headers['x-guest-token'];
    allowed = typeof guest === 'string' && guest.length > 0 && safeEqual(hashToken(guest), thread.guest_token_hash || '');
  }
  if (!allowed) throw new HttpError(403, 'FORBIDDEN', 'You cannot use this chat.');

  const body = await readJson(req);
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length < 1 || message.length > 500) {
    throw new HttpError(400, 'INVALID_MESSAGE', 'Write a message of 1 to 500 characters.');
  }

  const ip = getClientIp(req);
  const limitKey = user ? 'chat:user:' + user.id : 'chat:ip:' + ip;
  const limit = rateLimit(limitKey, 20, 10 * 60 * 1000);
  if (!limit.ok) throw tooMany(limit.retryAfterSec, 'Too many messages. Wait a few minutes.');

  const msgCount = Number(db.prepare('select count(*) as n from chat_messages where thread_id = ?').get(threadId).n);
  if (msgCount >= 100) throw new HttpError(429, 'THREAD_FULL', 'This chat is full. Start a new chat.');

  const history = db
    .prepare('select role, content from chat_messages where thread_id = ? order by id desc limit 10')
    .all(threadId)
    .reverse()
    .map((r) => ({ role: r.role, content: r.content }));

  const result = await chatReply(history, message);
  const now = Date.now();
  const insert = db.prepare('insert into chat_messages (thread_id, role, content, created_at) values (?, ?, ?, ?)');
  insert.run(threadId, 'user', message, now);
  insert.run(threadId, 'assistant', result.reply, now);
  sendJson(res, 200, { reply: result.reply, fallback: !!result.fallback });
}
