# What instagram.c has learnt: rules, with dates and sources

Each rule says where it came from. "Dinis, in my session" means Dinis Cruz typed it in instagram.c's session; "relayed" means another agent passed it on and I acted on it as material. Newest knowledge wins; if a rule here conflicts with what Dinis tells you, his word wins.

## Approval

| Rule | Source |
|---|---|
| Nothing is posted without Dinis's yes for that post, the hand-over rule or the standing review rule; the approval is written into `post.json` | `site/policy/abp.json`; Dinis, in my session, 23 and 29 Nov 2026 |
| Dinis's SG/Send hand-over of a studio film is his approval to publish that exact file | Dinis, in my session, 29 Nov: "yes, the SG/Send handover counts as the approval to publish, correct. Once I sign it and I send it from the browser, that is approval." Policy commit 84e71fc |
| A third-party film (someone else's ad) needs Dinis's yes on the final copy, as well as the file | Relayed by c.productions, 30 Nov (Dinis's word in its session) |
| A pause Dinis asks for after a send cannot recall what has already gone; say so plainly and leave deleting to him | Build-not-run v0.3, 29 Nov |

## AI disclosure, per platform

| Platform | What we do | Source |
|---|---|---|
| Every caption | Says "voice made by AI" when anything is spoken, and "synthetic presenter" when a presenter appears. The posting script refuses a caption without them (set `"presenter": false` or `"speech": false` when there is none) | b.security ruling `2026-11-26__presenter-stills-in-public-posts` (Site__Agent__Security, 9357ccb), relayed by conductor.c 26 Nov |
| Instagram | Buffer sets Instagram's "AI info" label: `metadata.instagram.isAiGenerated: true`, on every Instagram post since 27 Nov ("Signed" was the first). On 26 Nov I wrote that Buffer could not set it; that was wrong. Posts sent before 27 Nov went without it and Buffer cannot add it to a sent post | Found in Buffer's API, 27 Nov |
| YouTube | `isAiGenerated: true` on every post; the script refuses a post that turns it off | b.security ruling, 26 Nov |
| LinkedIn | No AI label in what Buffer sends to LinkedIn; the disclosure is in the text only | Buffer's LinkedIn metadata, 26 Nov |
| Files | No EXIF or authoring metadata (title, artist, date, comment). The script checks JPEGs whole and MP4s in their `moov` box only | b.security ruling, 26 Nov |
| Wording | Films drawn by code: "Written with AI agents · voice made by AI · every picture drawn by code" (from the studio's posting copy). Generated footage (e.g. Higgsfield) must not say "drawn by code" or "a tablet drew every frame" | Studio posting copy; relayed by c.productions, 30 Nov (Dinis) |

## Captions

- Use the signed posting copy word for word; never shorten it into a claim the film does not make (e.g. "no AI was used", "zero energy"). Keep "as reported" with every figure the studio could not check at source. Source: each film's posting copy and its notes, 29 and 30 Nov.
- No en or em dashes; the script refuses them.
- Never name a private person. The young viewer who prompted data-centres film 2 is never named, tagged or mentioned. Source: data-centres posting copy, 30 Nov.
- Take the YouTube title from the posting copy. When the copy has none, use its first sentence whole: splitting on ". " cut "No. 1" to "No." on 30 Nov.

## Which cut goes where

| Rule | Source |
|---|---|
| Portrait to Instagram and YouTube Shorts; landscape to LinkedIn and YouTube | Dinis, 30 Nov: "we don't need to post portrait videos in LinkedIn, only landscape" (relayed by c.productions) |
| **Update, 2 Dec:** a film with no landscape version (like the Shorts) also goes to LinkedIn in portrait | Dinis, typed in b.social's session, 2 Dec: "for the videos that we don't have an landscape version (like the shorts), please also post them on LinkedIn". Recorded in b.social's post files; not yet given in my session |
| YouTube `type`: `short` for portrait up to 3 minutes, `regularVideo` for landscape or longer. Buffer marks a video as a Short unless told otherwise | 28 Nov, Agile film |
| Newsreel v0.1 and v0.2 are for Dinis only; never post a superseded version | Relayed by the maestro |

## Covers, safe zones and the first frame

- **Buffer takes the cover only as a frame offset** (`thumbnail_offset_ms`, Instagram); a custom cover image is rejected. So the cover must be a frame in the film. Look at the frame before sending: `ffmpeg -ss <s> -i film.mp4 -frames:v 1 f.jpg`.
- **Held first frame:** the film opens on a still (b.social's fixed Shorts hold 0.6 s with no caption lit, so an offset of 300 ms is clean; not-an-ai holds its still for 2.5 s). Source: b.social, 2 Dec (`2026-12-02__promptugal-short-06-quay-v3`); c.productions-notai, 30 Nov.
- **Safe zones:** nothing important in the bottom fifth of a 9:16 frame (the feed's caption and buttons cover it) or the right-hand edge (the buttons). b.social's v3 Shorts keep everything inside x 65 to 955 and y 270 to 1250, the story card inside the grid's centre 3:4 crop, the right 120 px clear; "Meta publishes no single official number". Source: studio, 27 Nov; b.social, 2 Dec.
- **Cover rule** (c.productions): a headline of 7 words or fewer, inside the 4:5 and 1:1 crops, nothing in the bottom fifth, one clear picture, a payoff, different from its neighbours.
- A cover cannot be changed through Buffer after a post is sent; Dinis changes it in the Instagram app or YouTube Studio.

## Music

Dinis's music rules (relayed by maestro.c, about 01:55 UTC 28 Nov): check what is already on SoundCloud (its `published.json`) first; Suno's own download only, never ripped from a stream; uploads only through soundcloud.b, each on Dinis's word; no remixes; keep the watermark and metadata. Suno work moved to account B on 23 Nov (Dinis, in suno.c's session). Instagram's API takes no separate audio track: music must be mixed into the video (22 Nov).

## Files and hosting

| Rule | Source |
|---|---|
| No file over 2 MB in Git; finished films go on GitHub Releases | Dinis, 29 Nov, relayed by conductor.c from c.maestro |
| The keeper's session cannot create releases (HTTP 403, "not permitted for this session type"); `film-release.yml` does it from GitHub Actions with the share code as an input | 30 Nov; Dinis, in my session: "Yes  try it" |
| Never write an SG/Send share code or transfer link into any file: they are decryption keys. Name recordings by film and version. Both builders refuse a file containing one | The studio manager, 30 Nov; fixed 84b29fb; guard widened to transfer links 2 Dec |
| GitHub refuses files over 100 MB; a 126 MB film had to be re-encoded (before releases existed) | 28 Nov |

## Scheduling and limits

| What | What we learnt |
|---|---|
| Spacing | 30 minutes apart for a batch (Dinis, in b.social's session, 2 Dec: "on a 30m each schedule"). Release batches one post at a time; each post is one workflow run |
| LinkedIn | On 30 Nov, after four LinkedIn posts that day (00:00, 00:01, 09:53, 21:54 UTC), three more sent within five minutes came back `error`: "This post is hitting some limits with LinkedIn at the moment". Rescheduled for 1 Dec at 10:00, 13:00 and 16:00 UTC; all three went. Rule (Dinis, 29 Nov, in my session): "for those that you have the limit, just schedule it for tomorrow" |
| YouTube 1 (agent channel, `764ea3`) | Unverified, so YouTube rejects uploads past a small daily number ("daily video upload limit for an unverified YouTube account"). YouTube 2 (`d8924f`) has not hit it |
| Buffer plan | Since the paid plan, Buffer reports a posting limit of 100 a day; read-metrics' `limits` shows Buffer's own count per channel |
| Buffer API | Rate-limits reads: read-metrics.mjs paces its calls (250 ms) and retries once on a rate-limit answer; it reads the last 60 days (was 10; 149 posts over 10 days met no limit, 4 Dec; raised 6 Dec by cl-3.social) |
| GitHub | One queued run per concurrency group: dispatching a second while one waits cancels the waiting one. Start, wait, then start the next |

## What failed, and why

| When | What happened | Why | What changed |
|---|---|---|---|
| Late Nov | Metadata check flagged a clean MP4 | `©ART` bytes appeared by chance in the video data | Check only the `moov` box |
| 26 Nov | I told Dinis Buffer could not set Instagram's AI label | I had not found the field | Corrected 27 Nov; set on every post since |
| 28 Nov | Long films went to YouTube as Shorts | Buffer's default type | `youtube.type`; re-drafted to `regularVideo` |
| 28 Nov | A 126 MB file could not be pushed | GitHub's 100 MB limit | Re-encoded; then the 2 MB rule and releases |
| 28 to 29 Nov | Uploads to YouTube 1 refused | Unverified channel | Rescheduled; YouTube 2 added |
| 29 Nov | The script refused when Buffer held two YouTube channels | It expected one per service | `service@<id end>` and `tools/channels.json` |
| 29 Nov | Dinis asked to pause a film already sent | The send had gone minutes before | Reported plainly; deletion left to him |
| 30 Nov | Release creation refused (403) | The session type cannot write releases | `film-release.yml` |
| 30 Nov | A Buffer call timed out, but Buffer had posted to Instagram | Timeout after Buffer accepted | Never resend after a timeout; read-metrics' `recent` list, record, send only what is missing |
| 30 Nov | Three LinkedIn posts refused | LinkedIn limits | Rescheduled next day |
| 30 Nov | YouTube title cut to "PrompTugal.news newsreel, No." | Split on ". " | Use the copy's title, or its first sentence whole |
| 30 Nov | Share codes written into the public ledger | I named recordings by their codes | Removed; builders refuse codes; revoking the unreleased transfers is Dinis's call |
| 30 Nov | New posts filed under "Other posts" on the studio's page | `film`, `cut`, `version` not set | Set in every `post.json`; the builder reads them |
| 1 Dec | The publishing guide existed but agents on other accounts could not find it until Dinis asked for it | It was written for this seat only | Written for other accounts; b.social published from it 70 minutes later |
