/* Config: reads server/.env and process.env. Env vars already set win over the file. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const SERVER_DIR = path.resolve(here, '..');
export const ROOT_DIR = path.resolve(SERVER_DIR, '..');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(process.env.ENV_FILE || path.join(SERVER_DIR, '.env'));

const nodeEnv = process.env.NODE_ENV || 'development';

let sessionSecret = process.env.SESSION_SECRET || '';
if (!sessionSecret) {
  if (nodeEnv === 'production') throw new Error('SESSION_SECRET is required in production.');
  sessionSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[config] SESSION_SECRET is not set. Using a temporary secret for this run.');
}

const sameSiteRaw = (process.env.COOKIE_SAMESITE || 'Lax').toLowerCase();

const portRaw = Number(process.env.PORT);

export const config = {
  /* PORT=0 (some runners set it) means "not set": use the default. */
  port: Number.isInteger(portRaw) && portRaw > 0 ? portRaw : 8787,
  host: process.env.HOST || '127.0.0.1',
  nodeEnv,
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databasePath: path.resolve(ROOT_DIR, process.env.DATABASE_PATH || 'server/data/weddingdost.db'),
  sessionSecret,
  adminKey: process.env.ADMIN_KEY || '',
  cookieSameSite: sameSiteRaw === 'none' ? 'None' : sameSiteRaw === 'strict' ? 'Strict' : 'Lax',
  arkApiKey: process.env.ARK_API_KEY || '',
  arkModel: process.env.ARK_MODEL || 'seed-2-0-lite-260228',
  arkBaseUrl: (process.env.ARK_BASE_URL || 'https://ark.ap-southeast.bytepluses.com/api/v3').replace(/\/+$/, ''),
  msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
  msg91OtpTemplateId: process.env.MSG91_OTP_TEMPLATE_ID || '',
  msg91AppLinkTemplateId: process.env.MSG91_APP_LINK_TEMPLATE_ID || '',
  appDownloadUrl: process.env.APP_DOWNLOAD_URL || 'https://weddingdost.com/app',
};
