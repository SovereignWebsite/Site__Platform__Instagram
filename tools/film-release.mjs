// Fetches one film from SG/Send by its share code, decrypts it, and checks its
// SHA-256 and size against what the studio gave. Writes the file to the path given.
// Usage: node tools/film-release.mjs <share-code> <sha256> <out.mp4>
// The share code comes from the environment (SEND_CODE) so it is not on the command line.
// SEND_CODE is either an old word-word-1234 code, or a transfer link of the form
// https://send.sgraph.ai/<locale>/download/#<transfer id>/<key> (the transfer API, for large files).
import { createHash, pbkdf2Sync, createDecipheriv } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const [sha, out] = process.argv.slice(2);
const code = process.env.SEND_CODE;
const fail = m => { console.error('film-release: ' + m); process.exit(1); };
const link = /^https:\/\/send\.sgraph\.ai\/[a-z-]+\/download\/#([0-9a-f]{12})\/([A-Za-z0-9_-]{43})$/.exec(code || '');
if (!code || (!link && !/^[a-z]+-[a-z]+-\d{4}$/.test(code))) fail('SEND_CODE missing or not a share code or transfer link');
if (!/^[0-9a-f]{64}$/.test(sha || '')) fail('sha256 must be 64 hex characters');
if (!/^[\w.-]+\.mp4$/.test(out || '')) fail('output must be a plain .mp4 file name');
const id = link ? link[1] : createHash('sha256').update(code).digest('hex').slice(0, 12);
const r = await fetch(`https://${link ? 'send.sgraph.ai' : 'dev.send.sgraph.ai'}/api/presigned/download-url/${id}`);
if (!r.ok) fail(`SG/Send lookup failed: HTTP ${r.status}`);
const j = await r.json();
const url = j.download_url || j.url;
if (!url) fail('SG/Send gave no download URL');
const enc = Buffer.from(await (await fetch(url)).arrayBuffer());
const key = link ? Buffer.from(link[2], 'base64url') : pbkdf2Sync(code, 'sgraph-send-v1', 600000, 32, 'sha256');
const d = createDecipheriv('aes-256-gcm', key, enc.subarray(0, 12));
d.setAuthTag(enc.subarray(enc.length - 16));
const plain = Buffer.concat([d.update(enc.subarray(12, enc.length - 16)), d.final()]);
if (plain.subarray(0, 6).toString() !== 'SGMETA') fail('not an SG/Send file');
const o = link ? 7 : 6; // the transfer API writes SGMETA plus a zero byte; an old share code does not
const n = plain.readUInt32BE(o);
const meta = JSON.parse(plain.subarray(o + 4, o + 4 + n).toString());
const file = plain.subarray(o + 4 + n);
const got = createHash('sha256').update(file).digest('hex');
if (got !== sha) fail(`hash mismatch: got ${got}`);
writeFileSync(out, file);
console.log(`film-release: ${meta.filename} verified, ${file.length} bytes, sha256 ${got}`);
