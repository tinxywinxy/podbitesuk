const { session, vps } = require('./_auth');

// Plays a clip from the Pod Bites server, a few MB at a time
module.exports = async (req, res) => {
  if (!session(req)) return res.status(401).end();
  const id = parseInt(req.query.id, 10);
  if (!id || !process.env.VPS_API) return res.status(400).end();
  try {
    const r = await fetch(`${vps('video')}/${id}`, {
      headers: { Range: req.headers.range || 'bytes=0-' }, signal: AbortSignal.timeout(25000),
    });
    if (r.status !== 206) return res.status(r.status === 416 ? 416 : 404).end();
    for (const h of ['Content-Range', 'Content-Length']) res.setHeader(h, r.headers.get(h));
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.status(206).send(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.status(502).end();
  }
};
