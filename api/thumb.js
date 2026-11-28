const { loggedIn } = require('./_auth');

// Clip preview images, fetched privately from the Pod Bites server
module.exports = async (req, res) => {
  if (!loggedIn(req)) return res.status(401).end();
  const id = parseInt(req.query.id, 10);
  if (!id || !process.env.VPS_API) return res.status(400).end();
  try {
    const r = await fetch(process.env.VPS_API.replace(/\/api\/([^/]+)\/?$/, `/thumb/$1/${id}`),
                          { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return res.status(404).end();
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.status(502).end();
  }
};
