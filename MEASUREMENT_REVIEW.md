# Måling og tidsgrundlag: lokal kontrol

- Storcirkelafstand: analytiske kugletest (6371,0088 km radius), inkl. poler og datolinjen. Afstand på en kugle, ikke en rute, ellipsoidemåling eller terrænafstand. Et punkt 99,9 km nord for Øresund indgår i dækningen, 100,1 km gør ikke. Den valgte radius er præciseret i brugerfladen.
- Dækning: CSV kaldte prøvens referencetid for positionstid og aldersgrænsen for maksimal positionsalder. Sammenholdt med `automation/coverage4.mjs` er dette henholdsvis lokal hentetid (AIS) eller udbyderens svartid (fly), og filtergrænser 300/60 sek. Felterne er omdøbt og typen er tilføjet, uden at ændre arkiverede tal. Manglende svar forbliver tomt, nul friske positioner er ikke nul trafik.
- Historiske delinger: eksisterende toast advarede ved manglende arkivtidspunkt, men forsvandt. Samme UTC-dag kan erstattes i Tidsmaskinen, og gamle stikprøver udgår af arkivet. Nu vises en vedvarende forklaring med det oprindelige UTC-tidspunkt i både Dækning og Tidsmaskine, indtil brugeren selv vælger en anden stikprøve. Et eksisterende tidspunkt giver ingen advarsel.
- Tidsmaskinens lille historiske søjlegraf rapporterede maksimum 0 ved eksklusivt negative målinger. Eksempel [-7,-5,-12] skal have maksimum -5. Min/max bruger nu faktiske gemte værdier.

Kildestatus blev gennemgået: visningen og CSV skelner allerede observationstid, hentetid, snapshot-tid, gammel observation og kilde uden serie. Kontrollen bekræfter lokale beregninger og betydningen af de eksisterende felter, ikke eksterne datas korrekthed, global dækning eller virkelige brugeres forståelse. Ingen arkiverede snapshots eller eksterne tjenester blev ændret.

```sh
node --test automation/measurement-truth.test.mjs automation/free-data-tools.test.mjs
CHROME_PATH=/path/to/chrome node automation/measurement-truth.browser.mjs
```
