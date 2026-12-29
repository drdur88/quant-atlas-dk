# QuantAtlas · Fra sted til analyse

**Til gennemgang på en separat gren.** [Før og efter](results.md) · [To skitser](concepts.md) · [Otte tjenester](benchmark.md) · [Tilbageførsel](#tilbageførsel)

## Hvad var svært?

Udgangspunktet er `d23440d` på `main`. Vi så også den [offentlige side](https://drdur88.github.io/quant-atlas-dk/) i en browser. Den åbnede direkte på Jorden, men gav samme vægt til ti værktøjer, tre visninger og to stedknapper. Lag lå under kortet. På en lille telefon lagde detaljeknappen sig over det nordlige kort. Den dynamiske sidetitel sagde 4.0, mens HTML og vejledningen sagde 7.3. Versionsnumrene er fjernet fra sidetitlen. Skærmbillederne er lokale gengivelser af de to revisioner.

- **Udforsk.** Start med land eller by. Vælg et lag direkte til venstre eller via knappen med det aktive lag på en telefon. Vælg *Børsur* eller *Vis liste* for at bruge tabellerne. F åbner stedsøgning med fokus på kortet. Ctrl+K søger i hele platformen.
- **Forstå.** Åbn overblik, serier, nyt eller analyse. Kilder og overskrifter følger valget. En bys udgivere, nationale udgivere og ordrette navnetræf siger forskellige ting. Ingen af dem angiver hændelsens koordinater. Se [kildepolitikken](../../NEWS-SOURCES.md).
- **Analysér.** Søg i *Værktøjer*, vælg fra den samlede oversigt under kloden eller åbn en serie under *Markeder*. Kilde, observationsdato og hentetid vises ved grafen. Kun egnede serier kan åbnes direkte i strategitesten. Simulerede resultater, historiske observationer og scenarier har hver deres kontekst.

Vi valgte [skitse A](concepts.md), fordi skift til et andet lag på en stor skærm kun kræver ét valg, og et stedpanel kan blive åbent. Mobil bruger samme rækkefølge med ét ekstra tryk på lagvælgeren. De fem menuer er bevaret, så de selvstændige læringsforløb, ressourcer og gemte fremskridt har en stabil indgang. [Den syntetiske test](../../automation/product/README.md) kan ikke afgøre, om nye besøgende selv finder søgningen inden fem sekunder.

## Arkitektur og migration

Begge HTML-indgange bruger samme menuer. De oprindelige hash-ruter, parametre, gemte temaer, dashboardvalg og datafiler er bevaret. Ingen funktion er udfaset. Tabellen angiver de primære indgange. Underfaner, ID'er og eksisterende delingslinks fungerer fortsat.

| Tidligere funktion | Placering og beslutning | Hvorfor og hvordan man kommer videre |
|---|---|---|
| Overblik, globus, børsur, filtre | **Udforsk** · `#marked` | Beholdt som start. Børsuret og Vis liste åbner den samme tilgængelige liste som før. |
| Nyhedskort, globale sprogudgaver, EIA | Udforsk · `#marked/nyhedskort` og `#marked/nyheder` | Samlet om stedet med vej til alle artikler. Kun gennemgåede overskrifter. Kommunale meddelelser har egen type. |
| Skibsruter, forsyning, energi, centralbanker, afvigelser, geopolitik | Kortlag · `#marked/{skibsruter,forsyning,energi,centralbanker,afvigelser,geopolitik}` | Flyttet op. Vis liste viser filtre, kilde, datoer og de relevante tidsvalg. Aktuel geopolitisk vurdering er stadig sat på pause. |
| Find sted, nåle, mål afstand/areal, fuld skærm, detaljegrad, deling | På kortet og i stedsøgning | Lokale udsnit kan gendanne sted efter panorering. Delte links medtager kortudsnit og offentlige valg. Private navne, noter, trafikspor og gemte steder sendes ikke. |
| Atlas, Earth, Intelligence, satellitarkiv, sollys | Atlas, Satellit og Signaler under kortet. Billedarkiv findes også i Værktøjer | Samme tilstande, billeddatoer og rettigheder. Arkivet styrer billeder. Målingerne har egne datoer. |
| Tidsmaskine, vejr, terræn | Værktøjer → Tid og sted · `?tool=time`, `weather`, `terrain` med `#marked` | Samlet i søgbar menu. 3D er særskilt og kræver en understøttet browser og internet. |
| Trafik, dækning, handel, trafikanalyse | Værktøjer → Trafik og handel · `traffic`, `coverage`, `flows`, `impact` | Beholdt med kildeangivelser, eksport og eksisterende grænser. Åbning flytter ikke automatisk til en standardlokation. |
| XAI, scenarier, historisk Georadar | Værktøjer → Analyse · `xai`, `scenario`, `radar` | Adskilt fra målte kortlag. Forklaring af en score og et tænkt forløb er ikke observationer. |
| Dashboard, favoritter, journal, gemte kilder | Udforsk → Mit dashboard, bogmærkeikon, Quant Lab → Journal | Eksisterende lokale objekter og `#radar/overblik`, `#gemte`, `#radar/journal` er bevaret. |
| Kurser, makro, råvarer og energipaneler | **Markeder** · `#marked/signaler`, `#marked/raavarer`, `#energi` med `el`, `lagre`, `nyt` | Grupperet med centralbankerne. Serier har tabelalternativ, målegrundlag og kilde samt relevant `#lab/{id}`. |
| Morgenblik, portefølje, agenter, analyser, anomalier, scenarier, ejerskab og overvågning | Markeder · `#radar` og `agenter`, `analyser`, `afvigelser`, `netvaerk`, `ejerskab`, `overvaagning`, `portefoelje` | Samlet med observationer og overvågning. Alle Radar-faner har samme delingslinks som før. |
| Sammenlign, strategier, porteføljetest, regimer, forklaring, hypoteser, arena, relationer, replay | **Quant Lab** · `#lab` med `portefolje`, `regimer`, `forklaring` og `#radar/{sammenlign,test,arena,relationer,replay}` | Sammenligning flyttet ind ved de andre tests. Oprindelige regler om målefrekvens, benchmark og gyldige data er fastholdt. |
| Forskning, artikler, investorprofiler, kilder, samlinger og status | **Bibliotek** · `#radar/forskning`, `#viden/forskning`, `investorer.html`, `#katalog`, `#samlinger`, `#marked/kildestatus` | Samlet om dokumentation og genbrug. Eksisterende kilde- og profillinks går direkte til objektet. |
| Academy, ordbog, kompetencer og materialer | **Læring** · `#learning-paths`, `skills`, `resources`, `#viden` | Egen indgang til kurser og fortsat progression. |

## Drift, rettigheder og datakvalitet

Ingen sporet `AGENTS.md` i dette checkout. Vi gennemgik [de ni agentroller](../../automation/agents/README.md), [forskningsteamet](../../automation/agents/RESEARCH_QUALITY.md), [sikkerhedsteamet](../../automation/security/README.md), [nyhedsteamet](../../automation/news-maintenance/README.md), produktagenterne og [udgivelseskontrollen](../../automation/RELEASE_AUDIT.md). De åbne bidrag [#4](https://github.com/drdur88/quant-atlas-dk/pull/4) og [#5](https://github.com/drdur88/quant-atlas-dk/pull/5) har allerede modstykker i main. Vi byggede oven på det aktuelle indhold og ændrede ingen af de to grene.

- [Pages](../../.github/workflows/pages.yml) læser fortsat de begrænsede udtræk fra `automation/refresh.mjs`, kontrollerer ændringer og publicerer kun fra main. Ingen ny tidsplan, pakke, tjeneste, API-nøgle, betalt model eller udvidelse af trafikdata. Kun gennemgangskørslen får tre ekstra browserprøver. [GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) angiver 1 GB for sitet og 100 GB/måned som vejledende båndbredde. Aktuelt forbrug er ikke målt. Dokumentationen og billeder i denne mappe kommer ikke med i Pages-udtrækket.
- [Budget](../../REFRESH-BUDGET.md) og [gennemgåede udgaver](../../NEWS-SOURCES.md) er uændrede. Offline-planen for 30 udgaver regner med 51 kald og op til 102 HTTP-forsøg mod en intern dagsgrænse på 120. Det er planlagte forsøg. I grundudtrækket havde 22 udgaver aktuelle data og otte manglede valideret hentning. Nyhedsteamet rapporterede 16 kontrolpunkter til gennemgang og ingen blokerende fund. Det er ikke en løbende garanti for kildernes vilkår eller tilgængelighed.
- [Helsinki](https://www.hel.fi/en/decision-making/about), [Global Voices](https://globalvoices.org/about/global-voices-attribution-policy/) og [RBA](https://www.rba.gov.au/copyright/) har forskellige vilkår. Registerets snævrere udgiverregler gælder stadig. Ingen automatisk oversættelse. Den [lokale browserfunktion](https://developer.chrome.com/docs/ai/translator-api) kan kræve en sprogpakke. Brugeren ser original og ophav, også når oversættelse fejler.
- [NASAs medievejledning](https://www.nasa.gov/nasa-brand-center/images-and-media/) og [Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/) er gennemgået. Behold NASA-angivelsen, billedåret og [licensteksterne](../../globe-licenses.txt). [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) stiller sine kortdata til rådighed som public domain. [Inter](../../Inter-OFL.txt) er fortsat lokalt indlejret. Ingen nye eksterne billeder eller skrifter.
- Kun visningspunkter grupperes. Et plustal ved navnet angiver yderligere markører i samme skærmfelt. Det er hverken en ændring i kurs eller en tælling af nyheder. Udgiversteder, modeller og særskilte analyseoverlejringer blandes ikke i disse optællinger. Valgte punkter har prioritet. Listen viser hele lagets filtrerede datagrundlag.
- Markedstabeller viser gemte målinger og tidsstempler. Manglende værdier bliver ikke nul. En model, en prognose, et scenarie og en samvariation er ikke en dokumenteret årsag. Hentetid og observationsperiode kan være forskellige. Den enkelte kildes brugsvilkår og tilbageholdelser har fortsat forrang.

## Tilbageførsel

Før godkendelse kan PR'en lukkes uden ændring af live-sitet. Efter en eventuel sammenfletning oprettes en ny gren fra den daværende main. Brug GitHubs *Revert* på PR'en eller `git revert -m 1 <merge-commit>` ved et almindeligt merge. Ved squash bruges `git revert <squash-commit>`. Kør test og åbn en ny PR. Bevar nyere udtræk, opdateringshistorik og brugerindstillinger. Eventuelle ekstra lokale stedsfelter kan ignoreres af den tidligere læser. Undlad at nulstille main eller genskrive historikken.
