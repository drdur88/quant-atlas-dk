# Vedligeholdelse af QuantAtlas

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

Efter datakontrollen fortsætter den eksisterende browsertest. GitHub gemmer kun data og de to rapportfiler sammen, hvis testen består. Ved en afvist udgivelse står sidste publicerede side fortsat til rådighed. Find årsagen i den røde kørsel under Actions. Når et problem er løst, kan man starte Pages igen med **Run workflow** fra main eller vente på næste planlagte kørsel.

Fra roden af repoet med Node 24 kan man gentage kontrollen på gemte data uden at skrive til filer eller kontakte dataleverandører.

```sh
npm ci --prefix automation --ignore-scripts
node automation/agents/check.mjs
node --test automation/*.test.mjs
```

Den lokale kontrol bruger det gemte udtræk som reference. Kun en fuld dataopdatering sammenligner nye og tidligere leverancer. Maskinlæsbar status gemmes i [maintenance.json](../../history/maintenance.json). En rapport i GitHub Actions dækker datakontrollen. Den samlede udgivelsesstatus fremgår af det efterfølgende deploy-job.
