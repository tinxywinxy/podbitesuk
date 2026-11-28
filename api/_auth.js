// Shared login helpers for the Pod Bites dashboard (files starting with _ are not public routes)
const crypto = require('crypto');

const secret = () =>
  crypto.createHash('sha256').update(`${process.env.DASH_PASS || ''}|${process.env.VPS_API || ''}`).digest();
const sign = (user, role, exp) => crypto.createHmac('sha256', secret()).update(`${user}.${role}.${exp}`).digest('hex');
const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
// The VPS address for a private route, e.g. vps('auth') -> http://.../auth/<key>
const vps = route => (process.env.VPS_API || '').replace(/\/api\/([^/]+)\/?$/, `/${route}/$1`);

// role: 'owner' (the login set in Vercel) or 'admin' (added in the portal)
function makeCookie(user, role) {
  const exp = Date.now() + 7 * 864e5; // stay logged in for 7 days
  const token = `${Buffer.from(user).toString('base64url')}.${role}.${exp}.${sign(user, role, exp)}`;
  return `pb_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 86400}`;
}

// Returns { user, role } or null
function session(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)pb_session=([^;]+)/);
  if (!m) return null;
  const [u, role, exp, sig] = m[1].split('.');
  if (!u || !role || !exp || !sig || Number(exp) < Date.now()) return null;
  const user = Buffer.from(u, 'base64url').toString();
  return same(sig, sign(user, role, exp)) ? { user, role } : null;
}

// An admin who has been removed is logged out straight away
async function stillAdmin(user) {
  try {
    const r = await fetch(vps('auth'), { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user }), signal: AbortSignal.timeout(8000) });
    return (await r.json()).ok === true;
  } catch { return false; }
}

const clearCookie = 'pb_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
const loggedIn = req => !!session(req);

module.exports = { makeCookie, session, loggedIn, stillAdmin, same, vps, clearCookie };
