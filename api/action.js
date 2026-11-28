const { session, stillAdmin, clearCookie, vps } = require('./_auth');

// Portal buttons (post next, skip, retry, post now, admins), passed privately to the Pod Bites server
const ANYONE = ['pin', 'unpin', 'skip', 'unskip', 'retry', 'postnow'];
const OWNER_ONLY = ['admin_add', 'admin_remove'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const me = session(req);
  if (!me) return res.status(401).json({ error: 'Not logged in' });
  if (me.role !== 'owner' && !(await stillAdmin(me.user))) {
    res.setHeader('Set-Cookie', clearCookie);
    return res.status(401).json({ error: 'Your access has been removed' });
  }
  const { action, id, user, pass } = req.body || {};
  if (OWNER_ONLY.includes(action)) {
    if (me.role !== 'owner') return res.status(403).json({ ok: false, error: 'Only the owner can manage admins' });
    if (String(user || '').trim().toLowerCase() === (process.env.DASH_USER || '').trim().toLowerCase()) {
      return res.status(400).json({ ok: false, error: "That's the owner login - pick another username" });
    }
  } else if (!ANYONE.includes(action)) {
    return res.status(400).json({ ok: false, error: 'Unknown action' });
  }
  try {
    const r = await fetch(vps('act'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id, user, pass, by: me.user }), signal: AbortSignal.timeout(10000),
    });
    res.status(r.status).json(await r.json());
  } catch (e) {
    res.status(502).json({ ok: false, error: `Can't reach the Pod Bites server (${e.message})` });
  }
};
