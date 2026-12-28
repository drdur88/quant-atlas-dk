# QuantAtlas · Jordklode 7.3

This release is the globe-workspace contribution to 7.3, reconciled with QuantAtlas 4.0. It preserves the pre-existing data features and makes no claim of improved geographic coverage, imagery accuracy or historical data.

## User-facing changes

| Stage | What is implemented |
| --- | --- |
| 5.0 | A single Detail panel with independent levels for labels, markers, route emphasis, grid, atmosphere, satellite tiles and decorative movement. |
| 5.1 | Auto, Clean Earth, Research and Lightweight profiles; switch or fine-tune instantly. |
| 6.0 | Adaptive label and marker density based on viewport size and zoom. Selected markers are protected; the source data and list remain intact. |
| 6.1 | Coarse, standard and dense geographic grid; route opacity; true atmosphere control on both the GPU and fallback earth renderer. |
| 7.0 | Browser-local preferences and validated, shareable map settings, camera, base layer and satellite dates. No account or personal data in the share link. |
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
