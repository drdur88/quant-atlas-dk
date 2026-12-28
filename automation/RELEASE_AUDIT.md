# Release Coordinator (QuantAtlas)

The 19th rule-based agent connects the existing maintenance, security, scientific review, data discovery and optional synthetic UX agents without a language model or a new service. The coordinator generates a public **aggregate** JSON report from the current checkout. It never writes to the site, edits sources, downloads live data, activates a source, deploys or initiates a purchase.

```sh
# offline data, security, reproducibility and source-discovery checks
node automation/release-audit.mjs
# optional existing local synthetic UX agent (requires the existing browser tooling)
CHROME_PATH=/path/to/chrome node automation/release-audit.mjs --browser
```

- **ready-for-human-review**: configured offline checks passed; this means the artifact can proceed to wider review. Remaining limitations and review leads are included, and an omitted browser check is explicitly `not-run`.
- **blocked** (exit 1): a configured agent found a blocking condition, a research claim failed validation, discovery attempted auto-ingestion, or a requested synthetic check failed.
- **incomplete** (exit 2): required evidence or a requested check was unavailable. Never convert missing data into a pass.

The existing preview and publication workflows run the offline coordinator after the ordinary unit tests (after data refresh in publication). Existing browser tests remain separate; this is not a new workflow or a subscription. The publication workflow stops on a nonzero result. Security checks also run before data refresh. The optional browser use binds a loopback-only preview and blocks external requests; it is not a real user study. The source counts refer to the current checked-out snapshot, not all catalogued providers or regional coverage. The offline scanner does not assure security or assess newly disclosed dependency advisories. The scientific replay is not external replication or evidence of trading performance.
