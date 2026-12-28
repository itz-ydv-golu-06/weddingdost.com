/* Input checks shared by routes. */

export const CATEGORIES = ['Venues', 'Photographers', 'Makeup', 'Decorators', 'Invitations', 'Mehndi'];

/* Accepts 10 digit Indian mobile numbers. Strips +91, 91 and a leading 0. Returns null when not valid. */
export function normalizePhone(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return digits;
}
