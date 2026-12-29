# QuantAtlas · Jordklode 7.3

This release is the globe-workspace contribution to 7.3, reconciled with QuantAtlas 4.0. It preserves the pre-existing data features and makes no claim of improved geographic coverage, imagery accuracy or historical data.

## User-facing changes

| Stage | What is implemented |
| --- | --- |
| 5.0 | A single Detail panel with independent levels for labels, markers, route emphasis, grid, atmosphere, satellite tiles and decorative movement. |
| 5.1 | Auto, Clean Earth, Research and Lightweight profiles; switch or fine-tune instantly. |
| 6.0 | Adaptive label and marker density based on viewport size and zoom. Selected markers are protected; the source data and list remain intact. |
| 6.1 | Coarse, standard and dense geographic grid; route opacity; true atmosphere control on both the GPU and fallback earth renderer. |
| 7.0 | Browser-local preferences and validated, shareable map settings, camera, base layer and satellite dates. No account details, saved place names, notes or local paths are included; the shared coordinates and view settings can themselves be sensitive. |
| 7.1 | Accessible control labels, focusable controls with keyboard Escape, and a compact mobile panel. |
| 7.2 | A scale bar labelled at the map centre; on-screen count of rendered vs available-in-view markers and labels; optional high-detail satellite tiles and motion control. The scale is hidden while the detail panel is open. |
| 7.3 | Reproducible unit and browser regression coverage; no additional dependencies, service subscriptions or costs. |

## Using the workspace

Open **Detaljer** at the top left of the globe. Select a profile or set each aspect independently. Auto adjusts annotation density as you zoom and available screen space changes. Off leaves the selected point visible if one is selected. The marker count describes the currently projected viewport, not coverage; when data itself is missing, use the existing source and status panels. Grid detail has 30°, 10° and 5° bands. Satellite details have different activation thresholds; the local base map remains available and an explicitly selected archive date takes precedence. Selecting High only displays details already available from the source; it does not create higher-resolution imagery. Turning decorative movement off does not turn off data updates or modify underlying observations.

### Globe experience refinement

- The **Samlet detaljegrad** slider is independent of zoom. Four explicit stops (Ren klode, Let, Balanceret, Analyse) apply a complete presentation profile. Auto remains a separate adaptive preset. Choosing an individual control leaves that customization in effect until the user deliberately moves the master slider, presses Anvend or selects another preset.
- The small number on the Detail button displays rendered points / points projected into the current viewport. A zero denominator means no markers from the current map data are projected into this viewport, not independently established lack of source data. A smaller numerator identifies display filtering, not data removal or lack of region coverage. The open panel explains this distinction; no source statistics are imputed.
- Existing **Mine steder** saved views now include the seven display choices, as well as camera, layer and optional satellite dates. A legacy saved place with no detail field keeps the currently selected display configuration. Sharing includes the validated public detail code; the private name and unrelated URL data remain excluded.

**Kopiér visning** copies the current camera, public base layer, satellite dates and detail profile without unrelated query parameters or local saved names. Preferences stay in the local browser; opening a shared detail link applies that view. In 4.0 analysis sharing, the public analysis and detail settings travel together. The simpler Detail panel link shares the underlying camera and base layer only. No new external service is contacted.

## Validation

From the repository root:

```sh
npm ci --prefix automation --ignore-scripts
node --test automation/*.test.mjs
# Serve the repository at /quant-atlas-dk/ as GitHub Pages does.
ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ CHROME_PATH=/path/to/chromium node automation/globe-detail.browser.mjs
```

The browser regression uses local snapshots (external data URLs are blocked) and checks desktop/phone bounds, profiles, independent settings, keyboard Escape, explicit master changes that preserve zoom and manual settings until applied, projected marker counts, saved detail restoration, reload persistence, scale, non-overlapping zoom and detail controls, and correctly shared camera. It does not validate provider coverage or new live data. The production integration must rerun the project-wide browser tests with the concurrently developed changes before deployment.

## Globe focus and rendering follow-up

- Expanded portrait mode keeps zoom/exit/fold, archive/layer selection and detail controls on separate rows. Folding secondary controls preserves exit, detail and unfold, as well as pinned coordinates, zoom and data selections. Expanded focus is a modal keyboard region; Escape returns to the expand control.
- Identical multi-pass outlines share one projected canvas path. A marker is projected with the equivalent north-up orthographic formulas once, and its presentation object is allocated only when visible. Priority, thinning, labels, selected points and source counts remain unchanged.
- During movement only, at broad scales (projected globe radius at most 1,800 CSS px), a derivative of the existing 50m map reduces arc vertices from 80,617 to 21,052. The full source geometry is restored after 110 ms without camera changes. The derivative retains shared arc endpoints and existing vertices; it is not used for country lookup, selected outlines, pins, measurements or data. No extra downloads or source service.
- Optional deterministic browser diagnostic: serve the site on a local HTTP server, then run `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-performance.browser.mjs` (optionally specify `CHROME_PATH`). This opens the real entry point at 1440, 390 and 320 px with external requests blocked, injects only local synthetic overlay points/routes, and checks projected counts against the reference D3 projection, selected point picking, pin retention, folding, keyboard trap and recovery. No tracking data or telemetry. Timing is callback wall time on the test computer, not GPU rendering time or a promised FPS.

## Satellite comparison and shared-date correctness

- A two-date comparison retains an available side when the other day has no accepted observations. The missing side uses the existing neutral no-image color and names its requested date in the status bar; it never receives pixels from another date. If neither day contains accepted observations (or the request times out), the existing 2004 ground-map fallback remains explicit.
- Place and analysis links now use the same validated UTC date interval and distinct-date rule as the archive form (2018-02-24 through today). Malformed, duplicate, earlier or future satellite dates are rejected rather than silently opening a different view. The camera, selected detail profile and valid date pair continue to share as before.
- Optional deterministic browser diagnostic: `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-archive-navigation.browser.mjs`. It tests actual fullscreen Find place and country selection, unchanged 8× camera, single-missing comparison in both directions, neutral/valid side pixels, both-missing fallback, keyboard divider and navigation, preserved shared dates, and invalid-date link feedback at 1440, 390 and 320 px. External requests are blocked or mocked; this does not assert NASA uptime or coverage.

## Free multi-point distance measurement

After pinning a location, choose **Mål strækning** (measure a path) in the pin panel. The separate path starts from the existing one or two points, then accepts up to 12 user-selected points by tap/click or keyboard P. It shows numbered points, each leg and the total in km, with undo, reset, finish and return to the original two-pin measurement. Expanded mode collapses the panel while collecting, preserving the total on the dock; the mobile point list scrolls horizontally.

The total is the sum of shortest great-circle arcs on a mean sphere of radius 6,371.0088 km, computed before rounding the displayed numbers to 0.1 km. This is an approximate geometric length, not navigation-grade. It is not a road, flight or ship route, a terrain-aware distance, an elevation profile, or an ellipsoidal survey. Legs within 1 m of antipodal length retain their length but omit the numerically sensitive drawn arc. Paths are local to the current tab and are not saved, transmitted, or added to shared links. No added APIs, dependencies or charges.

Analytic tests: `node --test automation/globe-path.test.mjs automation/measurement-truth.test.mjs`. Optional actual-app browser check: `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-path.browser.mjs`. It tests known equatorial distances, numerical/date-line/polar invariants, keyboard and pointer/touch collection, undo/reset/limit, original-pair retention, local-only storage/share/reload behavior and mobile control bounds with external requests blocked.

## First-use framing on small portrait screens

On short portrait windows (at most 550px wide and 740px tall), the secondary analysis toolbar follows the globe and source line instead of taking up the initial view. A scroll cue points to the remaining tools and sources. Opening an analysis restores the existing toolbar-above-panel arrangement; closing it and resizing preserve the same actual focused control and keep it visible. The globe canvas stays attached, preserving its camera, detail preferences, measurements and other state.

Embedded mobile zoom buttons now provide 40px (narrow) or 44px touch targets. The fold button sits beside Details rather than reducing the slider's width. The detail panel respects the bottom navigation on short screens. Expanded mode and desktop layout remain unchanged.

Local clean-session checks using the repository's saved data: at 320×568, the initial globe changed from 301px diameter with 111px clipped below the dock to a fully visible 266px diameter; the zoom slider widened from 35px to 53px. At 390×844 the full globe remained visible (359px), and at 1440×900 the 589px globe was unchanged. These are measurements of those viewports, not promises for every device. Optional browser regression: `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-first-use.browser.mjs`. It checks actual framing, hit targets, overflow, order, visible focus, fold and fullscreen recovery with external requests blocked.

## Country panel: reviewed multilingual news

The Nyt tab uses the same validated, at-most-30-day global news snapshot as the news page, rather than the separate EIA legacy feed. No unreviewed sources or duplicate legacy items are added. It separates literal country-name mentions in an original headline from the explicit reviewed publisher's country (Japan MOF, Reserve Bank of Australia, NZ Beehive, SAnews and U.S. EIA). Publisher country and publisher regional focus are not event locations. International publisher language editions and regional tags do not establish national coverage.

Literal matching uses localized country names, English and Danish names, whole Unicode boundaries (word segments for Japanese/Chinese when supported), and a few explicit uppercase abbreviations. Longer country names take priority, so Papua New Guinea is not Guinea. Names may be ambiguous and the conservative match can miss inflections, alternative names and demonyms. There is no semantic event geolocation. Cards show original title, edition/language metadata, source, date type and timestamp, full credit, licence/rights link, and cached-source status. Each of the two groups shows at most four items with its exact accepted total; a both-match item appears once with both labels.

The country card's internal news link pre-fills the existing language/publisher/title filters once from public metadata in the current tab. The URL remains the existing news hash, no new query parameters or storage are used, and no translation runs unless the user initiates the existing translation control. Sources without reviewed translation permission retain their original-only behavior. The scale is temporarily hidden while the country inspector is visible and returns on close; the mobile inspector clears map actions and short-screen navigation.

In the saved release snapshot tested here, the formerly empty Japan, Australia, New Zealand and South Africa country tabs can show respectively 20, 1, 10 and 10 accepted national-publisher notices (the visible group remains bounded). This describes that saved snapshot, not completeness or live coverage. Unit regression: `node --test automation/country-news.test.mjs automation/globe-country.test.mjs`. Actual-app regression: `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/country-news.browser.mjs`. External requests are blocked; tests check saved original titles, rights and filtered navigation at 1440, 390 and 320 px.


## Keyboard / accessible globe inspection

Selecting a country through Find place or the keyboard canvas shortcut L now places programmatic focus on its named heading. Tab continues to the inspector controls. Its Close button and Escape restore focus to the canvas; canceling Find place restores the specific trigger. Place search reports the number of displayed matches rather than requiring users to discover the results visually. The zoom and master detail sliders expose their human-readable factor/profile both in ARIA value text and associated descriptions. Existing native controls and the list remain available as alternatives to canvas interaction.

The optional local regression `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-accessibility.browser.mjs` uses Chromium's accessibility tree, keyboard actions, native dialog/modal behavior, named regions, slider descriptions and pressed/expanded states at 1440, 390 and 320 px with external requests blocked. This is a focused keyboard/AX-tree regression, not screen-reader usability research or a full WCAG compliance audit.


## Optional approximate polygon area

In the local multi-point path, select three to twelve distinct vertices in boundary order, without repeating the first point. Finish collecting points, then select **Luk polygon · mål areal**. A valid closed boundary adds the shortest great-circle last-to-first arc and reports its closing length, approximate area in m² or km², and full perimeter. The original open path length remains separate. Choose **Åbn strækning** to remove the closing arc; returning to A–B retains the original pair. Closed area remains tab-local, never stored or shared.

The model is a sphere of mean radius 6,371.0088 km, not a land survey, terrain surface, road route or navigation-grade measure. The interior is the bounded smaller region formed by the short great-circle sides, not its complementary exterior. To avoid ambiguous giant regions, all vertices must be within 85° of their normalized mean vector; some otherwise valid hemisphere polygons are therefore deliberately rejected. Near-coincident vertices (within 1 m), effectively collinear consecutive turns, self-intersections, touching or overlapping nonadjacent sides, and negligible signed spherical area (at most about 41 m²) are rejected rather than shown as zero. A gnomonic chart maps the accepted short arcs to straight lines for intersection checks; signed spherical triangle solid angles give area, including concave simple boundaries.

Unit checks: `node --test automation/globe-area.test.mjs` (analytic octant, date line rotation, reversed/cyclic order, concave triangle partition and rejection cases). Actual browser: `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-area.browser.mjs`, which uses local coordinates, keyboard, touch-sized dock controls, old pair, explicit invalid status and local-only links at 1440, 390 and 320 px with all external requests blocked. No network service, dependency or charge is added.

### Exact settled-path reuse (Dec 29 refinement)

When the camera is stationary, the coastline and country-border paths are
projected once onto the current logical canvas coordinate system. `Path2D`
reuses that exact geometry on subsequent redraws. Camera or viewport changes
invalidate the cache; while moving, the existing direct-paint path and temporary
simplification remain unchanged. Country lookup, selected outlines, pins, area
measurements and displayed observations still use their original geometry.
A browser without `Path2D` keeps the direct paint path. No new runtime package
or external tile request is needed.

The local `automation/globe-cache.browser.mjs` compares the actual app against
its direct-paint fallback with external requests blocked, verifies that the
source topology loaded, checks no new cache builds during repeated stationary
redraws, and compares exact rendered canvas pixels at 1440, 390 and 320 px,
plus Earth mode with borders and DPR 2. A local Chromium run observed Atlas
median callback durations of about 134–243 ms with direct drawing versus
2.6–9.3 ms with the cached geometry; Earth at 390 px/DPR 2 was about 365 vs
99 ms. These are isolated callback timings on this specific test computer and
workload, not promised frame rates, actual device speedups or tile coverage.
The existing movement, selected-object and measurement browser checks remain
required. No source geometry has been replaced or downloaded.


## Independent camera and data layers

The active globe camera (longitude, latitude, zoom) is independent of the selected data layer and of the layer's Home/reset target. Switching layers via the navigation links, fullscreen selector, or browser back/forward changes the displayed dataset, markers and legend but retains the camera, with or without pins. A layer switch cancels ongoing rotation, inertia and pending gestures at the current position. It does not create camera storage or a new network request.

Initial direct layer links without explicit coordinates still open that layer's default view. Home (button or keyboard) moves to the current layer's start view. Status, regional and energy filters retain the camera; regional/energy filters may set a different Home target, while data state changes respect the selected filters. Explicit named-place and marker searches, saved views and valid shared links may move the camera as before. Pins and measurements remain local to the tab, and manual layer changes do not clear them. If the selected layer has no marks in the current viewport, that is not missing global source coverage; zoom out or select Home to see its broader default region.

Browser regression: `ATLAS_URL=http://127.0.0.1:8123/quant-atlas-dk/ node automation/globe-camera-layer.browser.mjs` checks exact serialized camera coordinates across the date line, all seven normal links, expanded dropdown, browser history, filters, spin stop, pin/no-pin, explicit Home, direct and shared links, saved place and cross-layer point search at 1440, 390 and 320 px with external requests blocked.


## Country news: expandable source context and original languages

Country **Nyt** now offers bounded, expandable groups: literal country-name mentions, directly associated local publishers, editorial publishers, official publishers and other reviewed publishers. A headline belongs to one group only (literal association first), and retains the original title, edition/language, source type, date basis, attribution, rights and cached-source status. For direct country associations, the registry may specify `publisherCountry`, an explicitly documented `coverageCountries` list, `sourceClass` (editorial or official), and an optional `publisherLocality` for municipality/local coverage. A municipality's publisher country does not establish national coverage. A broad source region, language, category or topic never implies a country's location or any event location.

Each group initially lists at most four headlines, prioritizing the latest from each distinct publisher before remaining headlines. Expand in steps of four to a maximum of twelve per group; wider exploration remains in Verdensnyheder. Group totals are accepted unique original links, and publisher and edition counts are separate. If more than one original language is present, the country panel can filter the original titles without translating them. The Kildestatus action jumps to each directly associated source edition's exact accepted-title count, cached/empty/awaiting status, last validated fetch, latest attempt and rights. Local and national source scope remains explicit. Zero current accepted titles does not imply zero news or events.

No marker/event geocoding, article bodies, new client requests, external translation calls or paid services are added. The existing click-only, rights-gated headline translation and filtered original links remain intact. A bounded tab-local cache stores only public title-name associations; the current snapshot still revalidates dates, URLs and rights when selected. The real browser checks at 1440/390/320 use saved data and synthetic local fixture snapshots to test edition/publisher diversity, source status, original-language filtering, pagination, keyboard focus, unchanged camera and zero outbound requests.

### Nyhedskort

Åbn [Nyhedskortet](https://drdur88.github.io/quant-atlas-dk/#marked/nyhedskort). Tryk på et land eller en blå national udgivermarkør; grønne bymarkører åbner gennemgåede lokale udgivere. Tryk på Find sted for at undersøge andre byer; byens overskrifter og landets bredere kontekst er separate valg. Et bogstaveligt bynavnematch er ikke bevis for hændelsens placering, og et tomt lokalt udvalg er ikke bevis for fravær af nyheder. Markørernes koordinater er generelle stedetiketter for udgivere, ikke artikel-, hændelses- eller militærpositioner. Helsinki kommer fra Natural Earth; Bar-le-Duc er afrundet fra kommunens [officielle plan, s. 8](https://www.barleduc.fr/fileadmin/user_upload/telechargement/PCS_Version_simplifiee.pdf#page=8). Sprogfilter, kildestatus, kreditering og originalt link anvender de samme validerede cachedata; nyhedskortet foretager ikke yderligere leverandørkald.
