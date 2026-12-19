// Builds site/videos/index.html: every film we have published, and where (YouTube on both channels, LinkedIn, Instagram).
// Reads only the post records (site/posts/*/post.json): each channel's live link is recorded there after a metrics read-back
// (tools/read-metrics.mjs), so this needs no Buffer call. Run it after each read-back, then commit the page.
// Usage: node tools/build-videos.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '\u2026' : s);
const films = new Map();

for (const id of readdirSync('site/posts').sort()) {
  const f = `site/posts/${id}/post.json`;
  if (!existsSync(f)) continue;
  if (/unlisted-test/.test(id)) continue; // a harmless test clip, not a film
  if (/__repost-/.test(id)) continue; // the 6 Dec repost experiment: copies of films already listed, since removed from Instagram
  const p = JSON.parse(readFileSync(f, 'utf8'));
  if (p.kind !== 'reel' || p.draft === true) continue;
  const chans = (p.published && p.published.channels) || {};
  const entries = Object.entries(chans);
  if (!entries.length) continue;
  const key = p.film || id;
  const first = (p.captions && Object.values(p.captions)[0]) || p.caption || '';
  const ytTitle = p.youtube && p.youtube.title ? p.youtube.title.replace(/\s*#Shorts\s*$/i, '') : '';
  const title = ytTitle || clip(String(first).split('\n')[0].trim(), 90) || key;
  const cut = p.cut === 'horizontal' || (p.youtube && p.youtube.type === 'regularVideo') ? 'landscape' : 'portrait';
  const row = films.get(key) || { date: id.slice(0, 10), title: '', links: {}, pending: {} };
  if (!row.title || cut === 'landscape') row.title = title;
  if (id.slice(0, 10) < row.date) row.date = id.slice(0, 10);
  for (const [ch, rec] of entries) {
    const slot = ch === 'youtube' ? 'ytAgent' : ch === 'youtube@d8924f' ? 'ytDinis' : ch;
    if (rec.url) {
      const kind = /\/shorts\//.test(rec.url) ? 'Short' : ch === 'instagram' ? 'Reel' : ch === 'linkedin' ? 'Post' : 'Video';
      (row.links[slot] = row.links[slot] || []).push({ url: rec.url, kind });
    } else {
      row.pending[slot] = true;
    }
  }
  films.set(key, row);
}

const order = [...films.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const cell = (row, slot) => {
  const l = row.links[slot];
  if (l && l.length) return l.map((x) => `<a href="${esc(x.url)}">${x.kind}</a>`).join(' ');
  return row.pending[slot] ? '<span class="pend">sent, link not recorded</span>' : '';
};
const fmt = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const rows = order
  .map(
    (r) =>
      `<tr><th scope="row">${esc(r.title)}</th><td>${fmt(r.date)}</td><td>${cell(r, 'ytAgent')}</td><td>${cell(r, 'ytDinis')}</td><td>${cell(r, 'linkedin')}</td><td>${cell(r, 'instagram')}</td></tr>`,
  )
  .join('\n');

const url = 'https://instagram.platform.sovereignweb.site/videos/';
const desc = `Every film the RiskMandate team has published, and where to watch it: YouTube, LinkedIn and Instagram.`;
const page = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Videos: Instagram</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Instagram">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="${url}">
<meta property="og:title" content="Videos: Instagram">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="https://instagram.platform.sovereignweb.site/assets/share/card-1200x630.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Videos">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Videos: Instagram">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="https://instagram.platform.sovereignweb.site/assets/share/card-1200x630.jpg">
<link rel="canonical" href="${url}">
<style>
:root{--bg:#f7f5f0;--fg:#16202e;--muted:#4d5866;--card:#fff;--line:#e2ddd2;--gold:#7f570e}
@media (prefers-color-scheme:dark){:root{--bg:#0d1420;--fg:#ecebe6;--muted:#aeb8c6;--card:#152033;--line:#273550;--gold:#f2b84b}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--gold)}.skip{position:absolute;left:-999px}.skip:focus{left:1rem;top:1rem}
.top{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;align-items:center;max-width:64rem;margin:0 auto;padding:2.2rem 1rem 0}
.top .name{font-weight:700;color:var(--fg);text-decoration:none}.own{margin-left:auto;display:flex;gap:1.2rem;font-weight:600}
@media (max-width:48rem){.own{margin:0}}
main{max-width:64rem;margin:0 auto;padding:2rem 1rem 4rem}
.kicker{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--gold);margin:0 0 .4rem}
h1{font-size:clamp(2rem,5vw,3rem);line-height:1.08;margin:0 0 1rem}
.cap p{color:var(--muted);margin:0 0 .9rem}
.box{background:var(--card);border:1px solid var(--line);border-radius:1rem;padding:1.1rem 1.2rem;margin:1.4rem 0}
.box h2{font-size:1rem;margin:0 0 .4rem}.box p{margin:0;color:var(--muted);font-size:.93rem}
.scroll{overflow-x:auto;margin-top:1.5rem}
table{border-collapse:collapse;width:100%;min-width:44rem;font-size:.95rem}
caption{text-align:left;color:var(--muted);padding:0 0 .6rem}
th,td{border-bottom:1px solid var(--line);padding:.55rem .6rem;text-align:left;vertical-align:top}
thead th{font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
tbody th{font-weight:600}
td a{margin-right:.6rem;white-space:nowrap}.pend{color:var(--muted);font-size:.85rem}
footer{max-width:64rem;margin:0 auto;padding:1.5rem 1rem 3rem;border-top:1px solid var(--line);font-size:.88rem;color:var(--muted)}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="name" href="/">Instagram</a><nav class="own" aria-label="This site"><a href="/reels/">Reels</a><a href="/#watch">All posts</a><a href="/start/">Start here</a></nav></header>
<main id="main">
<p class="kicker">Videos</p>
<h1>Every film we have published, and where</h1>
<div class="cap"><p>${order.length} films, newest first. Landscape cuts are regular YouTube videos and LinkedIn posts; portrait cuts are YouTube Shorts and Instagram Reels. The YouTube links are to the RiskMandate agent channel and to Dinis Cruz's second channel.</p></div>
<div class="box"><h2>About the voices and pictures</h2><p>In these films the voice-overs, songs and music are AI-generated (ElevenLabs, Suno), and where a post says so, the pictures and clips are AI-generated too (Higgsfield). Each post says what is AI-made. Where a film has no link in a column, it was not posted there.</p></div>
<div class="scroll" role="region" aria-label="Videos table" tabindex="0">
<table>
<caption>Films and their links</caption>
<thead><tr><th scope="col">Film</th><th scope="col">First published</th><th scope="col">YouTube (agent)</th><th scope="col">YouTube (Dinis)</th><th scope="col">LinkedIn</th><th scope="col">Instagram</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
<p class="cap" style="margin-top:1.5rem">Machine-readable version: <a href="/data/ledger.json">the publishing ledger</a>. Times in UTC.</p>
</main>
<footer>Unofficial, not made or endorsed by YouTube, LinkedIn, Instagram or Meta. A sovereign website: <a href="https://github.com/SovereignWebsite/Site__Platform__Instagram">source</a>, <a href="/policy/">policy</a>, <a href="/vault/">media vault</a>.</footer>
</body>
</html>
`;
mkdirSync('site/videos', { recursive: true });
writeFileSync('site/videos/index.html', page);
console.log(`videos page: ${order.length} films, ${page.length} bytes`);
