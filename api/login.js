const { makeCookie, same } = require('./_auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { DASH_USER, DASH_PASS } = process.env;
  if (!DASH_USER || !DASH_PASS) return res.status(500).json({ error: 'Login not set up yet' });
  const { user = '', pass = '' } = req.body || {};
  const ok = same(user.trim().toLowerCase(), DASH_USER.trim().toLowerCase()) & same(pass, DASH_PASS);
  if (!ok) {
    await new Promise(r => setTimeout(r, 1000)); // slow down guessing
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  res.setHeader('Set-Cookie', makeCookie(DASH_USER));
  res.status(200).json({ ok: true });
};
