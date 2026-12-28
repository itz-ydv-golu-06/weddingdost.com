/* Token and OTP hashing helpers. Raw tokens and codes are never stored. */
import crypto from 'node:crypto';
import { config } from './config.js';
import { HttpError } from './http.js';

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function hashCode(code, phone) {
  return crypto.createHmac('sha256', config.sessionSecret).update(String(phone) + ':' + String(code)).digest('hex');
}

/* Compares two strings in constant time (hashes first, so lengths can differ). */
export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function publicUser(row) {
  return { id: Number(row.id), phone: row.phone, name: row.name || null };
}

/* 429 error helper. The Retry-After header is set in the main handler. */
export function tooMany(retryAfterSec, message) {
  const err = new HttpError(429, 'RATE_LIMITED', message);
  err.retryAfterSec = retryAfterSec;
  return err;
}
