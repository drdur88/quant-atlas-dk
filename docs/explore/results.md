# Målinger og test

[Før og efter i fuld størrelse](#skærmbilleder) · [UX og arkitektur](README.md) · [Rå målinger](measurements.json)

## Samme maskine og browser

Før er `d23440d`. Efter er den foreslåede gren. Hver celle viser før → efter. Tid er i millisekunder. Median af fire kørsler pr. version og bredde, skiftevis først og sidst på Windows med Chrome, reduceret bevægelse og ny browserkontekst. Skærmbillederne blev taget før tastetryk. Det er lokale sammenligninger, ikke svartider fra GitHub Pages.

| Bredde | Kontroller | Diameter i px | Vandret overløb i px | Første indhold | Load | Markører klar | To billedrammer |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1440 | 50 → 36 | 589 → 747 | 0 → 0 | 410 → 492 | 1466 → 1528 | 1366 → 1418 | 33,2 → 33,3 |
| 390 | 40 → 28 | 359 → 367 | 0 → 0 | 534 → 420 | 1727 → 1205 | 1639 → 1122 | 33,3 → 34,1 |
| 320 | 26 → 24 | 266 → 260 | 0 → 0 | 582 → 574 | 2182 → 1544 | 2105 → 1452 | 35,8 → 34,3 |

Kontroltallet omfatter links, knapper, inputfelter, lister, udfoldning og tastaturfokus på kloden, når elementets midte kan rammes i det synlige område. Diameteren er beregnet af lærredets mål med samme ortografiske projektion som i førstevisningstesten. Første indhold er browserens FCP. Load er afslutningen på load-hændelsen. Klar er første optælling af markører. Den siger intet om senere billedfelter eller alle datakilder.

Sidste kolonne måler tiden fra et syntetisk piletasttryk til den anden animationstilbagekaldelse. Hver kørsel bruger den øvre midterværdi af 12 prøver. Det er en indikator for billedplanlægning, ikke en direkte måling af inputforsinkelse eller af tegnetiden alene. Basissiden registrerede 121 ressourcer og den nye 123. De to ekstra er lokalt CSS og JavaScript. Ingen ekstra leverandørkald.

En første serie med samtidige tunge browserprøver gav stor spredning. [De målinger](concurrent.json) er også med, så belastningsfølsomhed og tilbageskridt er synlige. Skærmbilledet i den første serie blev taget efter piletasttesten.

| Bredde | Kontroller | Diameter i px | Vandret overløb i px | Første indhold | Load | Markører klar | To billedrammer |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1440 | 50 → 36 | 589 → 747 | 0 → 0 | 462 → 1734 | 1482 → 3042 | 1396 → 2917 | 33,6 → 33,7 |
| 390 | 40 → 28 | 359 → 367 | 0 → 0 | 582 → 616 | 1800 → 1828 | 1717 → 1697 | 33,4 → 36,4 |
| 320 | 26 → 24 | 266 → 260 | 0 → 0 | 582 → 770 | 1554 → 2566 | 1492 → 2361 | 33,4 → 40,4 |

På den korteste skærm koster direkte adgang til lag nogle få pixels af diameteren. Signatur og yderligere knapper ligger lige under zoomrækken. Der er fortsat mange knapper på mobil og uens navigation mellem fuldskærmskortet og arbejdsområder med sidemenu. Tallene dokumenterer ikke en generel hastighedsforbedring.

## Opgaver

Antal handlinger gælder den viste vej med mus eller tastatur. Tekstindtastning tæller én gang. Rulning er beskrevet særskilt. Dette er en gennemgang af brugerfladen og automatiske prøver uden testpersoner.

| Opgave | Før | Efter og evidens |
|---|---|---|
| A · Find Danmark | Åbn søgning, skriv, Enter | Samme tre handlinger. Søgning har nu en synlig beskrivelse. `explore.browser.mjs` |
| B · Helsinki til original | Almindelig bysøgning kunne vise landet. Byens udgivere krævede nyhedskortet | Søg, skriv, Enter, Nyt, vælg kilde. Testen åbner en lokalt erstattet kildeside med original URL og uden adgang til åbningssiden. Lokale og nationale udgivere samt ordrette navnetræf testes med kendte data. `country-news-expansion.browser.mjs` |
| C · Skift lag | Et klik på desktop. På mobil krævedes rul til rækken. Stedpanelet lukkede | Et klik på desktop eller to tryk på mobil. Valg, faneblad, zoom og bevidst forskydning bevares gennem to lag, tilbage/frem og ni analyseværktøjer. `globe-context.browser.mjs` |
| D · Skift profil | Detaljer og profil | Stadig to valg. Syv uafhængige indstillinger, kontrol af uændret liste og zoom samt nye test af grupperede markører. `globe-detail.browser.mjs` og `explore.browser.mjs` |
| E · Serie og Quant Lab | Fra Kurser og signaler krævede BTC-kort og Lab to valg samt rulning | Samme to valg. Åbn kilde er et ekstra valg. Før lå Lab-knappens bund 140, 214 og 602 px under dialogens bund. Nu er begge handlinger synlige ved alle tre bredder. Testen sammenholder 150 tids- og værdipar, aktiv, benchmark og kildehenvisning. `market-lab.browser.mjs` |
| F · Gendan sted | Globus, søgning, gemt udsnit | Samme tre valg. Lokal gendannelse omfatter nu det valgte sted, også efter panorering. Navn og privat valg følger ikke med et delt link. `globe-context.browser.mjs` |

Den udvidede axe-prøve registrerede 0 overtrædelser i 18 tilstande og 29 uafklarede regelvurderinger på tværs af tilstande. Kontrast over billedet og nogle synlige navne kræver menneskelig vurdering. Offline-fejl og nyt forsøg blev prøvet med blokeret arkiv. Den lokale HTML-forhåndsvisning blev testet ved 1440 og 390 px. Kildeåbninger i regressionstest og oversættelse bruger afgrænsede svar. Testen af sprogpakker dækker ikke alle browsere. En separat stikprøve bekræftede, at [Helsinkis originalside](https://www.hel.fi/en/news/client-fees-to-increase-from-the-start-of-2027) kunne åbnes. Ingen fysisk telefon, skærmlæser eller brugertest er gennemført.

Det lokale Windows-miljø afviser oprettelsen af sikkerhedstestens symbolske link med EPERM. Kontrollen er bevaret. Se den aktuelle Linux-kørsel under **Checks** på PR'en. Den lokale udgivelseskontrol var klar til menneskelig gennemgang med 71 af 74 kilder OK, to tilbageholdte kilder og seks reproducerede studier. Sikkerhedskontrollen havde nul blokerende fund og 48 gennemgangspunkter. Disse tal gælder det gemte udtræk.

## Gentag målingen

Installer de låste testpakker med `npm ci --prefix automation --ignore-scripts`. Angiv `CHROME_PATH` til Chrome. Fra den nye gren oprettes et uændret checkout med `git worktree add --detach ../baseline d23440d`. Kør derefter `node automation/ux-measure.mjs ../baseline ../comparison`. For øvrige kontroller følges [PR-kørslen](../../.github/workflows/review.yml) uden produktionsopdatering.

## Skærmbilleder

| Bredde | Før | Efter |
|---|---|---|
| 1440 × 900 | [![Før desktop](before-1440.png)](before-1440.png) | [![Efter desktop](after-1440.png)](after-1440.png) |
| 390 × 844 | [![Før mobil](before-390.png)](before-390.png) | [![Efter mobil](after-390.png)](after-390.png) |
| 320 × 568 | [![Før smal mobil](before-320.png)](before-320.png) | [![Efter smal mobil](after-320.png)](after-320.png) |
