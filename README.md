# QuantAtlas

Dansk markedsoversigt med interaktiv globus, energi, strategitest, forskning, læringsspor, investorprofiler og datakatalog. Den statiske side bruger publicerede dataudtræk. Der kræves ingen API-nøgler til at åbne den lokalt.

## Udforsk fra jordkloden

Brug **Søg efter land eller by** eller tryk F med fokus på kortet. Vælg et lag til venstre på store skærme. På mobilen åbner knappen med det aktive lag hele listen. **Værktøjer** samler de ti kortværktøjer i en søgbar menu. Under kortet findes også den samlede oversigt, billedarkivet og visningerne Atlas, Satellit og Signaler.

Vælg **Nyt** i stedpanelet for at undersøge udgivernes dækning. Et udgiversted fastslår ikke, hvor en hændelse fandt sted. Vælg **Markeder → Kurser og signaler** for at åbne en serie med observationstid, hentetid, kilde og evt. strategitest i **Quant Lab**. **Bibliotek** samler dokumentation og kilder. **Læring** har egne forløb og materialer.

[Ændringer, menuer og tilbageførsel](docs/explore/README.md) · [Målinger og før/efter-billeder](docs/explore/results.md) · [Produktgennemgang](docs/explore/benchmark.md)

## Terminal på computer

På en stor skærm kan du undersøge markedsserier ved siden af globussen. Vælg en række i **Markedsblik**, og flyt markøren hen over kurven eller brug piletasterne på skyderen. **Terminal** i topmenuen skjuler og viser panelet uden at nulstille kortet.

Brug blyanten til at vælge op til fem serier. Stjernen føjer en serie til **Følger** og den samme liste i Radar. Vælg f.eks. BTC/USD og sammenlign med ETH/USD. Åbn det store diagram for at se perioden, højeste og laveste værdi samt ændringen. **Kilde og data** åbner kilde, historik og eksport. [Læs om tidsgrundlag og test](docs/terminal.md).

## QuantAtlas 7.3 · Jordklode og agentteams

Jordkloden er det centrale arbejdsområde. Under **Detaljer** kan du vælge en samlet detaljegrad uafhængigt af zoom, vælge profil og justere syv uafhængige niveauer for etiketter, markører, ruter, gradnet, atmosfære, satellitdetaljer og bevægelse. Valgene påvirker visningen, ikke de bagvedliggende data. [Se ændringer og test](GLOBE_7_3.md).

Agenternes arbejdsdeling:

- **9 eksisterende drifts- og analyseagenter:** [fælles evidensprotokol og feedback](automation/agents/README.md).
- **5 defensive sikkerhedsagenter:** [sikkerhedsteam](automation/security/README.md), daglige read-only kontroller og PR-kontrol.
- **2 produktagenter:** [syntetisk brugertest og backlog-prioritering](automation/product/README.md), ugentlig read-only kørsel.
- **2 forskningsagenter:** [kildeopdagelse og videnskabelig gennemgang](automation/agents/RESEARCH_QUALITY.md), ugentlige, versionerede rapporter.
- **6 automatiske nyhedsroller:** [nyhedsteam](automation/news-maintenance/README.md) kontrollerer drift, datastruktur, rettigheder, budget, URL-afgrænsning og koordination før og efter den eksisterende opdatering.
- **1 releasekoordinator:** [samlet evidens- og offentliggørelseskontrol](automation/RELEASE_AUDIT.md) forbinder agenternes resultater og markerer også kontroller, der ikke er kørt.

**Guide** giver genveje til kildestatus, dækning, dataeksport, forskning og Quant Lab. Tastaturnavigation følger globussens placering, og udvidet visning har separate kontroller på små skærme. Under bevægelse bruger kortet en midlertidigt forenklet geometri; den fulde kortgeometri vender tilbage, når bevægelsen stopper. [Guide og kontroller](GLOBE_GUIDE.md).

[Gratis dataværktøjer](FREE_DATA_TOOLS.md) gør kildeoversigt, geografisk dækning, de valgte trafikberegninger og viste landerelaterede serier reproducerbare i CSV.

[Nyhedskortet](https://drdur88.github.io/quant-atlas-dk/#marked/nyhedskort) åbner nyhedspanelet ved valg af land eller udgiverby; øvrige byer findes via den lokale stedsøgning. Udgiversteder er ikke hændelsespositioner. [Globalt nyhedsoverblik](NEWS-SOURCES.md) viser originale, kildeangivne overskrifter fra dokumenterede flersprogede udgivelser. Brugeraktiveret oversættelse kræver understøttelse i browseren; tomme eller utilgængelige udgaver vises åbent. Kataloget rummer 30 gennemgåede udgaver fra 14 udgivere med 16 sprogmærkater, herunder kommunale kilder fra Helsinki og Bar-le-Duc. Officielle udmeldinger er ikke uafhængig journalistik; udgivelser på flere sprog tælles ikke som flere udgivere.

Den tidligere generelle verdensnyhedsindsamling er sat på pause, hvor genbrugsrettigheder ikke er bekræftet. Den tidligere markedsnyhedsvisning bruger nu kun offentligt tilgængelig EIA-analyse. Georadar viser daterede historiske optællinger, men den aktuelle konfliktindikator er sat på pause; manglende markering er ikke bevis for fravær af hændelser. [Kildeskift og historisk sammenlignelighed](LEGACY-NEWS-RIGHTS.md).

Ingen nye abonnementer, LLM-kald eller API-nøgler er nødvendige. Automatiske kontroller kan ikke bevise sikkerhed, faktisk brugeroplevelse eller fremtidige resultater. Agenterne publicerer ingen nye kilder eller ændrer modeller uden gennemgang. [Driftsbudget og kvotegrænser](REFRESH-BUDGET.md) beskriver konkrete gratis grænser, kildebegrænsninger, pause ved 429 og den interne størrelsesgrænse før publicering.

## QuantAtlas 4.0 · eksisterende værktøjer

Nedenstående beskriver den oprindelige funktionalitet. I 7.3 gælder det dokumenterede kildeskift ovenfor for nyheder og Georadar.

De ti værktøjer findes i **Værktøjer** ved jordkloden. Et værktøj kan have data om et andet område end kortets udsnit. Vælg selv, hvornår kortet skal flyttes. Tryk på et punkt for at vælge det, og brug **×** for at vende tilbage til de almindelige kortlag.

| Værktøj | Hvad kan du undersøge? | Datagrundlag og grænser |
| --- | --- | --- |
| [Tidsmaskine](https://drdur88.github.io/quant-atlas-dk/?tool=time#marked) | Afspil børstider, skibspassager, havneimport, tre energigrupper, centralbanker, afvigelser og omtale. | Ét udtræk pr. UTC-dag. Den viste dato på selve målingen kan være ældre. Børsuret beregnes ud fra den planlagte handelstid. Satellitbilleder har deres eget datovalg. |
| [Trafik](https://drdur88.github.io/quant-atlas-dk/?tool=traffic#marked) | Vælg skibe, fly eller begge og et sted. Vælg en markør for højde, fart, kurs, fartøjstype eller indberettet destination, hvor tilgængelig. | [Open Waters AIS](https://openwaters.io/ais/) og [AvioADSB](https://avioadsb.org/docs/api) i en radius på 100 km fra kortets midte eller et valgt område. Særskilt [Fintraffic AIS](https://www.digitraffic.fi/en/marine-traffic/) i det nordlige Østersøområde. |
| [Dækning](https://drdur88.github.io/quant-atlas-dk/?tool=coverage#marked) | Sammenlign tidsstemplede stikprøver fra 16 områder. Vælg **Skibe nu** for at dreje et globalt oversigtskort og åbne den lokale trafik. | To kilder, én eller ingen med friske positioner. Ukendt trafik ved manglende signal. Et lavt antal kan skyldes et hul i dækningen. |
| [Vejr](https://drdur88.github.io/quant-atlas-dk/?tool=weather#marked) | Se skydække, vindpile og nedbør. Undersøg stormspor, jordskælv og andre naturhændelser. | NASA GIBS, NASA EONET, USGS og Open-Meteo. Målinger og prognoser har egne tidspunkter. |
| [Trafikanalyse](https://drdur88.github.io/quant-atlas-dk/?tool=impact#marked) | Vælg en passage og slutdato. Forklar afvigelsen efter skibstype, se hvor mange passager der ville ændre markeringen og sammenlign med fem markedsserier. | [IMF PortWatch](https://portwatch.imf.org/), 28 passager og 210 døgn i arkivet ved lancering. Korrelation kan ikke fastslå årsag eller forudsige prisændringer. |
| [Georadar](https://drdur88.github.io/quant-atlas-dk/?tool=radar#marked) | Se om en af seks regioner har usædvanlig omtale af konflikter og sanktioner. | Andelen af overskrifter og antal medier sammenlignes med historiske udtræk. Nyhedsmængde siger i sig selv intet om alvor eller sandsynlighed. |
| [Handel](https://drdur88.github.io/quant-atlas-dk/?tool=flows#marked) | Sammenlign dansk import og eksport efter land, måned og varegruppe. Se også havne og skibspassager. | [Danmarks Statistik SITC2R4](https://www.statistikbanken.dk/SITC2R4) efter grænsepassageprincippet i løbende kroner. De geografiske buer angiver handelspartnere. Havne og passager kommer fra IMF PortWatch. |
| [Scenarier](https://drdur88.github.io/quant-atlas-dk/?tool=scenario#marked) | Vælg Suez, Bab el-Mandeb, Panama eller Øresund. Justér blokering, varighed, omdirigering og fart. | Skematiske ruter og de seneste syv dages observerede passagetal i udtrækket. Resultater er følsomhedsberegninger under de valgte antagelser. |
| [Forklar AI](https://drdur88.github.io/quant-atlas-dk/?tool=xai#marked) | Se Shapley-bidragene til seriens score, et alternativt sidste datapunkt hvor muligt, modelvægte og datakilde. | Modellen kører lokalt. Forklaringen vedrører den beregnede score. Flere serier kan være knyttet til samme udgiver eller sted. |
| [3D-terræn](https://drdur88.github.io/quant-atlas-dk/?tool=terrain#marked) | Flyv fra Mont Blanc til København. Drej, vip, zoom og vend tilbage til jordkloden på det valgte sted. | MapLibre GL med [EOxCloudless 2016](https://cloudless.eox.at/), [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) og [OpenFreeMap](https://openfreemap.org/). Bygninger er forenklede OSM-modeller med varierende dækning og delvist anslåede højder. Kræver internet og WebGL 2. |

### Del et udsnit

Brug **Del** i analysepanelet. Linket indeholder position, zoom, kortlag, eventuelle satellitdatoer og værktøjets offentlige valg. Linket genåbner valgte arkivtidspunkter, så længe de findes i arkivet. Dagens seneste udtræk kan erstatte et tidligere udtræk. Den viste dato er afgørende. Aktuelle tal og prognoser hentes igen. Private bogmærker, navne, lokale spor og noter følger ikke med. 3D-terræn åbner separat.

### Trafik og dækning

- Brug **Trafik → Begge → Hent trafik** for et lokalt udsnit. Skibe hentes ved valg af område. Fly kræver et aktivt valg. Med automatisk opdatering tages op til ti målinger med ét minuts mellemrum. Historik og spor findes i den åbne visning og forsvinder, når området eller trafiktypen ændres, eller panelet lukkes. Søg for at finde et fartøj blandt flere end de 300 viste punkter. Valgfri fremskrivning gælder højst 180 sekunder for skibe og 45 sekunder for fly. Positioner fra fremskrivningen indgår aldrig i historikken.
- **Skibe nu** bruger fire [Open Waters-vektorfelter](https://openwaters.io/api/ais/), med rapporter på højst fem minutter ved dannelsen. Ved lav zoom udelader udbyderen punkter i tætte områder. Kortet henter nye felter hvert 30. sekund i højst ti minutter pr. start. Der er ingen garanti for dækning på åbent hav. [Kildedækningen ændres 1. januar 2027](https://openwaters.io/updates/ais-coverage-is-changing/). Open Waters meddelte 17. december 2026, at AISHub og aisstream.io udgår. Udbyderen angav ikke præcist kl. eller tidszone; QuantAtlas bruger 1. januar 00 UTC som konservativ analyse- og filtergrænse. Kendte AISHub-tags accepteres ikke efter grænsen; aisstream og ukendte tags var allerede udelukket. Andre godkendte tags og fly er uændrede. Historiske optællinger beholdes; skibsændringer på tværs af kildeskiftet vises ikke, og faktisk ændring i dækning eller trafik er ikke påvist.
- GitHub Actions tager normalt hver tredje time en stikprøve i 16 områder med 100 km radius. De første testmålinger er taget tættere på hinanden. `history/coverage.json` indeholder højst 240 stikprøver. For hvert område står skibe først og fly sidst. Hver post er antal forskellige identifikatorer, medianalder i sekunder og tidspunkt i millisekunder siden 1970 UTC. Null angiver kildefejl eller opbrugt kvote. Nul betyder ingen gyldige positioner, og omfanget af trafikken er derfor ukendt. Kun positioner fra de seneste fem minutter for skibe og det seneste minut for fly med rapporteret højde tæller med. Der lægges ingen rå fly- eller skibspositioner i GitHub.
- [Open Waters AIS](https://openwaters.io/ais/faq/license/) · Data før den anmeldte grænse: [AISHub contributors](https://www.aishub.net/). Indeholder oplysninger fra Open Waters AIS volunteer database og [adsb.lol](https://www.adsb.lol/docs/open-data/api) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). De afledte [optællinger](history/coverage.json) kan hentes under ODbL 1.0. Mulige kilder omfatter [BarentsWatch](https://www.barentswatch.no/en/articles/api-terms-and-conditions/), [Kystverket](https://www.kystverket.no/) under [NLOD 2.0](https://data.norge.no/nlod/en/2.0) og [Fintraffic / Digitraffic](https://www.digitraffic.fi/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Data: [AvioADSB](https://avioadsb.org/) ([CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)). Fly filtreres og vises på kortet. Den gratis flytjeneste er til personlige projekter, undervisning og forskning, højst 100 anonyme kald pr. netværk pr. UTC-døgn. [Vilkår for flydata](https://avioadsb.org/terms). Kilderne til lokale fly og arkivets optællinger er forskellige.

### Afvigelser, priser og vejr

- `history/impact.json` indeholder daglige passager opdelt i containere, tørlast, stykgods, ro-ro og tankskibe, når alle kategorier findes. Typen siger ikke, hvad et givent fartøj medfører. Scoren sammenligner en hel uge med de 12 foregående, adskilte uger. Grænsen er ±2,5 stikprøvestandardafvigelser. Beregningen kræver 91 dage, mindst fem ugentlige passager i gennemsnit og en reference med variation. Bidragene før afrunding summerer til forskellen fra gennemsnittet. For markeder bruges ugentlige procentændringer, seneste pris op til tre dage før hver uges slutning og mindst otte komplette par til Pearsons korrelation.
- [NASA GIBS](https://worldview.earthdata.nasa.gov/) viser Aqua MODIS skydække i dagslys, senest foregående UTC-dag. En dato kan vælges fra 3. juli 2002. Manglende data er tonet mørkt. [Open-Meteo](https://open-meteo.com/en/terms) leverer lokale timeprognoser 24 timer frem på op til 25 punkter, filtreret og afrundet under CC BY 4.0. [NASA EONET](https://eonet.gsfc.nasa.gov/docs/v3) viser åbne naturhændelser med koordinater fra de seneste 14 døgn. [USGS](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) leverer jordskælv fra magnitude 4,5 det seneste døgn.
- De nye funktioner kræver ingen køb, abonnementer, personlige API-nøgler eller modtagerudstyr. Gratisadgang til bl.a. Open Waters og Open-Meteo forudsætter ikke-kommerciel brug inden for kvoterne. Tjenesterne kan være utilgængelige. Når du åbner et eksternt lag, sendes de nødvendige kortkoordinater til datakilden.
- `history/globe.json` bevarer de seneste 180 udtræksdage. De første data er rekonstrueret fra offentlige Git-versioner af `world.json` fra 11. december 2026 og de tilsvarende arkiverede måleserier. Dagens sidste udtræk erstatter det tidligere udtræk fra samme UTC-dag. Historiske afvigelser beregnes med 3.0-modellen på de dengang registrerede tal.
- Georadar bruger et 24-timers udsnit af højst 130 overskrifter. Et nøgleordsfilter finder konfliktomtale. 80 % af den robuste afvigelsesscore stammer fra andelen af alle overskrifter, 20 % fra antallet af medier. En markering kræver mindst syv tidligere brugbare dage, tre omtaler, to medier og en score på mindst 2,5. Kildernes udvalg og overlappende tidsvinduer påvirker indikatoren. Grænser og minimumsskala står i værktøjet.

## Start på jordkloden

Åbn [QuantAtlas](https://drdur88.github.io/quant-atlas-dk/#marked) og tryk på et land for at se tilknyttede børser, målinger og nyheder. Hvis landet ikke er dækket, angiver panelet, hvilke oplysninger der mangler. Du kan vende tilbage til jordkloden fra alle sektioner med logoet eller globusikonet.

- **Find sted** søger lokalt blandt 237 lande og områder, 1.533 byer, koordinater og punkter på kortlagene. Gem et navngivet udsnit i browseren, eller kopiér et link til position, zoom, visning, kortlag og eventuelle billeddatoer. Det private navn følger ikke med.
- **Satellitarkiv** viser ét døgn eller sammenligner to døgn med en skyder. Prøv [Øresund 14. og 15. juli 2025](https://drdur88.github.io/quant-atlas-dk/?globe=55.675,12.569,65,earth&sat=2025-07-14,2025-07-15#marked). Datoerne gælder kun satellitbillederne. Hvert marked og hver måling har sin egen tidsangivelse.
- NASA GIBS leverer daglige VIIRS-billeder fra NOAA-20 fra 24. februar 2018 med forbehold for skyer, mørke og huller i dækningen. I Earth hentes også et statisk terræn- og havdybdekort ved mindst 5× zoom med sollys slået fra. Disse lag kræver internet. Mislykkes billedhentningen, vises en besked og det lokale Blue Marble-grundkort fra august 2004. Zoom er en forstørrelse af kortet og giver ingen gadefotos.
- **Sollys** beregner dagslys og skygge. Bylys kommer fra NASA Black Marble 2016 og kan derfor ikke bruges til at vurdere aktuelle strømafbrydelser. [Billedkilder og rettigheder](globe-licenses.txt).

## Dashboard og analyser

- Åbn [Mit dashboard](https://drdur88.github.io/quant-atlas-dk/#radar/overblik). Brug **Tilpas** til at vælge hovedserie og paneler, eller opret flere navngivne dashboards i rullemenuen. Stjernerne deler favoritliste med Morgenblik og Afvigelser.
- Indstillinger i toppen gemmer tema, startside og niveau i den aktuelle browser. Explorer forklarer observationerne i almindeligt sprog, Analyst fremhæver statistikken, og Quant viser beregninger og parametre. Niveauet ændrer præsentationen, mens beregningerne er de samme. Nulstil visning lader favoritter, dashboards og journal stå.
- [Sammenlign](https://drdur88.github.io/quant-atlas-dk/#radar/sammenlign/15/92) har fælles markør, zoom og delbare udsnit. To serier skal have samme målefrekvens og mindst tre sammenfaldende tidspunkter. Udsnit med nul eller negative værdier vises i egne enheder. Analyst og Quant kan hente udsnittet som CSV og se korrelationen mellem ændringer ved mindst ti par med variation.
- [Agentcenter](https://drdur88.github.io/quant-atlas-dk/#radar/agenter) viser den seneste udgivne driftsrapport og analyserapport. Vælg Drift eller Analyse for at se, hvad den enkelte agent har fundet. Under [Agentanalyser](https://drdur88.github.io/quant-atlas-dk/#radar/analyser) kan du skifte mellem Kort fortalt, Statistik og Metode.
- Jordkloden er den nye standardstartside. Vælg eventuelt Mit dashboard igen under Indstillinger. Direkte links har forrang for din valgte startside. På globussen kan du skjule værktøjerne, mens du beholder kortlag, zoom og nåle.

## Automatisk vedligeholdelse

[Driftsrapport](history/maintenance.md) · [De fire agenter](automation/agents/) · [GitHub Actions](https://github.com/drdur88/quant-atlas-dk/actions/workflows/pages.yml)

Hver tredje time kontrollerer Data Guardian observationerne, Source Engineer forsøger at genoprette afbrudte hentninger, og Quant Auditor efterprøver statistik og strategier. Chief Maintainer samler fundene og standser udgivelsen ved kritiske fejl. Agenterne kører i GitHub Actions med lokale modeller. Rapporten opdateres sammen med de testede data.

## Prøv et forløb

- **Markedsblik** · Klik på en af de fem målinger for at se historik, observationsdato og kilde. Vælg **Tilpas** for at ændre rækkefølge og udvalg. Den viste ændring gælder siden den foregående observation i den enkelte serie. Observationerne kan have forskellige datoer og frekvenser.
- **Energi** · Åbn `#energi/el/DK1/1/DK2` for at sammenligne elprisområderne vest og øst for Storebælt. Vælg en periode, og hent de viste serier som CSV.
- **Quant Lab** · Vælg en observation i strategitesten, åbn forklaringen, og gå videre til markedsregimet. En delt adresse fastholder indstillinger og tidspunkt, så længe observationen stadig indgår i det rullende dataudtræk.
- **Videnscenter** · Start ved `#viden/signal/forloeb/test` og gå fra et signal til en backtest. Forskning, begreber og strategier har hver deres direkte links.
- **People** · Åbn `investorer.html#profil/Howard%20Marks`. Vælg en forbindelse i netværket, og fordel point mellem personer. Fælles temaer er redaktionelle vurderinger. Pointene angiver vægten i dit eget udvalg.
- **Datakatalog** · Åbn en kilde, følg dens status, eller sammenlign op til tre kilder. Under **Samlinger** finder du kilder grupperet efter analyseopgave.

**Ctrl K** eller **⌘ K** åbner den fælles søgning. **Gemte** viser kilder, opslag, artikler, læringsspor, den gemte strategi og dine valgte profiler. Valgene opbevares i browseren på det aktuelle domæne.

## Learning Paths

Åbn **Academy** og vælg **Læringsforløb** eller [Learning Paths på QuantAtlas](https://drdur88.github.io/quant-atlas-dk/#learning-paths). Vælg mellem 18 karrierespor og 9 færdighedsspor, eller søg efter et emne. De 50 lektioner går igen i flere spor. Når du markerer en lektion som gennemført, tæller den i alle spor, hvor den indgår. Niveau og tidsforbrug er vejledende.

- [Sammenlign Quant Researcher og Financial Data Scientist](https://drdur88.github.io/quant-atlas-dk/#learning-paths/compare/quant-researcher/financial-data-scientist) for at se fælles emner og forskelle.
- Find [gratis ressourcer](https://drdur88.github.io/quant-atlas-dk/#learning-paths/resources) på dansk og engelsk. Filtrér på spor, format og sprog, eller søg på udbyder og emne. Fra hvert spor kan du åbne en oversigt med materialer i samme rækkefølge som på kortet. Der er ét ekstra link pr. lektion og ni længere forløb. Materialet kan åbnes uden login. Særlige krav til fx aflevering fremgår af kortene.
- Vælg **Kort** eller **Liste**, løs en opgave og prøv quizzen. Hver lektion har en faglig kilde og en genvej til et relevant værktøj eller opslag.
- Afslut med sporets projekt. Åbn en kladde i Radars journal, tilføj din konklusion og gem selv noten.
- Gem spor med bogmærket. Fremskridt og valg gemmes lokalt i browseren. Delte links åbner det valgte emne uden dine personlige fremskridt.

## Radar

Radar er fordelt på Overblik, Intelligence, Quant Lab og Research. Smalle skærme har en rullemenu til de 16 visninger på Radars undersider. De samme funktioner kan åbnes fra den fælles søgning.

| Start | Hvad kan du gøre? |
| --- | --- |
| `#radar` | Læs Morgenblik. Vælg serier under Afvigelser og markér den aktuelle rapport som læst. Næste gang vises ændringer i de seneste målinger. Rapporten kan hentes som tekst. |
| [Agentanalyser](https://drdur88.github.io/quant-atlas-dk/#radar/analyser) | Fem agenter gennemgår forskning og tester hypoteser om prisudsving. Sammenlign fejl, undersøg SHAP-bidrag, følg på forhånd registrerede prognoser og hent testdata i CSV. [Se metode og begrænsninger](automation/agents/). |
| `#radar/afvigelser/14` | Undersøg VIX med robust afvigelse, CUSUM, Isolation Forest og Local Outlier Factor. Se de tre inputfaktorers Shapley-bidrag og beregn scoren med en alternativ sidste værdi. |
| `#marked/afvigelser` | Find geografisk tilknyttede serier på globussen. Markøren viser den højeste aktive score for stedet. Markedssted, udgiver eller region kan være fælles for flere serier. |
| `#radar/arena/14` | Sammenlign fire modeller og deres vægtede score med grundraten for store udsving. Skift mellem historiske trin og forhåndsregistrerede modelresultater. |
| `#radar/overvaagning/14` | Følg ændringer, nye markeringer, kildesvigt og rettelser. Opret din egen grænse for en måling. |
| `#radar/portefoelje` | Tilføj positioner og afprøv, hvordan ændringer i en faktor påvirker den beregnede værdi i DKK. Åbn også en simulering direkte fra Scenarier. |
| `#radar/netvaerk/chokepoint6` | Åbn netværket fra Hormuzstrædet, justér et chok og redigér hver antagelse. Kun udgangspunktet og de viste referenceserier kommer fra målinger. Pilene og virkningerne er regneeksempler. |
| `#radar/test/15/momentum` | Byg, test og gem en regel. Forslag rangeres kun på udviklingsperioden. Se en senere testperiode, gebyrer for egnede prisserier, bayesianske træfsandsynligheder og opfølgning efter registrering. |
| `#radar/relationer/14` | Sammenlign tidsforskudte ændringer med en ekstra kontrolserie og se, om mønstret holder i en senere periode. Udforskningen dokumenterer ingen årsag. |
| `#radar/replay/11` | Afspil en serie, vælg det arkiverede udtræk, vis rettelser og eksportér historikken frem til et valgt tidspunkt. |
| `#radar/ejerskab` | Sammenlign originale 13F-HR-indberetninger fra Berkshire Hathaway og Himalaya Capital. Visningen knytter antal og værdier til kvartal, indberetningsdato og SEC-kilde. Den beskriver forvalterens indberetning, ikke personlige handler. |
| `#radar/forskning` | Find mulige forsøg ud fra artikeltitler og metadata. Gem emner, åbn artiklen og afprøv en beslægtet regel. Forslaget er ikke en reproduktion af studiet. |
| `#radar/journal` | Gem en analyse, beslutning eller prognose. Tilføj opfølgning, og eksportér eller indlæs en JSON-kopi. Journal, emner, læsestatus og gemte regler findes kun i din browser på det aktuelle domæne. |

### Fra globus til portefølje

Åbn **Markedsblik → Skibsruter → Hormuzstrædet**, justér chokket i Scenarier, og send det til Portefølje. Beløb og følsomheder er dine egne antagelser. Positionsværdier opdateres manuelt. En manglende valutakurs udelader totalen, så en delsum ikke forveksles med hele porteføljen. Positioner, noter og egne alarmer bliver i den lokale browser. Porteføljen og journalen har hver sin JSON-eksport.

Opdateringen på `main` registrerer de seneste 4.000 ændringer i `monitor.json`, også når siden er lukket. Dine regler anvendes på den tilgængelige log i browseren. Browsernotifikationer kræver tilladelse og en synlig fane. Der leveres ingen pushbeskeder til en lukket browser.

### Hvilke resultater kan sammenlignes?

- **Morgenblik** adskiller serier med daglige eller hyppigere målinger fra langsommere serier. Markér hver gruppe som læst for sig. **Kildestatus** viser den estimerede frekvens, observationens alder ved udtræk og op til 30 forskellige henteforsøg pr. kilde. Et udtræk over seks timer får en særskilt bemærkning i Radar.
- **Hypotesetest** bruger de første 70 % af serien til at udvælge og rangere regler. På den senere periode vises antallet af signaler og træf mod grundraten. Holms metode korrigerer de ensidige Fisher-test for samtlige afprøvede regler i hver periode. En positiv forskel er i sig selv utilstrækkelig. Tidsafhængighed mellem observationer kan påvirke testene. En regel, som vælges efter at have set testperioden, bør følges på nye observationer.
- **Modelarena** tester trinvist på den historik, der vises. Den særskilte fremadtest gemmer modelresultater i `arena/index.json`, inden udfaldet kendes. Nye udfald gemmes pr. måned. Hvis næste værdi er dateret før eller ved registreringen, eller seriens definition skifter, springes vurderingen over. Selve registreringen er ikke et testresultat.

### Hvornår kendte vi en observation?

Hver planlagt opdatering beregner en fælles oversigt over afvigelser, regeltest og forskning. Morgenblik tilpasses i browseren, når siden åbnes. Der udsendes ingen e-mails. Tider for markedsdata og publicering kan være forskellige.

`history/index.json` peger på en fil pr. UTC-måned med et komplet startudtræk og efterfølgende ændringer. Historik kan skifte mellem måneder og vise rettelser. Det første udtræk 11. december 2026 indeholder 5.088 observationer. Tidligere observationer kan allerede være revideret. Kun fra den første registrering kan man se, hvad QuantAtlas faktisk havde gemt.

`archive.json` indeholder en hurtig kopi af op til 240 udtræk og højst 3 MB. Journalen og Morgenblik kan hente ældre resultater i månedsarkivet. En prognose vurderes mod den første tilgængelige observation fra og med fristen i et senere gyldigt udtræk. Resultatet gemmes lokalt og fastholdes ved senere rettelser. Mangler arkivdækning, vises det særskilt. Gemte hypoteser følger retningen i de først registrerede observationer efter registrering.

Den eksisterende `SEC_CONTACT` bruges til automatiske opslag i SEC. Uden den eller ved afviste kald bevares de sidst kontrollerede indberetninger. De direkte links i Ejerændringer peger på de oprindelige dokumenter.

## Udforsk globussen

Prøv **Skibsruter** i stor visning. Søg efter Øresund, vælg **Fastgør på globussen** og derefter **Mål afstand**. Søg efter Gibraltarstrædet og vælg **Brug som slutpunkt**. **Vis begge** tilpasser udsnittet til de to steder. Afstanden er storcirkelafstanden på en kugle. Lysene på linjerne illustrerer udvalgte ruter og angiver hverken skibenes positioner eller deres sejlretning.

- Træk for at dreje. Brug hjul, to fingre, dobbeltklik på kortet eller zoomskyderen. Hold **+** eller **−** nede for trinløs zoom fra 1× til 96×.
- Hold på kortet i et halvt sekund for at sætte en nål. Nåle og udsnit bevares ved kortlagsskift. Et eksplicit regionsvalg flytter udsnittet. Nålene nulstilles ved genindlæsning.
- **Sollys** simulerer dag og nat op til 12 timer før eller efter nu. Tidspunktet vises i dansk tid. Børsuret og markedsdataene ændres ikke. **Grænser** viser landegrænser. Kystlinjer og landenavne er omtrentlige.
- Med fokus på globussen drejer piletasterne kortet. Shift giver mindre trin. L åbner landet i midten, P fastgør midtpunktet, mellemrum styrer rotation, og Home gendanner kortlagets udsnit. Escape afbryder en måling eller lukker den store visning.

## Forhåndsvisning uden installation af pakker

Kør `node automation/preview.mjs` fra projektmappen, og åbn `automation/preview/index.html` i en moderne browser. Behold `investorer.html` i samme mappe. Filerne indeholder projektets gemte udtræk og interaktive visninger. Livekurser og Google Maps 3D er slået fra. Friske trafikdata, vejr, 3D-terræn og satellitarkiv kræver onlineudgaven. Trafikanalyse og gemte dækningsmålinger er med i forhåndsvisningen. Personlige data i en lokal forhåndsvisning deles ikke automatisk med den udgivne side.

## Lokal kørsel

Start en HTTP-server i mappen over projektet med `python -m http.server 8123 --bind 127.0.0.1`. Åbn [QuantAtlas lokalt](http://127.0.0.1:8123/quant-atlas-dk/). Hvis mappen har et andet navn, skal du også ændre stien i adressen. Siden bruger ES-moduler og henter JSON via HTTP.

## Test og udgivelse

Fra projektmappen installerer `npm ci --prefix automation --ignore-scripts` testafhængighederne. Brug Node 24, og sæt `CHROME_PATH` til den installerede Chrome-fil, eller installer Playwrights Chromium. Kør beregningstest med `node --test automation/*.test.mjs`. Kør `node automation/check.mjs`, mens serveren kører. Testen bruger mappen `site/quant-atlas-dk`, hvis den findes, og ellers projektmappen. `ATLAS_URL` kan sættes til en anden lokal basisadresse med afsluttende skråstreg.

Ved pull requests mod `main` tester `review.yml` det gemte udtræk og bygger en forhåndsvisning, der kan hentes fra kørslen. Den bruger læseadgang til projektet og publicerer ingen sider.

På `main` klargør `pages.yml` data, tester siderne og udgiver til Pages ved ændringer, planlagte kørsler hver tredje time og manuelle kørsler. Websiden indeholder statiske filer fra roden samt `history/` og `arena/`. Datakildernes opdateringsjob ligger i `automation/`.

**Opdatér** genindlæser de senest publicerede data. Observationstid, hentetid og sidens indlæsningstid kan være forskellige. De direkte handelsstrømme under **Kurser og signaler** er adskilt fra de historiske målinger.

## Kurser, historik og datakilder

- På **Markedsblik** viser oversigten det seneste publicerede udtræk. Kryptotal i oversigten er timelukninger. **Kurser og signaler** åbner fire handelsstrømme. Et grønt Live betyder en handel inden for 45 sekunder. Ved stilstand skifter kortet til seneste gemte timelukning. Et tryk åbner altid historikken.
- Energi og de historiske signaler anvender samme beregning i `signal-statistics.mjs`. Den seneste værdi vurderes i forhold til stikprøvens standardafvigelse for de 20 forudgående værdier. En konstant serie giver ingen z-score. Kontroller også observationstid, valuta og enhed.
- Sidemenuen bliver på små skærme til en bundmenu med Overblik, Intelligence, Quant Lab, Research og Academy. Ved første indlæsning af Radar udgør det seneste gyldige udtræk udgangspunktet for nye hændelser. Ældre hændelser forbliver tilgængelige. En eksisterende læsestatus bevares.

### Når en dataleverandør er utilgængelig

`automation/feeds/public-sources.mjs` vælger en offentlig kilde til samme måling, hvis den primære tjeneste kræver en nøgle, der mangler. Aktive alternativer vises med kildeangivelse i Kildestatus og i målingens detaljevindue. Følgende koblinger gælder.

| Måling | Uden primær nøgle |
| --- | --- |
| Første amerikanske ledighedstal | BLS, tabel A-1, eller sammenligning af de daterede UNRATE-udgivelser hos ALFRED. Historikken opbygges måned for måned. |
| Real BNP-vækst i USA | BEA via FRED, A191RL1Q225SBEA |
| Detailhandel og restauranter i USA | Census Bureau via FRED, RSAFS |
| Aktive britiske PLC-selskaber | Companies House, samlet antal i den offentlige søgning |
| DK1 i EUR/MWh | Energinet, DayAheadPriceEUR |
| Amerikansk majspris pr. bushel | USDA ERS, Feed Grains Yearbook tabel 9 |
| TRACE | [FINRA](https://developer.finra.org/specific-terms-fixed-income-data) kræver særskilt adgang og stiller betingelser for deling. Automatisk offentlig hentning er sat på pause, også hvis der findes en nøgle. |
| International rig count | [Baker Hughes](https://rigcount.bakerhughes.com/rig-count-faqs/) offentliggør månedstal; automatisk hentning er sat på pause efter HTTP 403 og uafklarede genbrugsvilkår. Senest gemte tal og fejl bevares. |

Se [gennemgangen af de to kilder på pause](MARKET-SOURCE-HOLDS.md). Konfigurér kun eventuelle tilladte og gennemgåede nøgler som GitHub Actions-secrets. Koden foretager ét ekstra forsøg ved udvalgte midlertidige fejl. Hvis tjenesten beder om mere end 15 sekunders ventetid, afventes næste planlagte kørsel. De manuelt kontrollerede novembertal i `automation/feeds/checked-months.mjs` vises med kilde og kontroldato ved udfald. For den nu satte-på-pause rigkilde bevares kun det allerede gemte novembertal. De ændrer hverken fejlstatus, seneste vellykkede hentning eller signaler. Mislykkede forsøg bevarer tidligere observationer med deres oprindelige datoer og vises særskilt i Kildestatus.
