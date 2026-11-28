const { loggedIn } = require('./_auth');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!loggedIn(req)) return res.status(401).json({ error: 'Not logged in' });
  if (!process.env.VPS_API) return res.status(500).json({ error: 'VPS_API not set' });
  try {
    const r = await fetch(process.env.VPS_API, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`server replied ${r.status}`);
    res.status(200).json(await r.json());
  } catch (e) {
    res.status(502).json({ error: `Can't reach the Pod Bites server (${e.message})` });
  }
};
