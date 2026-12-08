import crypto from 'node:crypto';

function projectId() {
  const raw = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '';
  return String(raw).trim().replace(/^['"]|['"]$/g, '');
}

export function clientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  const first = String(Array.isArray(forwarded) ? forwarded[0] : forwarded || '').split(',')[0].trim();
  return first || req.headers?.['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

// Salted so the stored value cannot be turned back into an address by hashing every IPv4.
export function hashIp(ip) {
  const salt = process.env.FEEDBACK_IP_SALT || projectId() || 'roleberry';
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}
