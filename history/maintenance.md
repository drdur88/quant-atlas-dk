# QuantAtlas · Driftsrapport

**Godkendt til browsertest** · 28. december 2026 kl. 16.52 dansk tid

**72 af 74 kilder har status OK.** Se [kildestatus](https://drdur88.github.io/quant-atlas-dk/#marked/kildestatus) og [seneste kørsler](https://github.com/drdur88/quant-atlas-dk/actions/workflows/pages.yml).

## Prioriterede opgaver

- **P2 · Source Engineer · Kilde 73** Borerigge uden for USA og Canada. Udbyderen afviser adgang (HTTP 403). Fejl ved endnu en hentning. Afklar tilladelsen til automatisk hentning. Kontrollér månedsrækken International hos Baker Hughes. Bevar det daterede tal, indtil automatisk adgang virker. Se automation/feeds/alt.mjs.
- **P3 · Source Engineer · Kilde 52** Amerikanske virksomhedsobligationer · stigende minus faldende. Automatisk adgang mangler. Afklar FINRA TRACE-adgang og ret til deling før aktivering. Bevar adgangsmarkeringen indtil da.

P1 stopper udgivelsen. P2 kræver opfølgning. P3 følges ved næste kørsel.

## Automatisk vedligeholdelse

Ingen nye reparationer eller kildeskift ved denne kørsel.

| Agent | Resultat |
| --- | --- |
| Data Guardian | 6037 observationer, 41 Isolation Forest-modeller, 0 forældede serier, 0 brud i timeserier |
| Source Engineer | 6 offentlige alternativer, 0 ekstra forsøg, 0 vellykkede reparationer |
| Quant Auditor | 53 signaler, 18 energiberegninger, 2 sammenligninger mellem faner, 18 strategitests |
| Chief Maintainer | 1188 træningseksempler fra tidligere hentninger, 62 kilder med modelestimat, 0 tidligere fund bortfaldet |

Quant Lab testede 441 prognoser fra ridge-regression. Den gennemsnitlige absolutte fejl var 35,554 basispoint mod 30,568 ved en prognose om uændret pris. Målingen samler forskellige aktiver og tidsintervaller og bruges til modelkontrol.

[Metode og grænser](https://github.com/drdur88/quant-atlas-dk/tree/main/automation/agents) · [Driftshistorik](https://github.com/drdur88/quant-atlas-dk/commits/main/history/maintenance.md)
