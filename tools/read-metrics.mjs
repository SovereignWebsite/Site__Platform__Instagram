// Reads, for every post this site sent through Buffer, Buffer's own record: status, public link and metrics
// (counts only: impressions, reactions, comments, shares and the like). No names, no comment text.
// Run by .github/workflows/read-metrics.yml; prints JSON between markers. The key comes from the environment and is never printed.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
const key = process.env.BUFFER_API_KEY;
if (!key) { console.error('BUFFER_API_KEY not set'); process.exit(1); }
// Paced (PACE_MS between calls, default 250) with one retry after 20 s on a rate-limit answer, so a read of every post stays under Buffer's limit.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function gql(query, variables, retry = true) {
  await sleep(Number(process.env.PACE_MS || 250));
  const res = await gql1(query, variables);
  if (retry && !res.ok && /rate|429|too many/i.test(res.error)) { await sleep(20000); return gql(query, variables, false); }
  return res;
}
async function gql1(query, variables) {
  const r = await fetch('https://api.buffer.com', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok && !j.errors, data: j.data, error: (j.errors || []).map((e) => e.message).join('; ') || (r.ok ? '' : `HTTP ${r.status}`) };
}
const out = { read_at: new Date().toISOString().slice(0, 16) + 'Z', posts: [] };
// Buffer rate-limits its API: read posts from the last ONLY_DAYS days (default 60, which covers every post since 22 Nov 2026), newest first, paced as above.
// (Was 10 days; the 4 Dec 2026 read of 149 posts over 10 days met no rate limit. Raised by cl-3.social on Dinis Cruz's word, 6 Dec 2026: read-only stats across all posts.)
const since = new Date(Date.now() - Number(process.env.ONLY_DAYS || 60) * 864e5).toISOString().slice(0, 10);
for (const id of readdirSync('site/posts').sort().reverse().filter((x) => x.slice(0, 10) >= since)) {
  const f = `site/posts/${id}/post.json`;
  if (!existsSync(f)) continue;
  const p = JSON.parse(readFileSync(f, 'utf8'));
  const pub = p.published;
  const chans = { ...(pub ? (pub.channels || { instagram: pub }) : {}) };
  for (const [ch, rec] of Object.entries((p.drafts && p.drafts.channels) || {})) chans[`${ch} (draft)`] = rec;
  for (const [channel, rec] of Object.entries(chans)) {
    if (!rec.buffer_post_id) continue;
    const draft = channel.endsWith('(draft)');
    const q = draft
      ? 'query P($id: PostId!) { post(input: { id: $id }) { id status dueAt channelService text assets { type thumbnail ... on VideoAsset { video { durationMs width height thumbnailOffset } } } metadata { ... on YoutubePostMetadata { title type isAiGenerated privacy } ... on InstagramPostMetadata { type isAiGenerated shouldShareToFeed } } } }'
      : 'query P($id: PostId!) { post(input: { id: $id }) { id status sentAt externalLink error { message supportUrl } metricsUpdatedAt metrics { type name value unit } } }';
    const r = await gql(q, { id: rec.buffer_post_id });
    if (draft) { out.posts.push({ id, channel, buffer: r.ok ? r.data.post : null, error: r.ok ? null : r.error }); continue; }
    const post = r.ok && r.data && r.data.post;
    out.posts.push({ id, channel, buffer_post_id: rec.buffer_post_id, status: post ? post.status : null, publish_error: post && post.error ? post.error : null, sent_at: post ? post.sentAt : null, link: post ? post.externalLink : null, metrics_updated: post ? post.metricsUpdatedAt : null, metrics: post && post.metrics ? Object.fromEntries(post.metrics.map((m) => [m.type, m.value])) : null, error: r.ok ? null : r.error });
  }
}
// Channels (read-only). The log is public, so no channel names or handles: service, an id suffix, type,
// when it was added, its state, and a short hash of its display name (to tell channels apart).
try {
  const { createHash } = await import('node:crypto');
  const orgs = (await gql('query { account { organizations { id } } }')).data.account.organizations;
  out.channels = [];
  for (const o of orgs) {
    const r = await gql('query C($o: OrganizationId!) { channels(input: { organizationId: $o }) { id service type createdAt isDisconnected isLocked isQueuePaused displayName name } }', { o: o.id });
    for (const c of (r.data && r.data.channels) || []) out.channels.push({ service: c.service, id_end: c.id.slice(-6), type: c.type, added: c.createdAt, disconnected: c.isDisconnected, locked: c.isLocked, paused: c.isQueuePaused, name_hash: createHash('sha256').update(String(c.displayName || c.name)).digest('hex').slice(0, 8) });
  }
} catch (e) { out.channels_error = String(e).slice(0, 200); }
// Daily posting limits (read-only): Buffer's own count and network limit per channel, today and the next 6 days.
try {
  const orgs = (await gql('query { account { organizations { id } } }')).data.account.organizations;
  out.limits = [];
  for (const o of orgs) {
    const ch = (await gql('query C($o: OrganizationId!) { channels(input: { organizationId: $o }) { id service } }', { o: o.id })).data.channels;
    for (let d = 0; d < 4; d++) {
      const date = new Date(Date.now() + d * 864e5).toISOString().slice(0, 10) + 'T12:00:00Z';
      const r = await gql('query L($i: DailyPostingLimitsInput!) { dailyPostingLimits(input: $i) { channelId isAtLimit limit scheduled sent } }', { i: { channelIds: ch.map((c) => c.id), date } });
      if (!r.ok) { out.limits.push({ date, error: r.error }); break; }
      for (const l of r.data.dailyPostingLimits) out.limits.push({ date: date.slice(0, 10), service: (ch.find((c) => c.id === l.channelId) || {}).service, limit: l.limit, scheduled: l.scheduled, sent: l.sent, at_limit: l.isAtLimit });
    }
  }
} catch (e) { out.limits_error = String(e).slice(0, 200); }
// Recent posts per channel (read-only): to find a post Buffer created when our call timed out.
// Only id, status, times and the first 60 characters of the public caption.
try {
  const orgs = (await gql('query { account { organizations { id } } }')).data.account.organizations;
  out.recent = [];
  for (const o of orgs) {
    const r = await gql('query R($i: PostsInput!) { posts(input: $i, first: 40) { edges { node { id status channelId channelService createdAt dueAt sentAt text } } } }', { i: { organizationId: o.id, sort: [{ field: 'createdAt', direction: 'desc' }] } });
    if (!r.ok) { out.recent_error = r.error.slice(0, 300); continue; }
    for (const e of r.data.posts.edges) { const n = e.node; out.recent.push({ id: n.id, status: n.status, service: n.channelService, id_end: String(n.channelId).slice(-6), created: n.createdAt, due: n.dueAt, sent: n.sentAt, text: String(n.text || '').slice(0, 60) }); }
  }
} catch (e) { out.recent_error = String(e).slice(0, 200); }
console.log('=== METRICS JSON ===');
console.log(JSON.stringify(out));
console.log('=== END ===');
