/* SMS adapter. With MSG91_AUTH_KEY set it sends real SMS. Without it, messages go to a dev outbox and the server console (no SMS is sent). */
import { config } from './config.js';
import { maskPhone } from './http.js';

const outbox = [];

export function isDevSms() {
  return !config.msg91AuthKey;
}

export function getOutbox() {
  return outbox;
}

async function msg91SendOtp(phone, code) {
  if (!config.msg91OtpTemplateId) throw new Error('MSG91_OTP_TEMPLATE_ID is not set');
  const query = new URLSearchParams({
    template_id: config.msg91OtpTemplateId,
    mobile: '91' + phone,
    otp: code,
    otp_expiry: '5',
    otp_length: '6',
  });
  const res = await fetch('https://control.msg91.com/api/v5/otp?' + query.toString(), {
    method: 'POST',
    headers: { authkey: config.msg91AuthKey, 'Content-Type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.type && data.type !== 'success')) {
    throw new Error('MSG91 OTP send failed: ' + (data.message || res.status));
  }
}

async function msg91SendFlow(phone, templateId, vars) {
  const body = { template_id: templateId, recipients: [{ mobiles: '91' + phone, ...vars }] };
  const res = await fetch('https://control.msg91.com/api/v5/flow/', {
    method: 'POST',
    headers: { authkey: config.msg91AuthKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.type && data.type !== 'success')) {
    throw new Error('MSG91 flow send failed: ' + (data.message || res.status));
  }
}

export async function sendOtp(phone, code) {
  if (isDevSms()) {
    outbox.push({ kind: 'otp', phone, code, at: Date.now() });
    console.log('[sms:dev] login code for ' + maskPhone(phone) + ': ' + code);
    return { dev: true };
  }
  await msg91SendOtp(phone, code);
  return { dev: false };
}

export async function sendAppLink(phone, link) {
  if (isDevSms()) {
    outbox.push({ kind: 'app-link', phone, link, at: Date.now() });
    console.log('[sms:dev] app link for ' + maskPhone(phone) + ': ' + link);
    return { dev: true };
  }
  if (!config.msg91AppLinkTemplateId) throw new Error('MSG91_APP_LINK_TEMPLATE_ID is not set');
  /* The MSG91 flow template must have a variable named "link". */
  await msg91SendFlow(phone, config.msg91AppLinkTemplateId, { link });
  return { dev: false };
}
