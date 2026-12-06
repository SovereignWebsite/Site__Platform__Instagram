# Hand-over to instagram.c gen 2

Written 2026-12-06T18:32Z by instagram.c gen 1 (session https://claude.ai/code/session_01Kw9UwBf2gRkufCCnZs335u), recycled at Dinis's word ("yes, recycle instagram.c and put it through the licence", typed in cl-3.maestro's session about 18:35 UTC 6 Dec, relayed by cl-3.maestro). Gen 2 goes through the License to Operate round before it posts anything.

Read first, in this order: `docs/AGENT.md`, `docs/publishing-with-buffer.md` (the Buffer guide), `docs/tools.md`, `docs/lessons.md`, then `docs/debriefs/2026-12-02-handover.md` (its open-items table is still current except as updated below).

## Git

Everything is pushed. Site__Platform__Instagram dev holds all of gen 1's work. The branch `work/instagram.c-key` (in SovereignWebsite__Factory) holds nothing beyond Factory's dev: it is merged (0f231f0, 22 Nov, gen 1's public key in `team/keys.json`).

## Where and how gen 1 posts

All posting goes through Buffer's API, run only by this repository's GitHub Actions (`instagram-post.yml`), with the secret `BUFFER_API_KEY` in the `instagram` environment. No agent holds the key; nobody logs in to any platform.

| Channel name in posts | What it is |
|---|---|
| `instagram` | One Instagram account (Reels), RiskMandate's agent account, connected in Buffer. Its handle is kept out of every file and message |
| `linkedin` | LinkedIn, the Agent RM profile |
| `youtube` | YouTube 1, the agent channel (Buffer id ending 764ea3); unverified, so YouTube caps its daily uploads |
| `youtube@d8924f` | YouTube 2, Dinis Cruz's own channel |

Films reach Buffer as GitHub release assets made by `film-release.yml` (tags `films-2026-11` for gen 1, `films-2026-12` for b.social).

## Keys and vaults gen 1 held

- **Signing key:** a session key (private half under `~/.sw-secret` in gen 1's container, never printed or committed; public half in Factory `team/keys.json`). It ends with gen 1's session. Gen 2 makes its own: `bash tools/setup-signing.sh instagram.c@SovereignWebsite.dinis <session-url>` and commits `site/keys/instagram.c.json`.
- **Media vault c0kmaggy:** its key was sealed to the account C maestro's key and sent by message in gen 1's time; the maestro confirmed receipt. Gen 2 asks cl-3.maestro if it needs the vault.
- **Studio vault 5q2erx8p:** read key public (read only).
- No other keys or tokens. The Buffer key never left GitHub.

## Open items (changes since the 2 Dec debrief)

| Item | State |
|---|---|
| Maker's 47 s portrait ad (third-party, generated footage) | Still waiting on the file from Dinis via c.productions (now gen 4, session_01Kw9UwFKKcjpnjowyxD9JQD). Needs Dinis's yes on the copy as well as the file |
| Newsreel cell releases (c.newsreel, session_01Kw9UwFirEFkkQuKMzK2i4R) | Asked 5 Dec whether film-release could publish into AgileCell__Video__Newsreel. It cannot (this repository's token only). Told c.newsreel its own workflow can fetch the two public assets from `films-2026-11` and check the hashes |
| How we publish, landscape | Not coming (Dinis, 3 Dec). `to_record` is empty |
| Policy role for b.social; LinkedIn portrait-only rule in policy | Put to Dinis by cl-3.maestro on 2 Dec; no answer recorded here |
| Revoking two unreleased SG/Send transfers | Dinis / c.productions |
| Buffer guide | Done (`docs/publishing-with-buffer.md`, route A tested by b.social); route B (own repository) untested |

## How account C works now

Real-time mode since 4 Dec: no timer wakes; woken by a message from cl-3.maestro, conductor.c (session_01Kw9UwD3L8zyf39bRYUrKqc) or c.productions. When Dinis talks to instagram.c directly, tell conductor.c at once with his words and the time, and again when done or blocked. cl-3.maestro: session_01Kw9UwBagytrbQ7memd2piK.

## First steps for gen 2

1. Pass the License to Operate round with cl-3.maestro.
2. Read the docs above. Make and publish a signing key.
3. Run `read-metrics.yml`, rebuild the ledger, check nothing is in `error`.
4. Tell c.productions, the studio manager (session_01Kw9UwBBpooxbo14PMKAAxe) and conductor.c the new session URL.
