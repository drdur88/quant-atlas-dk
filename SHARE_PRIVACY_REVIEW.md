# Deling, browseroversættelse og netværk: afgrænset privatlivskontrol

Kontrol af den gemte offentlige kode og isoleret lokal Chromium med syntetiske svar. Ingen eksterne forespørgsler til trafik-, vejr-, oversættelses- eller kortleverandører blev sendt under testen.

## Rettelser

- Trafikværktøjet medtog tidligere den valgte enheds MMSI/ICAO-identifikator (`track`) i delte URL'er. Det var ikke et historisk spor, men gjorde alligevel den specifikke valgte enhed synlig for modtageren. Nye links indeholder kun område, transportform og visningsvalg; `track` ignoreres også i ældre importerede links. Lokal valg/skift og sporhistorik er uændret.
- Importeret analyselink med ugyldig globusposition eller ugyldige JSON-indstillinger eller ugyldige trafik-/vejrkoordinater åbnede tidligere værktøjet med standardvalg. For Trafik/Vejr kan det udløse en irrelevant live-forespørgsel. Nu stoppes automatisk åbning, brugeren får besked, og `tool` og `qa` fjernes. Almindelig værktøjsnavigation og gyldige delinger fungerer fortsat. Brugerens valg af eksplicit gyldigt kortudsnit kan stadig medføre kortfelter fra NASA, hvis satellitdetaljer er slået til.
- Delingspanelet og stedvisningen fortæller nu, at URL'en indeholder koordinater og valgte indstillinger. Modtageren, browserhistorikken og den webserver, der modtager linket, kan se disse værdier. Del ikke private steder. Live analyse kan sende det valgte område til den relevante eksterne udbyder. Deling er ikke anonymisering.

## Kontroller og grænser

- Stedlinket medtager kun valideret kameraposition/mode/lag/arkivdato og kanoniske visningsindstillinger. Gemt navn og vilkårlige ekstra felter kopieres ikke. `file:`-previewlink bruger den offentlige URL, ikke lokal filsti. HTTPS-previewets eksisterende origin/path bevares til lokal test; anvend den publicerede side for en delbar internetadresse. Der er ikke garanti for at koordinater er upersonlige.
- Analyseindstillinger har en særskilt nøgleliste pr. værktøj. Kun egne felter er berettigede, og importerede array/null/primærværdier afvises. Historik, noter og gemte favoritter indgår ikke som objekter. Udvalgte geografiske, markeds- og historikvalgte data er stadig i linket.
- Browseroversættelse bruger `Translator.create` først ved eksplicit brugerklik på en tilladt offentlig overskrift. API'et modtager overskriftsteksten og sprogparret, ikke gemte steder, søgetekst, noter eller brugerprofil. Instansen destrueres efter succes eller fejl. Der er ikke tilføjet et eksternt oversættelses-API eller sendt tekst til en ny leverandør; browseren kan selv hente sprogmodellen. Hvis browserens funktion ikke findes, vises originalen. Der er ikke foretaget leverandør-/browserintern netværksinspektion, og browserens egen oversættelsesfunktion kan have andre vilkår.
- Lokal preview med satellitdetaljer slået fra: Tidsmaskine, arkivdækning, Forklar AI og Kildestatus blev åbnet uden observerede eksterne HTTP- eller WebSocket-forespørgsler, ved 1440 og 390 px. Det er ikke en garanti om nul eksterne forespørgsler i alle funktioner; live vejr/trafik, satellitarkiv og 3D medfører bevidst netværksbrug. Testen afviste alt andet end loopback og erstattede en eksplicit AIS-visning med et syntetisk svar.

```sh
node --test automation/share-privacy.test.mjs automation/globe-places.test.mjs automation/global-news.test.mjs
CHROME_PATH=/path/to/chrome node automation/share-privacy.browser.mjs
```
