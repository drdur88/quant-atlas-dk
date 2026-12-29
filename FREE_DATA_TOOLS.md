# Gratis dataværktøjer i QuantAtlas

Fire forbedringer til eksisterende kort- og kildevisninger med lokal CSV-download. De kræver ingen nye API-nøgler, servere eller abonnementer. De bruger de dataudtræk, der allerede er indlæst i browseren, og foretager ingen ekstra kildeforespørgsler. Download er et arbejdsredskab, ikke ny tilladelse til at videregive udbydernes data.

## 1. Kildestatus: filtreret kvalitetsoversigt og eksport

Fra **Markedsblik → Kildestatus** vises kvalitetsinddelingen for de aktuelt filtrerede kilder efter eksisterende `qualityOf`-regler: klar, referencedata, behov for kontrol eller uden serie. Tidspunktet for selve dataudtrækket vises særskilt fra seneste observation; gamle udtræk markeres. `Hent synlige kilder (CSV)` følger søgning og filter. Ingen resultater betyder, at download er deaktiveret.

CSV indeholder både kildestatus og beregnet kvalitetsstatus, enhed, seneste observation, hentningsforsøg, seneste vellykkede hentning, snapshot-tidspunkt, målingens alder ved udtrækket, frekvens, registrerede hentninger og huller i timeserier. Udbyderlink, kendt tilskrivning og brugsbetingelser medtages; en fejl i genindlæsning markeres som senest indlæst snapshot. Raw fejlsvar, credential-felter og URL'er med credential-lignende query-parametre udelades. Et felt uden observation er tomt, ikke nul. En vellykket hentning kan have en gammel observation. Se altid brugsbetingelser og den oprindelige kildes metode.

## 2. Jordklodens dækning: status på arkiv og CSV for valgt område eller alle 16 områder

Fra **Globus → Dækning → Hent stikprøver og se arkivdækning** opsummeres arkivets stikprøver for det valgte område, særskilt for skibe og fly. Eksport indeholder UTC-stikprøve- og referencetid (`stikproeve_reference_utc`), område, radius, modtagne positioner, medianalder, aldersgrænse og kilde/licens. Referencetiden er lokal hentetid for skibe og udbyderens svartid for fly (`reference_tid_type`), ikke et individuelt fartøjs positionstid. `graense_position_alder_sekunder` er den anvendte filtergrænse, ikke den største observerede alder. Den skelner mellem `positions_received`, `no_fresh_positions` (en vellykket stikprøve uden friske positioner) og `no_response` (manglende stikprøve; antal er tomt). Ingen af de to sidste tilstande dokumenterer, at trafikken faktisk er nul. Eksporten indeholder kun de allerede gemte aggregerede optællinger, aldrig nye individuelle enheder eller positioner.

Open Waters AIS volunteer database og adsb.lol bidrager til arkivet; se kildehenvisninger og ODbL-vilkår i kortvisningen og download. Mulige originale AIS-bidragydere er også angivet i kortvisningens kildeafsnit. Arkivets registrerede optællinger kan ikke give et estimat af faktisk dækningsprocent uden en uafhængig nævner.

## 3. Trafikanalyse: reproducerbar statistisk afvigelse

Fra **Globus → Trafikanalyse → Forklar afvigelsen → Hent ugegrundlag (CSV)** kan den valgte uge og dens 12 forudgående, adskilte referenceuger eksporteres. Medtagne felter er ugestart/-slut, dage med offentliggjorte tal, total og kategorier (hvor de findes), referencegennemsnit, stikprøvestandardafvigelse, z-score og markeringsgrænse. Beregningen bruger samme model som kortet (`geo-impact-model.mjs`). Ufuldstændige blokke eller manglende kategorier er tomme. Tal er passager, ikke unikke skibe. Scoren er historisk beskrivende, ikke en prognose, årsag eller finansielt råd. Den samvarierende markedsserie eksporteres ikke her, så PortWatch-ugedata kan vurderes separat.

## 4. Landepanel: viste landerelaterede serier

Fra **Globus → vælg et land → Målinger → Hent viste serier (CSV)** kan man hente ét lokalt øjebliksbillede af de valgte, allerede viste serier. Udtrækket indeholder landekode, kilde/udgiver, enhed, geografisk afgrænsning, punkt- og tidsnøgletype, senest gemte registrerede tidsnøgle og rå værdi, dataudtrækkets tidspunkt, hentningsstatus og kendt kildehenvisning/brugsvilkår. Det er ikke en samlet national måling: fx kan en prognose gælde København, en elpris DK1 og en valuta en kursretning. En tidsnøgle er ikke nødvendigvis offentliggørelsestidspunktet. Ukendte værdier og metadata er tomme eller tydeligt markeret. Ved en eksplicit kildepause er tal og måletid udeladt, kun metadata medtages. Ingen brugerkoordinater, noter, nyheder eller individuelle trafikpositioner eksporteres. Lokal download giver ikke ny tilladelse til viderebrug. Udtrækket foretager ingen ekstra kildeforespørgsler.

Test: `node --test automation/country-series-export.test.mjs`; `CHROME_PATH=/path/to/chrome node automation/country-series-export.browser.mjs` tester faktiske lokale downloads på desktop og mobil.

## Brug CSV og test lokalt

Semikolon, UTF-8 BOM, ISO 8601 UTC og decimaltegn `.` for maskinlæsning. Tekstceller med regnearksformel-lignende førstetegn får et apostrofpræfiks; numeriske negative værdier er ikke ændret. Tidszone og decimalformat kan vælges ved import i regneark. Manglende tal er tomme celler, ikke implicit nul. Ingen fil sendes til en ny service; browseren opretter og downloader filen lokalt.

```sh
npm ci --prefix automation --ignore-scripts
node --test automation/free-data-tools.test.mjs
CHROME_PATH=/path/to/chrome node automation/free-data-tools.browser.mjs
```

Browsertesten åbner kun det gemte offentlige preview i en isoleret Chromium-kontekst og blokerer eksterne forespørgsler. Den kontrollerer downloadindhold og provenance mod gemte udtræk, filteradfærd, knappernes horisontale placering ved 390 og 1440 px, samt fejl i browseren. Den er ikke en fysisk enheds- eller menneskelig brugertest. Integration kan køre testen fra det almindelige browser-review via en separat kommando; dette ændrer ikke produktionen.
