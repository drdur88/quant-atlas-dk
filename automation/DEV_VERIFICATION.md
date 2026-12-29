# Development verification (no browser dependency or service for visitors)

Install from the exact automation lock file, not from a CDN:
`npm ci --prefix automation --ignore-scripts`.

- [Ajv](https://github.com/ajv-validator/ajv/releases/tag/v8.21.0), MIT, compiles local JSON Schema 2020-12 contracts. Run `node automation/snapshot-schema.mjs`: checks structural shape of market status, reviewed world news and world collections, energy series, coverage and globe archives. This check also runs after the authorized production refresh and before staging Pages. It does not repair input or fetch schemas remotely. Valid observations can be negative or zero; unavailable samples remain null/absent as appropriate. All data, timestamps and provider semantics still need the existing semantic and evidence checks.
- [fast-check](https://github.com/dubzzz/fast-check/releases/tag/v5.0.1), MIT, runs reproducible property tests in the existing Node test runner. Each property runs 160 cases at seed 731029; failures report a reproducible seed/path. These augment, not replace, the example-based tests.
- [axe-core](https://github.com/dequelabs/axe-core/releases/tag/v4.14.1), MPL-2.0, is pinned for the separate accessibility browser checks. It is not a frontend dependency or an accessibility certification.

Run `node --test automation/*.test.mjs` for the whole offline unit suite. Node 24 is the existing CI runtime. On 29 December 2026 the exact package metadata resolved, and the registry audit reported zero known vulnerabilities (`npm audit --prefix automation --audit-level=moderate`); this is a dated check, not a safety guarantee. All three are devDependencies under automation; the published site excludes automation and its node_modules. Existing source licenses and provider quotas are unchanged. No paid service, keys or source requests are necessary.
