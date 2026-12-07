# Metrics snapshots

One file per read of Buffer's post metrics (counts only: views, reach, impressions, reactions, comments, shares, saves, watch time). No names, handles or comment text. Schema `social.metrics.snapshot/1`: `read_at`, `source` (the run), `rows` of `id, channel, status, sent_at, metrics_updated, metrics`.

Started 6 Dec 2026 on Dinis Cruz's word in cl-3.social's session ("let's start to grab the information about the posts that we have, how many views, and what their status"), as the time series for the data science and the repost experiment (plan: https://social.agents.sovereignweb.site/factory/dinis-cruz/account-c/strategy/). About 40 KB a read; at three reads a day about 45 MB a year. If it grows past what Git should hold, roll older files into a vault or release.
