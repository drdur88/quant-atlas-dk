# QuantAtlas · User Testing Agent og Product Manager Agent

To afgrænsede, regelbaserede agenter arbejder på den aktuelle checkout. De benytter eksisterende Playwright, Node og Chrome, uden sprogmodeller, nye API-nøgler eller abonnementer. De skriver ikke til produktionskode, brugerdata eller GitHub-issues.

## User Testing Agent

Agenten åbner en ny browserkontekst for hver planlagt rejse mod et isoleret, lokalt HTTP-preview. Kun tracked, offentligt deploybare webfiler kan hentes. Eksterne tile-, API-, analytics- og WebSocket-kald blokeres. Den indsamler ikke virkelige brugeres data, cookies eller aktivitet. Den registrerer hvilke foruddefinerede checks der består, første fejltrin, fangede uhåndterede JavaScript-fejl og afviste eksterne forespørgsler i den primære testkontekst.

| Rejse | Kontekst | Definition af bestået |
| --- | --- | --- |
| First visit | Ren 1440 px browser | Jordkloden, sted-søgekontrol og detailkontrol er tilgængelige og Auto er valgt. |
| Find place | Ren desktopbrowser | Danmark kan findes, profil identificeres og Home nulstiller zoom. |
| Details | Ren desktopbrowser | Analyseprofil, individuel markørkontrol, synlighedstæller, reload og nulstilling virker. |
| Share | Ren desktopbrowser + frisk modtagerkontekst | Kameralink og detaljevalg kan gendannes; irrelevant syntetisk URL-parameter deles ikke. |
| Keyboard | Ren desktopbrowser | Skip-link fører til hovedindholdet i samme route; næste Tab når globussens første kontrol. Home, Enter og Escape virker; detailkontroller har navne og fokus returneres. |
| Guide | 320 px, emuleret touch | Navngivet guide, direkte dækningspanel med fokus og synligt arkivvalg; kilde/CSV, research og Quant Lab kan åbnes. |
| Mobile | 390 px, emuleret touch | Jordklode og centrale knapper er inden for viewporten; panel, detaljeprofil og lukning fungerer via touch, og detaljeknappen dækker ikke zoomkontrollerne. |

Dette er en **syntetisk regressionsmåling**, ikke menneskelig brugertest, adfærdsdata, tilfredshedsmåling, WCAG-audit eller dokumentation af fysiske mobiler. Ingen live dataleverandør testes. En bestået check alene dokumenterer ikke, at en bruger intuitivt kan finde funktionen. Der publiceres ingen DOM-snapshots eller rå fejldata.

## Product Manager Agent

Agenten bruger checkresultaterne og den versionsstyrede, strukturerede `backlog.mjs`. Hver kandidat identificerer produktmål, kvalitativt påtænkt impact og indsats, datagrundlag, forventet omkostningskategori, dependency-status, succeskriterier og et konkret næste skridt. Impact og indsats er faglige designskøn og ikke målt tidsforbrug, økonomisk værdi eller bruger-metrics. `existing-stack` betyder, at kandidaten ikke forudsætter en ny omkostningskategori; det garanterer ikke gratis drift.

Sortering er transparent uden opdigtede kundescores:

1. `reproduce-first`: En tilhørende syntetisk check fejlede. Genskab først fejlen.
2. `validate-next`: Der foreligger ikke et sikkert resultat. Validér hypotesen.
3. `monitor-regression`: Relevante syntetiske checks bestod. Bevar regressionstests.
4. `hold-dependency`: Uafklarede afhængigheder eller nye/ukendte omkostninger. Afklar før implementering.

Inden for niveau sorteres efter påtænkt impact, indsats og stabilt ID. Confidence er `synthetic-only` eller `unknown`; agenten udleder ikke brugerfeedback, tilfredshed eller økonomisk gevinst. Nye forslag kræver dokumentation og manuel gennemgang. En uafklaret dataleverandør testes ikke af agenten og købes ikke automatisk.

## Kørsel

```sh
npm ci --prefix automation --ignore-scripts
node --test automation/product.test.mjs
CHROME_PATH=/path/to/chrome node automation/product/check.mjs
CHROME_PATH=/path/to/chrome node automation/product/check.mjs --json
```

Exitkode **0** betyder at alle syv syntetiske rejser bestod. **1** betyder at mindst én konfigureret rejse eller JavaScript-fejlkontrol fejlede. **2** betyder infrastrukturfejl eller ugyldig kommando; ingen brugbarhedsresultater hævdes. Agenten skriver kun en kort markdown-oversigt til GitHub Actions' summary, hvis miljøvariablen findes. Den ændrer ikke repoet og opretter ikke issues.

Workflow `product-ux.yml` er særskilt fra produktionspublicering, kører ugentligt mandag 07.23 UTC efter integration på standardgrenen, og kan startes manuelt. Den bruger et read-only GitHub-token og ingen nye hemmeligheder. Det ugentlige interval undgår unødvendige ekstra CI-kørsler; almindelig regression testes fortsat i det eksisterende review-workflow. Schedules og eventuelle aktuelle provider-omkostninger kan ændre sig. Før en faktisk brugerundersøgelse kræves deltagernes samtykke og en dokumenteret protokol.
