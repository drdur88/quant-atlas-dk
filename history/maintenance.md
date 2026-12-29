# QuantAtlas · Driftsrapport

**Godkendt til browsertest** · 29. december 2026 kl. 18.47 dansk tid

**71 af 74 kilder har status OK.** Se [kildestatus](https://drdur88.github.io/quant-atlas-dk/#marked/kildestatus) og [seneste kørsler](https://github.com/drdur88/quant-atlas-dk/actions/workflows/pages.yml).

2 kilder er sat på pause efter gennemgang af adgang og genbrug; de tælles fortsat som ikke-OK.

## Prioriterede opgaver

- **P2 · Source Engineer · Kilde 52 · 5 kørsler i træk** Amerikanske virksomhedsobligationer · stigende minus faldende. Hentning og ny deling sat på pause. Målingen er TRACE Corporate Debt (All Securities): antal obligationsudstedelser med højere minus lavere dagslukkekurs end forrige lukkekurs. Ingen gratis, nøglefri og delingsgodkendt ækvivalent er verificeret. Afklar FINRA TRACE-adgang og efterlevelse af delingsvilkår for offentlig JSON/CSV i automation/feeds/derivs.mjs. Tilføj ikke adgangsnøgle før dette er afklaret.
- **P2 · Source Engineer · Kilde 73 · 5 kørsler i træk** Borerigge uden for USA og Canada. Hentning og ny deling sat på pause: seneste dokumenterede forsøg 28.12.2026 blev afvist (HTTP 403); udgivernes genbrugsvilkår er ikke entydigt afklaret. Måneds-gennemsnit uden for USA/Canada med geografiske undtagelser og særdefinition for Saudi-Arabien. Daterede tidligere tal er ikke ny tilladelse. Udbyderens kalender kontrolleret 28.12.2026: decembertallet planlagt 8. januar 2027. Afklar Baker Hughes’ gældende genbrugsvilkår før ny hentning i automation/feeds/alt.mjs. Bevar de daterede observationer og undgå alternative adgangsveje ved afvisning.
- **P2 · Source Engineer · Kilde 13 · 3 kørsler i træk** Danmark · forbrugerprisindeks. Forbindelsen mislykkedes. Afvent næste planlagte hentning. Kontrollér tjenestens drift ved gentagne fejl. Sammenlign PRIS01 med OECD, alle varer og tjenester, 2025 = 100. Se automation/feeds/macro.mjs.

P1 stopper udgivelsen. P2 kræver opfølgning. P3 følges ved næste kørsel.

## Automatisk vedligeholdelse

Ingen nye reparationer eller kildeskift ved denne kørsel.

| Agent | Resultat |
| --- | --- |
| Data Guardian | 6097 observationer, 35 Isolation Forest-modeller, 0 forældede serier, 0 brud i timeserier |
| Source Engineer | 6 offentlige alternativer, 0 ekstra forsøg, 0 vellykkede reparationer |
| Quant Auditor | 52 signaler, 18 energiberegninger, 2 sammenligninger mellem faner, 18 strategitests |
| Chief Maintainer | 1229 træningseksempler fra tidligere hentninger, 65 kilder med modelestimat, 0 tidligere fund bortfaldet |

Quant Lab testede 446 prognoser fra ridge-regression. Den gennemsnitlige absolutte fejl var 33,897 basispoint mod 29,539 ved en prognose om uændret pris. Målingen samler forskellige aktiver og tidsintervaller og bruges til modelkontrol.

[Metode og grænser](https://github.com/drdur88/quant-atlas-dk/tree/main/automation/agents) · [Driftshistorik](https://github.com/drdur88/quant-atlas-dk/commits/main/history/maintenance.md)
