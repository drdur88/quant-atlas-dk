# News maintenance team (local, deterministic)

Six complementary rule-based agents cooperate in a local read-only report. They are **not independently operating AI models**, and do not call a model or provider. The existing public `world.json`, fixed reviewed `global-news-sources.mjs` registry, source merge policy and common public URL guard are their only inputs. All output uses registry edition IDs, timestamps, counts, fixed issue codes and next-step guidance; no article titles, authors, raw URLs, unknown collection names, private data, or response bodies are printed.

| Role | Actual check | Next action |
|---|---|---|
| Health Monitor | Cache shape, attempted/success/due UTC, first attempt, newer failed/no-validated attempt, overdue by >3h, old validated retrieval, current retained metadata count | Review the existing refresh logs; no extra polling or claim of provider outage |
| Schema & Dedup Guardian | Required metadata only, existing parser/merge validation, valid timestamps, exact source ID/language, canonical per-edition URL duplicates, expired cache (review) | Review parser/cache; keep expired items out of current view; do not treat same story across editions as malformed |
| Rights Guardian | Review date, valid documentary source and stated reuse/credit fields, 180-day manual recheck flag, required author | Human verifies publisher terms/exceptions and any translation authorization; the agent cannot grant permission |
| Budget Guardian | Reviewed interval at least 12h, cache due no sooner than interval after attempt, retained headline cap 20; planned due refreshes/day as `24 / intervalHours`; projected HTTP attempts include one bounded retry (`48 / intervalHours`) and enforce a global cap of 120/day | Keep current scheduled refresh and cache; manual rate review before any expansion, no fees or new retry loop |
| URL Scope Guardian | Parsed HTTPS, exact source host, path restrictions, no credentials/credential-like parameters, no unregistered news collections | Block invalid metadata, review the source contract; never visit suspect URL |
| Coordinator | Duplicate IDs/endpoints, registry validity, aggregate issue status and fixed next steps | Block malformed/unsafe configuration or metadata; surface operational warnings without failing a healthy publication merely because a provider is unavailable |

## Run

From the repository root:

```sh
node --test automation/news-maintenance.test.mjs
node automation/news-maintenance/check.mjs --plan
node automation/news-maintenance/check.mjs
```

Exit code 1 means a blocking finding or unreadable snapshot; `review-required` exits 0 because delayed/empty/cached sources are handled as review warnings, not evidence that the news is false. No files are modified. Current metadata means validated by these local rules and within the existing 30-day window, not real-time news or independently verified events.

Run `--plan` in the existing publication workflow **before** `automation/refresh.mjs` so an excessive configured budget or unsafe registry blocks before a provider request. It audits registry and projected cost only, without snapshot access; health metrics are null. Run the full CLI after snapshot validation and in existing PR review against saved data. There is deliberately **no new schedule**, no second fetch, no additional retry, no source auto-addition, no automatic modification of snapshots or production. Existing `worldRefresh` reserves a cache claim and sets the registry cooldown after success or failure; Pages already schedules refresh about every three hours. At 12h intervals there are two planned due refreshes and up to four projected normal HTTP attempts per edition/day including one bounded transient retry. At 24h the corresponding projection is two attempts/day. The aggregate cap is 120 estimated normal HTTP attempts/day; it is not an observed traffic counter or a strict rolling-window guarantee. Actual counts/credits and provider guarantees are not known from the cache. Free public access is conditional on provider terms and may change.

The current registry is not hardcoded to 15 editions. New sources must be explicitly reviewed and provide source ID, label/publisher, supported language, fixed HTTPS feed/article host, optional explicitly reviewed `feedHost` if the feed is hosted on a different official site, discovery and rights references, stated license, credit, kind, review date and translation flag; optional author and path restrictions remain source-specific. Maintain the 12h minimum; use the existing data-discovery protocol, documented free access and reuse evidence, synthetic parser/schema fixtures, and human approval before enabling a new source. These checks do not crawl, purchase, or verify legal permission. A fresh documentary review cannot establish future availability or all rights exceptions.

## Initial measured example

On the base saved snapshot, the 2026-12-29 17:03 UTC audit returned 15 editions, 13 with current retained metadata, two without validated retrieval, 0 blocking checks, 19 review flags (including past-due checks on the old snapshot), and 30 planned due refreshes/day (60 estimated HTTP attempts/day including retry) at the existing cadence. This is not a live check, and future refreshes change these results. The deterministic unit fixture tests cover healthy cache, missing/failing/overdue/expired data, invalid URLs/rows, duplicate links, unregistered keys, reviewed future registry additions, inadequate rights evidence/rate intervals, and redacted reporting.

Combined release candidate, 2026-12-29 17:10 UTC: 30 reviewed editions; 22 with current retained metadata, eight without validated retrieval, zero blocking checks and 16 review flags. Estimated 51 due refreshes/day (102 attempts including one transient retry, within the 120 plan cap). These counts refer to the merged cache as checked at that time; a new refresh can change them. Normal refresh performs the bounded retries; the maintenance team itself adds no provider calls.
