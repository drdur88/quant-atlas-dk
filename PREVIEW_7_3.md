# Lokal forhåndsvisning af QuantAtlas 7.3

Forhåndsvisningen er en lokal, frosset udgave, ikke en ny offentlig installation. Den viser de gemte udtræk i den konkrete release; dato og kildeangivelser fortæller, hvornår data er hentet. Åbn `index.html` i en nyere Chrome/Edge-browser efter at have pakket filerne ud. Behold `investorer.html` ved siden af.

- Globus, detaljegrad, gemte steder, lokale beregninger og dataoversigter kan undersøges uden en server eller API-nøgle.
- Nyheder er originale, daterede metadata; de er ikke komplet verdensdækning eller uafhængigt verificerede.
- Et link til en original kilde åbner den almindelige hjemmeside, hvis brugeren selv følger det. Ekstern 3D, levende trafik, nye satellitbilleder, vejrdata og andre netafhængige lag opdateres **ikke** i denne offline udgave. Browseroversættelse kan afhænge af en sprogpakke og understøttelse; den er ikke garanteret.
- Den lokale forhåndsvisning må ikke læses som live navigation, handelssignal, realtidsmåling eller fuld validering af udbydernes data.

Byg efter behov: `node automation/preview.mjs [separat mappe]`.

Den fulde PR-test kontrollerer den almindelige app; `CHROME_PATH=/path/to/chrome node automation/preview-browser.mjs` tester særskilt det faktiske lokale HTML-dokument (globe detail, nyheder og dynamisk dashboard ved 1440 og 390 px), uden eksterne HTTP-kald i testen.
