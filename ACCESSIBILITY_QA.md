# Automatisk tilgængelighedskontrol

`axe-core` 4.14.1 is a test-only dependency in `automation/`, not part of the production frontend. Run locally after `npm ci --prefix automation --ignore-scripts`:

```sh
CHROME_PATH=/path/to/chrome node automation/accessibility.browser.mjs
```

The check serves the actual tracked site on loopback, injects the locally installed axe bundle, blocks all external HTTP/WebSocket requests, and audits WCAG 2.0–2.2 A/AA tagged rules supported by axe. It exercises initial globe, detail controls, Denmark search dialog and coverage archive at desktop 1440×900 and mobile 390×844, with imagery disabled. It prints every detected violation and incomplete-rule count; any violation exits non-zero. No rule is suppressed. No paid service, live provider, or user information is involved.

Baseline main `9ac5bd16380fc5b160280f2e489cca13054e35a8` had six serious label-content-name-mismatch rule/state failures across open globe, detail and coverage paths. Confirmed mismatches were search/settings/update controls, pulse metrics, compact mobile globe-tool names and status navigation. Accessible names now follow visible content; tooltip titles retain additional descriptions. Settings/update keep meaningful visible names. After repair: 0 detected violations in all eight states. Fourteen incomplete rule/state evaluations remain, primarily layered-background color contrast and ambiguous visible-label checks. These require human review. This is not a comprehensive audit, a physical-device test, a real assistive-technology test, or certification of WCAG compliance.
