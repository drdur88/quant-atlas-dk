# QuantAtlas · Driftsrapport

**Godkendt til browsertest** · 1. januar 2027 kl. 08.05 dansk tid

**69 af 74 kilder har status OK.** Se [kildestatus](https://drdur88.github.io/quant-atlas-dk/#marked/kildestatus) og [seneste kørsler](https://github.com/drdur88/quant-atlas-dk/actions/workflows/pages.yml).

2 kilder er sat på pause efter gennemgang af adgang og genbrug; de tælles fortsat som ikke-OK.

## Prioriterede opgaver

- **P2 · Source Engineer · Kilde 52 · 18 kørsler i træk** Amerikanske virksomhedsobligationer · stigende minus faldende. Hentning og ny deling sat på pause. Målingen er TRACE Corporate Debt (All Securities): antal obligationsudstedelser med højere minus lavere dagslukkekurs end forrige lukkekurs. Ingen gratis, nøglefri og delingsgodkendt ækvivalent er verificeret. Afklar FINRA TRACE-adgang og efterlevelse af delingsvilkår for offentlig JSON/CSV i automation/feeds/derivs.mjs. Tilføj ikke adgangsnøgle før dette er afklaret.
- **P2 · Source Engineer · Kilde 73 · 18 kørsler i træk** Borerigge uden for USA og Canada. Hentning og ny deling sat på pause: seneste dokumenterede forsøg 28.12.2026 blev afvist (HTTP 403); udgivernes genbrugsvilkår er ikke entydigt afklaret. Måneds-gennemsnit uden for USA/Canada med geografiske undtagelser og særdefinition for Saudi-Arabien. Daterede tidligere tal er ikke ny tilladelse. Udbyderens kalender kontrolleret 28.12.2026: decembertallet planlagt 8. januar 2027. Afklar Baker Hughes’ gældende genbrugsvilkår før ny hentning i automation/feeds/alt.mjs. Bevar de daterede observationer og undgå alternative adgangsveje ved afvisning.
- **P3 · Source Engineer · Kilde 30** USA · OECD’s ledende indikator. HTTP 500. Nyt udfald. Afvent næste planlagte hentning. Kontrollér tjenestens drift ved gentagne fejl. Se automation/feeds/macro.mjs.
- **P3 · Source Engineer · Kilde 37** USA · renteforskel 10 år minus 2 år. Adresse eller datasæt mangler (HTTP 404). Nyt udfald. Bekræft udbyderens aktuelle adresse og seriespecifikation før et skift. Opdatér adressen og test serie 37 i automation/feeds/macro.mjs.
- **P3 · Source Engineer · Kilde 72** Saudi-Arabiens råolieproduktion. Ingen gyldige observationer. Nyt udfald. Test kolonner, enheder og datoer mod et eksempel fra udbyderen. Tilføj en test med det nye svarformat, og tilpas læseren for serie 72 i automation/feeds/alt.mjs.

P1 stopper udgivelsen. P2 kræver opfølgning. P3 følges ved næste kørsel.

## Automatisk vedligeholdelse

Ingen nye reparationer eller kildeskift ved denne kørsel.

| Agent | Resultat |
| --- | --- |
| Data Guardian | 6176 observationer, 38 Isolation Forest-modeller, 0 forældede serier, 0 brud i timeserier |
| Source Engineer | 6 offentlige alternativer, 0 ekstra forsøg, 0 vellykkede reparationer |
| Quant Auditor | 54 signaler, 18 energiberegninger, 2 sammenligninger mellem faner, 21 strategitests |
| Chief Maintainer | 1316 træningseksempler fra tidligere hentninger, 70 kilder med modelestimat, 0 tidligere fund bortfaldet |

Quant Lab testede 470 prognoser fra ridge-regression. Den gennemsnitlige absolutte fejl var 39,58 basispoint mod 34,871 ved en prognose om uændret pris. Målingen samler forskellige aktiver og tidsintervaller og bruges til modelkontrol.

[Metode og grænser](https://github.com/drdur88/quant-atlas-dk/tree/main/automation/agents) · [Driftshistorik](https://github.com/drdur88/quant-atlas-dk/commits/main/history/maintenance.md)
