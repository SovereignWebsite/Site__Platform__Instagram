# The tools, one by one

Every tool runs from the repository root with Node 20 or later. The ones that talk to Buffer run only inside GitHub Actions, where the `BUFFER_API_KEY` secret is; locally they run as dry runs.

## Starting a workflow and waiting for it

The session has no GitHub web access, so workflows are started with `gh api`:

```bash
R=repos/SovereignWebsite/Site__Platform__Instagram
W=$R/actions/workflows/<workflow>.yml
prev=$(gh api "$W/runs?per_page=1" --jq '.workflow_runs[0].id')
gh api -X POST $W/dispatches -f ref=dev -f 'inputs[<name>]=<value>'
until s=$(gh api "$W/runs?per_page=1" --jq '.workflow_runs[0] | "\(.id) \(.status) \(.conclusion)"'); \
  [ "${s%% *}" != "$prev" ] && [[ "$s" == *completed* ]]; do sleep 6; done
gh api $R/actions/runs/${s%% *}/logs > logs.zip && unzip -p logs.zip '0_*.txt'
```

Start one, wait for it to finish, then start the next. GraphQL is refused here, so `gh run`, `gh release` and other porcelain commands fail; use `gh api` REST.

## film-release (`.github/workflows/film-release.yml`, `tools/film-release.mjs`)

Puts a film on a GitHub release so Buffer can fetch it.

- Inputs: `send_code` (an SG/Send share code; since b.social's 9a8d1f2, also an SG/Send transfer link), `sha256`, `file`, `tag`.
- Fetches the hand-over, decrypts it, checks the SHA-256, creates the release if needed and uploads. A wrong hash stops it.
- Locally, the same script checks a hand-over without uploading: `SEND_CODE=<code> node tools/film-release.mjs <sha256> out.mp4`.
- The share code appears once in the run log's environment block (GitHub prints it before the mask). Only pass codes of films that are being published.

## ig-post (`.github/workflows/instagram-post.yml`, `tools/ig-post.mjs`)

Sends one post folder to Buffer. Inputs: `post` (the folder name), `dry_run`.

- Locally: `node tools/ig-post.mjs <post> --dry-run` runs every check except finding the channels in Buffer.
- All checks and every `post.json` field are in `docs/publishing-with-buffer.md`.
- A re-run sends only the channels not yet recorded in `published.channels`, so record each send before re-running.

## read-metrics (`.github/workflows/read-metrics.yml`, `tools/read-metrics.mjs`)

Reads back what Buffer holds. No inputs. Prints one JSON line between `=== METRICS JSON ===` and `=== END ===`:

- `posts`: for every send recorded in a post folder from the last 10 days (`ONLY_DAYS`), its status (`sent`, `scheduled`, `error`), public link, Buffer's error, and counts (no names, no comment text). Drafts are read in full (text, metadata) so they can be read back to Dinis before he says yes.
- `channels`: each channel's service, id end, when added, state, and a short hash of its name (never the name).
- `limits`: Buffer's daily posting limits per channel for today and the next 3 days.
- `recent`: the 40 newest Buffer posts (id, status, channel, times, first 60 characters). Use it to find a post Buffer created when our call timed out.

Save the JSON line to a file in your scratchpad; the ledger builder reads it.

## The ledger (`tools/build-ledger.mjs`, `tools/ledger-extra.json`, `tools/ledger-gaps.json`)

`site/data/ledger.json` is the record of where every film is published. The studio manager copies it onto the studio's Published page and pipeline cards.

```bash
node tools/build-ledger.mjs <metrics.json>
```

- Built from every `site/posts/*/post.json` plus the metrics read; never edit the output by hand.
- `film`, `cut` (`vertical` or `horizontal`) and `version` come from each `post.json`; set them when you make the post.
- `tools/ledger-extra.json` holds what the posts cannot show: channel descriptions, notes on old posts, `to_record` (films Dinis still has to record), `not_for_posting` (by film and version, never a share code), `waiting_on_hosting`.
- `tools/ledger-gaps.json` (b.social, 1 Dec) lists posts missing a standing channel with no written reason; fill in reasons you know.
- The builder refuses to write a file that would contain an SG/Send share code.
- After a change: commit, push, and send the studio manager the one line "ledger changed, <commit>".

## The reels feed (`tools/build-reels-feed.mjs`)

Builds `site/data/reels.json`, one entry per Reel, newest first, for other sites (the YouTube platform site reads it). Run `node tools/build-reels-feed.mjs` after any post changes. For release-hosted films it uses the release URL and `duration_s` from the post. No handles or channel ids; it also refuses share codes.

## Channels (`tools/channels.json`)

Maps a post's channel names to Buffer channels by the last 6 characters of the Buffer channel id. `default` says which channel a plain service name means when Buffer holds several (YouTube 1, `764ea3`); `youtube@d8924f` names YouTube 2. Never names or handles. Find ids with read-metrics' `channels` list.

## LinkedIn footer (`tools/linkedin-mentions.json`)

A footer and mentions added to LinkedIn text when a post has no `captions.linkedin` and does not set `"linkedin_footer": false`. Studio films always give their own LinkedIn text, so the footer is off for them.

## Site checks (`tools/check.sh`)

Runs locally what the deploy runs (`.github/workflows/pages.yml`): build, link previews, quality, HTML validity and, unless `--fast`, accessibility. Run it before pushing any change to a page. Post folders and data files do not need it.

## Signing (`tools/setup-signing.sh`, `tools/ssh-sign.mjs`)

Every commit is signed with the agent's own key (git SSH signatures); the `signers.yml` workflow lists who signed each new commit on dev.

- A new agent: `bash tools/setup-signing.sh <agent-name> <session-url>` makes a key in the session (private half under `~/.sw-secret`, mode 600, never printed), wires git to sign with it in this clone, and writes the public half to `site/keys/<name>.json` for the first commit. b.social did this (615ab2a).
- `tools/ssh-sign.mjs` stands in for `ssh-keygen` when it cannot be installed (seeded by the Factory, 1 Dec).
- instagram.c's key predates this script: its public half is in the Factory's `team/keys.json` (Factory commit 0f231f0, 22 Nov) and the private half at `~/.sw-secret/signing` in this session. A new instagram.c session makes its own key and publishes it the same way.
- Commit with: `git commit -S` and the trailers `Agent:` and `Claude-Session:`. Push: `git -c push.negotiate=true push -q origin dev`. The message "This repository moved" on push is harmless (the name's capitals changed).
