const { makeCookie, same, vps } = require('./_auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { DASH_USER, DASH_PASS } = process.env;
  if (!DASH_USER || !DASH_PASS) return res.status(500).json({ error: 'Login not set up yet' });
  const { pass = '' } = req.body || {};
  const user = String((req.body || {}).user || '').trim().toLowerCase();

  // The owner (username and password set in Vercel)
  if (same(user, DASH_USER.trim().toLowerCase()) & same(pass, DASH_PASS)) {
    res.setHeader('Set-Cookie', makeCookie(DASH_USER.trim().toLowerCase(), 'owner'));
    return res.status(200).json({ ok: true });
  }
  // Admins added in the portal, checked on the Pod Bites server
  if (user && pass && user !== DASH_USER.trim().toLowerCase()) {
    try {
      const r = await fetch(vps('auth'), { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user, pass }), signal: AbortSignal.timeout(8000) });
      if ((await r.json()).ok === true) {
        res.setHeader('Set-Cookie', makeCookie(user, 'admin'));
        return res.status(200).json({ ok: true });
      }
    } catch { /* treated as a failed login */ }
  }
  await new Promise(r => setTimeout(r, 1000)); // slow down guessing
  res.status(401).json({ error: 'Wrong username or password' });
};
