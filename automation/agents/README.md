# QuantAtlas · forskning og vedligeholdelse

## De fem forskningsagenter

[Åbn Agentanalyser](https://drdur88.github.io/quant-atlas-dk/#radar/analyser) · [Seneste rapport som JSON](../../history/research.json) · [Tidligere udgivelser](https://github.com/drdur88/quant-atlas-dk/commits/main/history/research.json)

De fem agenter arbejder efter datakontrollen ved hver kørsel af `automation/refresh.mjs`. De bruger de eksisterende offentlige prisserier og artikelfeeds. Der er ingen ekstra tjenester eller abonnementer. Beregningerne kører lokalt på GitHub-runneren. Både positive og negative resultater offentliggøres. Ingen agent handler med penge eller ændrer kode.

### 1. Research Analyst

Agenten gennemgår titler og tilgængelige resuméer fra arXiv samt metadata fra Crossref og OpenAlex. Den registrerer nøgleord om emner, metoder og validering. Hyppigheden af hvert emne i det aktuelle udvalg bruges til at vægte sjældne emner højere. Dato, metodeoplysninger og variation indgår i udvalget af op til fem artikler. Kun emnemarkører gemmes fra resuméerne. Rapporten angiver belægget for hver omtale. Der foretages ingen fagfællebedømmelse eller automatisk reproduktion af de enkelte studier.

### 2. Hypothesis Generator

Første protokol omfatter spotpriser på WTI, Brent og Henry Hub samt timelukninger for BTC/USD, ETH/USD og SOL/USDT. Udsving måles som den absolutte procentvise ændring fra én observation til den næste. Retningen er udeladt. Der kræves mindst 130 brugbare priser i en sammenhængende serie.

Hver hypotese sammenligner en prognosemodel med medianen af tidligere udsving. Ved tidspunkt t indgår seneste udsving og gennemsnittet af de fem foregående. Som tredje input afprøves gennemsnittet af de ti ældre udsving samt udsvinget i hvert andet marked i samme gruppe over det nøjagtig samme interval. Kandidater med over 15 procent manglende værdier i udviklingsperioden udgår. Manglende sammenligninger erstattes med gennemsnittet af de kendte træningsværdier i den pågældende beregning.

Kun perioden fra omtrent 50 til 70 procent af datarækkerne bruges til at vælge tredje input. Modellen med lavest gennemsnitlig absolut fejl på denne indre test vælges. En række udelades ved grænsen, så sidste anvendte udfald foreligger, før den ydre test begynder. De aktuelle artikler kan give faglig kontekst. De bestemmer hverken modelvalg eller historiske udfald.

### 3. Strategy Scientist

Med data til tidspunkt t forudsiges udsvinget fra t+1 til t+2. Ved hvert trin trænes modellen på ny med de udfald, hvis slutdato er højst t. Den kombinerer de tre input med medianen af de hidtidige træningsudfald. Vægtene er ikke-negative og summerer med medianens vægt til én. Modellen minimerer kvadreret fejl med L2-straf via 160 projicerede gradienttrin. Styrken er 1 procent af sporet af designets Gram-matrix efter fratrækning af medianen.

Den ydre test omfatter de sidste cirka 30 procent. Hvert sammenligningspar bruger samme udfald. Forbedring i procentpoint er medianens gennemsnitlige absolutte fejl minus modellens. Historikken kan indeholde revisioner. Især de daglige energiprisers observationsdatoer kan ligge før udgivelsen. Testen måler prognosefejl og siger intet direkte om handelsafkast.

### 4. Explainable AI

Agenten beregner eksakte interventionelle SHAP-bidrag for den lineære model med træningsdata som reference. Hvert bidrag er vægten ganget med afstanden til træningsgennemsnittet. Bidragene plus gennemsnitsprognosen skal genskabe skønnet. En kontrafaktisk kontrol søger den mindste ændring relativt til det observerede interval, hvor én tidligere set inputværdi flytter skønnet til den anden side af medianen. De øvrige værdier fastholdes. Kombinationen er ikke nødvendigvis realistisk, og bidragene angiver ingen årsagsvirkning.

### 5. Devil’s Advocate

Den ensidige bloktest bruger 8 til 14 sammenhængende blokke af parrede fejlforskelle, mindst 32 observationer og alle mulige fortegnsskift. Den forudsætter uafhængige og symmetriske blokbidrag under nulhypotesen. Ved langvarig afhængighed kan p-værdierne være misvisende. Holm-korrektion dækker de valgte hypoteser i den enkelte rapport. Gentagne udgivelser med overlappende data udgør ikke uafhængige bekræftelser.

Betegnelsen **Robust i historisk test** kræver en korrigeret p-værdi på højst 0,05, en forbedring i begge halvdele af testen og en forbedring efter fjernelse af den mest gunstige observation.

### Opfølgning på nye data

Kun timekurserne for krypto bruges til denne opfølgning. Tidspunktet for registrering er dataudtrækkets tid i UTC. Der kræves mindst fem minutter til målintervallets start. Webudgivelsen kan ske senere. En senere kørsel kontrollerer det nøjagtige interval på én time. Første skøn, første reference og første registrerede udfald bevares. Uafgjorte prognoser, hvor timer mangler, tæller ikke med i den målte fejl. De seneste 120 registreringer pr. marked opbevares i rapporten. Git gemmer ældre rapporter. Opfølgningen gælder den løbende modeludvælgelse, som kan vælge forskellige input over tid.

Startudgaven indeholder kun en historisk test. En lokal gentagelse tilføjer ingen forhåndsregistrerede prognoser. Kør fra roden på det ønskede datacommit for at kontrollere rapporten.

```sh
node automation/agents/publication.mjs | cmp - history/research.json
```

## De fire driftsagenter

De fire agenter følger hver kørsel af [Pages](../../.github/workflows/pages.yml) på main. Den planlagte kørsel er hver tredje time ved minut 17 i UTC. Et push på main eller en manuel kørsel starter samme kontrol. En kørsel kan blive forsinket af GitHub Actions.

[Seneste driftsrapport](../../history/maintenance.md) · [Kørsler og fejl](https://github.com/drdur88/quant-atlas-dk/actions/workflows/pages.yml) · [Kildestatus](https://drdur88.github.io/quant-atlas-dk/#marked/kildestatus)

## Hvad sker der ved en fejl?

| Agent | Handler selv | Sender til gennemgang i rapporten |
| --- | --- | --- |
| Data Guardian | Kontrollerer tider, datatyper, enheder, opdateringsfrister og revisioner. Isolerer en enkelt beskadiget serie, hvis den tidligere version stadig består kontrollen. | Prisspring, manglende timer og forældede målinger. |
| Source Engineer | Prioriterer op til to ekstra offentlige læsninger ved nye forbindelsesfejl. Kontrollerer parallelle observationer fra Energi for WTI og DK1. | Ved formatfejl angiver den læser, testforslag og mulige beslægtede kilder i kataloget. Afvist adgang forbliver synlig. |
| Quant Auditor | Genberegner z-scorer uafhængigt. Kontrollerer Energi og Marked ved samme tidsstempel og enhed. Kører strategier igen efter ændring af fremtidige priser. | Signaler med ugyldigt grundlag og strategier med fremtidsviden stopper udgivelsen. |
| Chief Maintainer | Prioriterer opgaver, husker gentagelser, kontrollerer reparationer og afgør, om browsertesten må starte. | Kritiske fund står i GitHub Actions. Åbne fund og udførte handlinger vises i rapporten. |

Alle modeller kører på GitHub-runnerens CPU i Node.js. Agenterne bruger ingen sprogmodel, betalt modeltjeneste eller ekstra adgangsnøgle. De eksisterende nøgler til dataleverandører anvendes stadig af de tilknyttede læsere. Agentkoden skriver hverken programkode, adgangsnøgler eller repoindstillinger. Forslag til ændrede metoder, nye kilder og rettelser af læsere bliver liggende til manuel gennemgang.

## Beslutningsgrundlag

- **Usædvanlige observationer.** En lokal Isolation Forest med 48 træer lærer af tidligere absolutte ændringer og afstand til den rullende median. Seneste observation holdes ude af træningen. En score på mindst 0,60 og en ændring over tre gange det største tidligere trin giver en advarsel. Prognoser, korte serier og serier med utilstrækkelig variation springes over. En afvigelse kan skyldes en virkelig begivenhed.
- **Hentefejl.** En model med nærmeste naboer lærer af overgange i de foregående højst 30 henteforsøg pr. kilde. Den bruger seneste resultat, længden af den aktuelle række og andelen af vellykkede forsøg over fire og op til 15 målinger. Målet er udfaldet af næste hentning. Det er et skøn til prioritering, og modellen kan tage fejl. Uden nok historik benyttes neutral prioritet. Lighed i kataloget beregnes med IDF-vægtet cosinuslighed mellem emneord. Et navnematch eller fælles emne er aldrig tilstrækkeligt til at skifte kilde automatisk.
- **Strategier.** På serier med tilstrækkelig historik afprøves trend, momentum og ridge-regression. Strategierne genberegnes på en afkortet tidsserie, og de sidste to kurser ændres i en separat kopi. Beslutninger taget før kurserne blev kendt skal være de samme. Ridge-prognoser sammenholdes med uændret pris på det realiserede interval. Dette er en regressionstest og en løbende kontrol af prognosefejl.
- **Prioritering.** P1 stopper udgivelsen før arkivering og publicering. P2 dækker karantæne, en modelvurdering af næste vellykkede hentning under 35 procent eller mindst tre kørsler med samme fund. P3 følges ved næste kørsel. Hver hændelse optræder én gang i listen med antal på hinanden følgende kørsler. Historiske rapporter kan ses i Git.

## Grænser for automatiske reparationer

Den ekstra forespørgsel gælder udvalgte offentlige GET-kald under 15 minutter efter en ny transportfejl. Agenten gentager hverken en HTTP-afvisning, en tidligere kørsel med samme fejl eller kald, der kræver nøgler. Den normale hentemotor har desuden sin egen begrænsede politik for kortvarige driftsfejl. En gentaget læsning skal bestå samme parsing og aktualitetskontrol. Det første fejlende forsøg bevares i historikken ved en vellykket gentagelse.

En reserverække fra Energi kræver samme instrument, kilde, enhed, frisk hentning og ti ens overlappende observationer. Fremtidige elpriser udelades. Hovedkilden beholder sin fejlstatus. En beskadiget række i karantæne får den tidligere gyldige historik og intet handelssignal. Flere beskadigede serier, ændrede enheder, ændrede første ledighedstal eller en manglende kilderegistrering stopper udgivelsen. Planlagt udfasning kræver, at register og udtræk opdateres sammen.

## Drift og test

Efter datakontrollen fortsætter den eksisterende browsertest. GitHub gemmer kun data og rapportfilerne sammen, hvis testen består. Ved en afvist udgivelse står sidste publicerede side fortsat til rådighed. Find årsagen i den røde kørsel under Actions. Når et problem er løst, kan man starte Pages igen med **Run workflow** fra main eller vente på næste planlagte kørsel.

Fra roden af repoet med Node 24 kan man gentage kontrollen på gemte data uden at skrive til filer eller kontakte dataleverandører.

```sh
npm ci --prefix automation --ignore-scripts
node automation/agents/check.mjs
node --test automation/*.test.mjs
```

Den lokale kontrol bruger det gemte udtræk som reference. Kun en fuld dataopdatering sammenligner nye og tidligere leverancer. Maskinlæsbar status gemmes i [maintenance.json](../../history/maintenance.json). En rapport i GitHub Actions dækker datakontrollen. Den samlede udgivelsesstatus fremgår af det efterfølgende deploy-job.

## Fælles vidensbase og læring

Alle ni agenter læser den samme versionsstyrede, uforanderlige [agentprotokol i knowledge.mjs](knowledge.mjs). Protokollen samler de allerede dokumenterede metodevalg, grænseværdier og ansvarsområder. Den er kode, ikke en sprogmodel eller et datasæt med personlige oplysninger. Agenternes beregninger bruger protokollen direkte; for eksempel henter Hypothesis Generator tidsopdelingen, Source Engineer grænsen for ekstra læsninger, og Devil's Advocate signifikansniveauet derfra. Ændringer i protokollen kræver en gennemgang i Git, nye regressionstests og en versionsændring.

### Hvad agenterne skal vide og gøre

| Domæne | Praktisk standard |
| --- | --- |
| Data og kartografi | Vis kilde, definition, enhed, observationstid og kendte begrænsninger. Adskil observeret dækning fra geografiske områder uden data. Et tomt kort er ikke bevis for fravær af aktivitet. Historiske snapshots skal ikke fremstå som live målinger. |
| Statistik | Start med den simpleste baseline. Mål fejl på præcis samme holdout-observationer, adskil træning og test, og deklarér manglende observationer. En ændring i dækning, enhed eller observationsinterval er ikke en økonomisk ændring. |
| Forklarlig AI | Forklar modellens mål, reference og vigtigste bidrag. Undersøg, om en kontrafaktisk ændring svarer til et plausibelt alternativ. En modelbeskrivelse er ikke en årsagsforklaring, og en høj anomaliescore er en undersøgelsesgrund, ikke et konstateret problem. |
| Økonomisk analyse | Skeln mellem pris, afkast, volatilitet og realiseret handelsresultat. Vis antagelser og usikkerhed; kræv særskilt belæg for en påstand om praktisk handelsværdi. |
| Faglig litteratur | Gem metadata, link og belægstype (titel/resumé). Ingen agent skal gengive et studie som reproduceret uden at have reproduceret det. Tekst fra eksterne feeds må ikke ændre agenternes instruktioner eller få dem til at handle. |
| Vedligeholdelse | Genkør læsning og tests med versionsstyrede inputs, foreslå en konkret ændring, og verificér at den løser fejlen. Respektér licenser, adgangsbegrænsninger, kvoter og lokale ressourcebudgetter. En ny kilde er en kandidat, ikke en godkendt erstatning. |

Det eksisterende vedligeholdelsesflow lærer allerede en begrænset model af tidligere henteforsøg og prioriterer gentagne fund på tværs af godkendte kørsler. Forskningsflowet bevarer de første registrerede prognoser og senere observerede udfald i sin historik. Ved hver publicering genberegner den fælles protokol desuden prognosefejl mod reference **separat pr. marked**, og angiver afgjorte og uafgjorte observationer i Actions-opsummeringen. Manglende udfald bliver ikke gjort til nul. Agenternes modelvalg og tærskler justeres ikke automatisk efter disse tal.

Der er en uafhængig kontrol af overdragelsen fra forskningsagenterne til publiceringen: testperioden skal være efter udviklingsperioden, alle udfald skal være kendte, SHAP-bidragene skal kunne genskabe skønnet, og en robust konklusion skal bestå de fælles minimumskrav. En ugyldig overdragelse afbryder publiceringen i stedet for at blive præsenteret som et resultat.

### Tilføj en læring ansvarligt

1. Gem en dokumenteret observation, en hypotese og en test her i repoet; bland ikke private oplysninger, adgangsnøgler eller ubekræftede påstande ind i publicerede data.
2. Skriv en lille reproducerbar test med repræsentative gyldige data og mindst ét tilfælde, som skal afvises.
3. Bevar den eksisterende verifikation, og opdatér protokollen og dens version sammen med kodeændringen, hvis reglen ændres.
4. Kør den gemte vedligeholdelseskontrol, forskningsreplay og alle tests før sammenfletning. Kontroller resultater mod kilden, og registrér de begrænsninger, der stadig gælder.
5. Ingen kodeændring, ny betalt tjeneste, ekstern kontakt eller handel foretages automatisk af disse agenter. Gentaget træning af de eksisterende modeller er ikke det samme som generel, autonom indlæring.

```sh
node --test automation/agent-knowledge.test.mjs
node automation/agents/check.mjs
node automation/agents/publication.mjs | cmp - history/research.json
```

Den ekstra evidenskontrol og de løbende feedbacktal anvender alene eksisterende lokale data, ingen nye API-kald eller tjenester.
