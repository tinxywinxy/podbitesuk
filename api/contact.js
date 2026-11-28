// "Clip my show" form: sends the request straight to the owner's phone (ntfy)
const hits = new Map(); // best-effort limit: 5 forms per IP per hour
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const b = req.body || {};
  if (b.website) return res.status(200).json({ ok: true }); // bots fill the hidden field
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= 5) return res.status(429).json({ error: 'Too many messages, please try again later' });
  hits.set(ip, [...list, now]);

  const type = ['clip', 'remove', 'other'].includes(b.type) ? b.type : 'other';
  const name = clean(b.name, 80), email = clean(b.email, 120);
  if (!name) return res.status(400).json({ error: 'Please add your name' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please add a valid email' });

  const lines = [`From: ${name} <${email}>`];
  if (type === 'clip') {
    if (!clean(b.show, 100) && !clean(b.link, 300)) return res.status(400).json({ error: 'Tell us the show name or a link' });
    lines.push(`Type: ${clean(b.kind, 30) || 'Podcast'}`, `Show: ${clean(b.show, 100) || '-'}`, `Link: ${clean(b.link, 300) || '-'}`);
    if (b.often) lines.push(`Posts: ${clean(b.often, 40)}`);
  }
  if (type === 'remove') {
    if (!clean(b.clipLink, 300)) return res.status(400).json({ error: 'Paste a link to the clip' });
    lines.push(`Clip: ${clean(b.clipLink, 300)}`);
  }
  if (type !== 'other') lines.push(b.own ? 'Confirmed they own it / speak for it' : 'Did NOT confirm ownership');
  const msg = clean(b.msg, 2000);
  if (type === 'other' && !msg) return res.status(400).json({ error: 'Please write a message' });
  if (msg) lines.push('', msg);

  const topic = process.env.NTFY_TOPIC;
  if (!topic) return res.status(500).json({ error: "The form isn't set up yet" });
  const title = { clip: 'New clip request', remove: 'Clip removal request', other: 'New website message' }[type];
  const subject = encodeURIComponent(type === 'remove' ? 'Your Pod Bites removal request' : 'Pod Bites');
  try {
    const r = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: 'POST', body: lines.join('\n'), signal: AbortSignal.timeout(8000),
      headers: { Title: `${title}: ${name}`.replace(/[^\x20-\x7e]/g, ''), Priority: type === 'remove' ? 'high' : 'default',
        Tags: type === 'remove' ? 'warning' : 'envelope', Click: `mailto:${email}?subject=${subject}` },
    });
    if (!r.ok) throw new Error(String(r.status));
    res.status(200).json({ ok: true });
  } catch {
    res.status(502).json({ error: "Couldn't send right now" });
  }
};
