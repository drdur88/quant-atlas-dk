# Browser Guard: kontekstuel kontrol af kildetekst og links

Afgrænset defensiv gennemgang. De automatiske HTML-sink-anmærkninger er fortsat kandidater til kodegennemgang, ikke automatisk bevis for sårbarheder. Ingen anmærkninger undertrykkes. Vi gennemgik de vigtigste eksterne metadataflows i energi, globussens datalag, Kildestatus og nyheder. Alle teststrenge er harmløse syntetiske tekster og lokale testdomæner; ingen navigering til dem, intet live leverandørkald og ingen sikkerhedstest mod tredjepart.

## Konkrete rettelser

- Energi brugte `block(title)` uden tekst-escaping i en H2. Titlen kan komme fra navnet på en publiceret DK1/DK2-serie; inert HTML-formatering kunne blive fortolket som et DOM-element frem for tekst. Alle bloktitler escapes nu, og serieidentifikatorer escapes i attributter. Den almindelige energiserie, sammenligning og beregnede spread bruger kildegruppe-valideret HTTPS-link (Energinet, EIA, Yahoo Finance, World Bank, JODI eller Baker Hughes). Et uvalideret link giver tekstbesked, ikke en aktiv kildehenvisning. Ingen modelberegning påvirkes.
- Datalagets detaljer escape'ede linkets tekst/attribut, men verificerede ikke faktisk URL-skema eller vært. Et forkert domæne kunne dermed fremstå som den navngivne centralbank eller PortWatch. Nyt fælles valideringsmodul parser URL, kræver HTTPS, ingen brugernavn/adgangskode eller fremmed port, og kontrollerer eksakt godkendt værtsnavn for kendte layer-/energikilder, inklusive hver centralbank separat. Uventede URL'er er ikke klikbare i detaljepanelet.
- Kildestatus brugte en HTTPS-prefixkontrol til kilde- og licenslink. Det nye modul udelader også URL'er med credential-lignende query-parametre/fragmenter, inklusive store/små bogstaver og percent-kodning, ikke-webskema, brugernavn/adgangskode, kontroltegn eller uventet port. Det samme modul anvendes i CSV-eksporten. Hvis runtime-kilde ikke er valideret, forsøges katalogets kendte link. Værtsnavnet er synligt på Kildestatus. Da generiske feedalternativer varierer, er linkets vært ikke ensbetydende med verificeret kildeautoritet; der er ikke en universel domæneliste for katalogets eksterne kilder.

## Bekræftede eksisterende kontroller

Den flersprogede nyhedsvisning anvender `textContent` for metadata/overskrift og kontrollerer hvert element mod kendt udgivers præcise vært/HTTPS og yderligere sti- og kildekriterier. Den tidligere EIA-only nyhedsstrøm bruger en specifik verificeret kildeordning og HTTPS/EIA-vært samt forventet sti. Testen i browseren bekræfter nyhedstitlens bogstavelige tekst og bortfiltrering af en syntetisk forkert vært; ingen nyheds- eller country-card kode ændres. Der er fortsat en separat gennemgang af landekortets nye nyhedsvisning.

## Reproduktion og grænser

```sh
node --test automation/public-source-link.test.mjs automation/free-data-tools.test.mjs
CHROME_PATH=/path/to/chrome node automation/browser-guard-review.browser.mjs
```

Unit-test kontrollerer alle eksisterende publicerede links i de specifikke globale lag og energiserier mod forventet værtsmapping. Input fra en ny leverandør skal gennem en kildegennemgang, før det tilføjes. Kendte links er ikke bevis for korrekte data, at leverandørens fremtidige redirects er sikre, eller at værtsnavnet er autoriseret til alle formål. Browser-testen åbner lokale gemte data med syntetisk tekst og linkmetadata. Den er ikke en fuldstændig sikkerheds- eller penetrationsaudit. Browser Guard fortsætter med at rapportere alle HTML-sink-kandidater.
