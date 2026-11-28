// Public, read-only numbers for the homepage: totals, show names and posted Shorts only.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  if (!process.env.VPS_API) return res.status(200).json({});
  try {
    const r = await fetch(process.env.VPS_API, { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    const real = c => c.yt_id && !String(c.yt_id).startsWith('x');
    const pick = c => ({ yt_id: c.yt_id, title: c.title, show: c.show, views: c.views || 0 });
    const seen = new Set(), clips = [];
    for (const c of [...(d.top || []), ...(d.recent || [])]) {
      if (real(c) && !seen.has(c.yt_id) && clips.length < 40) { seen.add(c.yt_id); clips.push(pick(c)); }
    }
    res.status(200).json({
      views: d.tiles?.views || 0,
      posted: d.tiles?.posted || 0,
      shows: (d.shows || []).map(s => s.show).filter(Boolean),
      clips,
    });
  } catch {
    res.status(200).json({});
  }
};
