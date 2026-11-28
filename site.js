// Pod Bites: shared behaviour for every public page
const COLS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n);

// header: solid on scroll, mobile menu, current page highlighted
const hdr = document.getElementById('hdr');
addEventListener('scroll', () => hdr.classList.toggle('solid', scrollY > 20), { passive: true });
document.getElementById('burger').onclick = () => hdr.classList.toggle('open');
const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
document.querySelectorAll('nav.top a').forEach(a => { if (a.getAttribute('href') === here) a.classList.add('on'); });

// fade sections up as they scroll into view
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
const watch = root => root.querySelectorAll('.reveal:not(.in)').forEach((el, i) => { el.style.transitionDelay = (i % 6) * 70 + 'ms'; io.observe(el); });
watch(document);

// live data from the Pod Bites server (cached for 10 minutes)
let _pub;
const publicData = () => _pub || (_pub = fetch('/api/public').then(r => r.json()).catch(() => ({})));
const FALLBACK_SHOWS = ['The Diary Of A CEO', 'ShxtsnGigs', 'Hop On With Ginge & Lisa', 'Not My Bagg', 'Modern Wisdom', 'Flagrant', 'Jay Shetty', 'Cars & Money', 'Liam Tuffs'];

const thumbUrl = id => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/oar2.jpg`;
const clipCard = c => `<a class="clip reveal" href="https://www.youtube.com/shorts/${encodeURIComponent(c.yt_id)}" target="_blank" rel="noopener">
  <img loading="lazy" alt="" src="${thumbUrl(c.yt_id)}" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${encodeURIComponent(c.yt_id)}/hqdefault.jpg'">
  ${c.views ? `<span class="views">${num(c.views)} views</span>` : ''}<span class="pl"></span>
  <div class="ov"><b>${esc(c.title)}</b><small>${esc(c.show)}</small></div></a>`;

function countTo(el, end, plus) {
  const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 1400);
    el.textContent = num(Math.round(end * (1 - Math.pow(1 - k, 3)))) + (k === 1 && plus ? '+' : '');
    if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
