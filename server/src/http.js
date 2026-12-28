/* Small HTTP helpers: errors, JSON responses, body parsing, cookies, client IP. */

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSec = 0;
  }
}

export function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

export function readJson(req, limit = 10 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Your request is too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (size === 0) return resolve({});
      let data;
      try {
        data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return reject(new HttpError(400, 'INVALID_JSON', 'Send valid JSON.'));
      }
      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        return reject(new HttpError(400, 'INVALID_JSON', 'Send a JSON object.'));
      }
      resolve(data);
    });
    req.on('error', (err) => reject(err));
  });
}

export function parseCookies(header) {
  const out = {};
  if (typeof header !== 'string') return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    const key = part.slice(0, i).trim();
    if (!key) continue;
    let val = part.slice(i + 1).trim();
    try {
      val = decodeURIComponent(val);
    } catch {
      /* keep the raw value */
    }
    out[key] = val;
  }
  return out;
}

export function buildCookie(name, value, opts = {}) {
  const parts = [name + '=' + encodeURIComponent(value), 'Path=' + (opts.path || '/')];
  if (typeof opts.maxAge === 'number') parts.push('Max-Age=' + Math.floor(opts.maxAge));
  if (opts.httpOnly !== false) parts.push('HttpOnly');
  parts.push('SameSite=' + (opts.sameSite || 'Lax'));
  if (opts.secure) parts.push('Secure');
  return parts.join('; ');
}

export function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  const addr = (req.socket && req.socket.remoteAddress) || 'unknown';
  return addr.replace(/^::ffff:/, '');
}

export function maskPhone(phone) {
  return '+91 ' + phone.slice(0, 2) + '\u2022\u2022\u2022 \u2022\u2022' + phone.slice(-3);
}
