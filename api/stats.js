const { session, stillAdmin, clearCookie } = require('./_auth');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const me = session(req);
  if (!me) return res.status(401).json({ error: 'Not logged in' });
  if (!process.env.VPS_API) return res.status(500).json({ error: 'VPS_API not set' });
  try {
    const r = await fetch(process.env.VPS_API, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`server replied ${r.status}`);
    const d = await r.json();
    if (me.role !== 'owner') {
      if (!(d.admins || []).some(a => a.user === me.user)) {
        res.setHeader('Set-Cookie', clearCookie);
        return res.status(401).json({ error: 'Your access has been removed' });
      }
      delete d.admins; // only the owner manages admins
    }
    d.me = me;
    res.status(200).json(d);
  } catch (e) {
    res.status(502).json({ error: `Can't reach the Pod Bites server (${e.message})` });
  }
};
