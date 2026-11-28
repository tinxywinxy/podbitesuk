// Shared login helpers for the Pod Bites dashboard (files starting with _ are not public routes)
const crypto = require('crypto');

const secret = () =>
  crypto.createHash('sha256').update(`${process.env.DASH_PASS || ''}|${process.env.VPS_API || ''}`).digest();
const sign = (user, exp) => crypto.createHmac('sha256', secret()).update(`${user}.${exp}`).digest('hex');
const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

function makeCookie(user) {
  const exp = Date.now() + 7 * 864e5; // stay logged in for 7 days
  const token = `${Buffer.from(user).toString('base64url')}.${exp}.${sign(user, exp)}`;
  return `pb_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 86400}`;
}

function loggedIn(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)pb_session=([^;]+)/);
  if (!m) return false;
  const [u, exp, sig] = m[1].split('.');
  if (!u || !exp || !sig || Number(exp) < Date.now()) return false;
  return same(sig, sign(Buffer.from(u, 'base64url').toString(), exp));
}

module.exports = { makeCookie, loggedIn, same };
