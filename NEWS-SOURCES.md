# Multilingual news: provenance, scope and maintenance

Reviewed 2026-12-28. This is a separate, bounded view of original publisher headlines, links, source/edition, credited author (where provided), publication or publisher update timestamp, and publisher region tags. It is not a comprehensive global news feed, an event geolocation system or independent verification of reporting. Government sources are labelled official statements/analysis, not independent journalism; Global Voices language editions may translate or repeat the same story and are counted as one publisher. The multilingual view remains separate from the legacy market feed and baseline. The forward-only legacy transition is now documented in [LEGACY-NEWS-RIGHTS.md](LEGACY-NEWS-RIGHTS.md).

## Reviewed new feed allowlist

| Publisher | Exact public feed(s) | Official basis and attribution |
|---|---|---|
| Global Voices (seven language editions) | `https://globalvoices.org/feed/`, `https://es.globalvoices.org/feed/`, `https://fr.globalvoices.org/feed/`, `https://ar.globalvoices.org/feed/`, `https://pt.globalvoices.org/feed/`, `https://jp.globalvoices.org/feed/`, `https://zhs.globalvoices.org/feed/` | [RSS policy](https://globalvoices.org/feeds/), [attribution policy](https://globalvoices.org/about/global-voices-attribution-policy/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The RSS policy allows embedding; preserve original headline, author, publisher and original link. Use only text metadata, honour exceptions, label any machine translation. |
| Council of the EU (Danish/French) | `https://www.consilium.europa.eu/da/rss/pressreleases.ashx`, `https://www.consilium.europa.eu/fr/rss/pressreleases.ashx` | [Danish RSS listing](https://www.consilium.europa.eu/da/about-site/rss/), [French RSS listing](https://www.consilium.europa.eu/fr/about-site/rss/), [copyright notice](https://www.consilium.europa.eu/en/about-site/copyright/). Reuse requires source acknowledgement, undistorted meaning and indicated changes; third-party items excluded. These releases expose a publisher update time, not necessarily publication time. |
| SAnews (English) | `https://www.sanews.gov.za/south-africa-news-stories.xml` | [Sitemap](https://www.sanews.gov.za/content/site-map), [SAnews about and reuse](https://www.sanews.gov.za/content/sa-news), [user policy](https://www.sanews.gov.za/content/user-policy). South African government service permits use with acknowledgement. No in-app translation because permission to adapt was not established. |
| U.S. Energy Information Administration (English) | `https://www.eia.gov/rss/todayinenergy.xml` | [RSS listing](https://www.eia.gov/tools/rssfeeds/), [copyright and reuse](https://www.eia.gov/about/copyrights_reuse.php). EIA-created federal government information is public domain; source and date credited, source link and translation attribution preserved. No logos, photos or third-party materials. |

All listed endpoints returned feed XML in the review using a browser-compatible public request, without login, subscription or key. A live default QuantAtlas-client parser smoke check is separate from rights review; its results are only a point-in-time technical observation, not guaranteed availability. The Japanese Global Voices feed's newest date was 2026-11-25 and simplified Chinese 2024-10-03, both older than this view's 30-day window: those editions correctly contribute zero current headlines until new material arrives. The UI shows the last attempted and last successful validated fetch per edition. An empty or unavailable feed is not proof of no news or evidence for an event.

Parser limits: 3 million input characters, up to 50 candidate entries before sorting/retaining max 20 valid entries per source; only exact HTTPS article hosts and specified official paths, publication/update timestamps with explicit timezone, no future or >30-day-old entries, no missing Global Voices bylines. Ignore explicit item-level restrictions and obvious third-party wire attribution rather than assuming permission. This is not a guarantee of detecting every exceptional condition; review source policies periodically and remove a questionable source from the allowlist pending review. Do not retain descriptions, content bodies, images, logos or article media. No scraping article pages.

Refresh uses the established world cache with independent keys (`globalNews_*`). Each feed is due every 12 hours including after an empty or failed attempt. Existing engine permits one bounded retry for transient server errors, hence at most 44 HTTP attempts/day for 11 feeds in normal continuously running state, excluding manual database resets. Claim locks prevent concurrent duplicate refreshes. Each feed has an eight-second per-attempt limit, redirect forbidden; the engine limits downloaded body to 8MB and parser to 3M characters. Old validated metadata is retained on failure, but items outside the time window never display. The pre-existing Pages publication workflow exports the collection state at its usual schedule. No new service, credentials, subscription or fixed cost is introduced; availability and hosting quotas remain external constraints.

## Client-side translation

On explicit user click only, try the [browser Translator API](https://developer.chrome.com/docs/ai/translator-api). The browser may download language packs; this is not a hosted API, has no QuantAtlas key or billed cloud service, and depends on feature support, device resources and language pair. The original headline, source and link remain visible, and the translated line is identified as unverified machine translation via QuantAtlas' browser function. No server storage or automatic translation. Unsupported/failed/unchanged results show the original link and ask the reader to use their browser's translation function if available. Do not imply that opening the article automatically translates it.

## Legacy market-news rights caveat

The old news collection predates this review and is **not** authorized by this new source allowlist. Avoid further integration, headline translation or redistribution of its unreviewed sources until separately reviewed. In particular:

- BBC's [RSS/site-use terms, §15](https://downloads.bbc.co.uk/usingthebbc/bbc_terms_of_use_19September2022english.pdf#page=20) constrain redistribution, alteration, metadata reuse and commercial use.
- UN [website terms](https://www.un.org/en/about-us/terms-of-use/) and [copyright guidance](https://www.un.org/en/about-us/copyright/) distinguish personal use and news-related reuse conditions; no notification or clearance is asserted.
- DW offers [Global News Service](https://amp.dw.com/en/about-gns/a-65945240) under its own arrangement; no clearance is asserted.
- DR, Al Jazeera and WTO are not approved under this review.

The forward-only transition described in [LEGACY-NEWS-RIGHTS.md](LEGACY-NEWS-RIGHTS.md) has paused unverified/restricted/conditional sources and derives the current legacy view from the reviewed EIA cache. Historical aggregates are preserved; the geopolitical assessment is paused rather than compared across incompatible source scopes.

## Reproduction

`node --test automation/global-news.test.mjs`

For Chromium integration, serve the repository (or the standard staging directory) at `ATLAS_URL`, set `CHROME_PATH` to an installed browser, run `node automation/global-news-browser.mjs`. Fixtures are synthetic test data; the mock translation verifies wiring only, not the linguistic quality or real native model availability. Tests use desktop 1440 and mobile 390/320 widths, source/language/search filtering, exact original link, click-only translation once, unsupported-browser fallback, empty edition and overview navigation.
