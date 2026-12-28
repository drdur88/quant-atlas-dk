# QuantAtlas · Driftsrapport

**Godkendt til browsertest** · 28. december 2026 kl. 22.07 dansk tid

**72 af 74 kilder har status OK.** Se [kildestatus](https://drdur88.github.io/quant-atlas-dk/#marked/kildestatus) og [seneste kørsler](https://github.com/drdur88/quant-atlas-dk/actions/workflows/pages.yml).

## Prioriterede opgaver

- **P2 · Source Engineer · Kilde 52 · 4 kørsler i træk** Amerikanske virksomhedsobligationer · stigende minus faldende. Automatisk adgang mangler. Afklar FINRA TRACE-adgang og ret til deling før aktivering. Bevar adgangsmarkeringen indtil da.
- **P2 · Source Engineer · Kilde 73 · 4 kørsler i træk** Borerigge uden for USA og Canada. Udbyderen afviser adgang (HTTP 403). Afklar tilladelsen til automatisk hentning. Kontrollér månedsrækken International hos Baker Hughes. Bevar det daterede tal, indtil automatisk adgang virker. Se automation/feeds/alt.mjs.

P1 stopper udgivelsen. P2 kræver opfølgning. P3 følges ved næste kørsel.

## Automatisk vedligeholdelse

Ingen nye reparationer eller kildeskift ved denne kørsel.

| Agent | Resultat |
| --- | --- |
| Data Guardian | 6073 observationer, 38 Isolation Forest-modeller, 0 forældede serier, 0 brud i timeserier |
| Source Engineer | 6 offentlige alternativer, 0 ekstra forsøg, 0 vellykkede reparationer |
| Quant Auditor | 53 signaler, 18 energiberegninger, 2 sammenligninger mellem faner, 18 strategitests |
| Chief Maintainer | 1212 træningseksempler fra tidligere hentninger, 63 kilder med modelestimat, 0 tidligere fund bortfaldet |

Quant Lab testede 443 prognoser fra ridge-regression. Den gennemsnitlige absolutte fejl var 35,658 basispoint mod 29,952 ved en prognose om uændret pris. Målingen samler forskellige aktiver og tidsintervaller og bruges til modelkontrol.

[Metode og grænser](https://github.com/drdur88/quant-atlas-dk/tree/main/automation/agents) · [Driftshistorik](https://github.com/drdur88/quant-atlas-dk/commits/main/history/maintenance.md)
