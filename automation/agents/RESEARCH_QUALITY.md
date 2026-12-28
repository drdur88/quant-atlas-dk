# Data Discovery Agent og Scientific Review Agent

To afgrænsede, regelbaserede agenter for QuantAtlas. De kører lokalt på Node.js og deler den eksisterende protokol. Ingen ny LLM, adgangsnøgle, betaling, automatisk kildeimport eller ændring af modellen er nødvendig.

## Data Discovery Agent

Agenten sammenholder [en lille kurateret kilderegistrering](discovery-registry.mjs) med det eksisterende `data.js`-katalog. Kilderne har dokumentation fra deres primære udgiver. Den skelner mellem samme dataset, en allerede katalogiseret udgiver med mulig ny serie, og en udgiver, der ikke findes i kataloget.

- **Manual-review-candidate**: Officielle dokumentationssider beskriver gratis adgang og betingelser for genbrug; den konkrete series tilladelser, enhed, dækning og levering skal stadig afklares.
- **Needs-evidence**: Gratis adgang, genbrugsvilkår, dato eller aktualitet er ikke tilstrækkeligt dokumenteret. Efter 180 dage kræver belægget genkontrol.
- **Already-catalogued**: Samme datasætnavn eller adresse findes allerede i kataloget.

Datoen er datoen for kontrol af dokumentationssiden, ikke seneste dataleverance, og licensfeltet gengiver alene dokumenterede vilkår. Ingen tilgængelighed er testet live, og `autoIngest` er altid falsk. En kandidatkilde er aldrig automatisk reserve for en fejlende kilde; Source Engineer håndterer eksisterende kilder og har sine særskilte verifikationsregler.

Kør:

```sh
node automation/agents/data-discovery.mjs
```

Det første register omfatter FAOSTAT, UNCTAD, ILOSTAT og amerikansk transportstatistik. Alle er aggregerede, historiske kontekstdata, ikke live-sporing af individer eller individuelle objekter.

## Scientific Review Agent

Agenten arbejder på det offentliggjorte forskningsartefakt og de tilhørende versionerede data:

1. Genbruger den fælles evidenskontrol for tidsopdeling, udfald, forklaringer og påstandsstyrke.
2. Genberegner parret MAE og baseline fra de enkelte testobservationer; kontrollerer dokumenteret observationsinterval og kildens tilknytning til det frosne udtræk.
3. Afspiller forskningskoden på det samme gemte udtræk, uden nye prognoser i ledgeren, og sammenligner hele rapporten.
4. Adskiller strukturelle fejl fra uafklarede risici: historiske revisioner/tilgængelighedstid, bloktest-antagelser, manglende eller imputerede værdier, kildedækning og faktisk generalisering.

En matchende afspilning dokumenterer lokal reproduktion, ikke uafhængig ekstern reproduktion, fagfællebedømmelse eller garanti mod datalækage. En høj p-værdi er ikke bevis for fravær af en forskel. Historisk prognosefejl er ikke årsag eller afkast. Manglende input giver resultatet `not-verifiable`; ugyldig rapport giver `invalid` og nonzero exitkode. Begge skal undersøges manuelt. Ingen agent retter historikken.

```sh
node automation/agents/scientific-review.mjs
node --test automation/research-quality-agents.test.mjs
```

Workflowet `research-quality.yml` bruger kun gemte checkout-data ved manuel, ugentlig eller relevant PR-kørsel. Rapporter uploades som to JSON-artefakter (10 dages opbevaring). Workflowet har alene læseadgang til repoet og ingen hemmeligheder, automatiske commits, eksterne datakald eller deployment.
