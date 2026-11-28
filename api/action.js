const { loggedIn } = require('./_auth');

// Portal buttons (post next, skip, retry, post now), passed privately to the Pod Bites server
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!loggedIn(req)) return res.status(401).json({ error: 'Not logged in' });
  const { action, id } = req.body || {};
  if (!['pin', 'unpin', 'skip', 'unskip', 'retry', 'postnow'].includes(action)) {
    return res.status(400).json({ error: 'Unknown action' });
  }
  try {
    const r = await fetch(process.env.VPS_API.replace(/\/api\/([^/]+)\/?$/, '/act/$1'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id }), signal: AbortSignal.timeout(10000),
    });
    res.status(r.status).json(await r.json());
  } catch (e) {
    res.status(502).json({ error: `Can't reach the Pod Bites server (${e.message})` });
  }
};
