// Builds site/data/ledger.json: every post, every channel, its status and link, from the post records and a read-metrics
// JSON (Buffer's own status and links). Usage: node tools/build-ledger.mjs <metrics.json>
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
const m = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const extra = JSON.parse(readFileSync('tools/ledger-extra.json', 'utf8'));
const live = {};
for (const p of m.posts || []) if (!p.channel.endsWith('(draft)')) live[`${p.id}|${p.channel}`] = p;
const posts = [];
for (const id of readdirSync('site/posts').sort()) {
  const f = `site/posts/${id}/post.json`; if (!existsSync(f)) continue;
  const p = JSON.parse(readFileSync(f, 'utf8'));
  const chans = [...new Set([...(p.channels || ['instagram']), ...Object.keys((p.published && p.published.channels) || {})])];
  const rows = chans.map((c) => {
    const rec = ((p.published && p.published.channels) || {})[c] || null;
    const b = live[`${id}|${c}`];
    let status = rec ? (rec.scheduled_for ? 'scheduled' : 'sent') : (p.hold ? 'held' : (p.drafts && p.drafts.channels && p.drafts.channels[c] ? 'drafted' : 'not yet'));
    if (b && b.status) status = b.status === 'error' ? 'refused' : b.status;
    return { channel: c, status, url: (b && b.link) || (rec && rec.url) || null, at: (b && b.sent_at) || (rec && (rec.sent_at || rec.scheduled_for)) || null, reason: b && b.publish_error ? b.publish_error.message : null };
  });
  const src = String(p.source || '');
  posts.push({ id, film: p.film || null, cut: p.cut || (p.kind === 'reel' ? 'vertical' : null), version: p.version || null, kind: p.kind, title: (p.youtube && p.youtube.title) || String(p.caption || (p.captions && p.captions.instagram) || '').split('\n')[0].slice(0, 100), sha256: (src.match(/[0-9a-f]{64}/g) || []), captions: 'site/posts/' + id + '/post.json (captions, caption)', previous_sends: (p.previous_sends || []).length, ...(extra.films[id] || {}), channels: rows });
}
// SG/Send share ids (word-word-1234) are decryption keys: never publish one.
const SHARE_ID = /\b[a-z]{3,8}-[a-z]{3,8}-\d{4}\b/;
writeFileSync('site/data/ledger.json', (s => { if (SHARE_ID.test(s.replace(/\d{4}-\d{2}-\d{2}/g, ''))) throw new Error('an SG/Send share id would be published'); return s; })(JSON.stringify({ about: 'Publishing ledger kept by instagram.c (Distribution). Source of truth for where every film is published.', read_at: m.read_at, channels: extra.channels, posts, to_record: extra.to_record, to_record_note: extra.to_record_note, waiting_on_hosting: extra.waiting_on_hosting, not_for_posting: extra.not_for_posting }, null, 1) + '\n'));
console.log(`ledger: ${posts.length} posts`);
