# Eksterne kortaktiver og deres begrænsninger

Kontrol af kode og leverandørernes officielle dokumentation, december 2026. Ingen live kortfelter blev hentet til testen. Én WMTS GetCapabilities metadataforespørgsel til EOX bekræftede, at `s2cloudless_3857` er 2016-vintagen; metadata krediterer Sentinel 2016, mens den aktuelle licensside også angiver 2017, som nu medtages. Dette er ikke en juridisk licensaudit eller en garanti for fremtidig gratis kapacitet.

| Kilde | Kode og grænser | Brug og proveniens |
|---|---|---|
| NASA GIBS VIIRS/Blue Marble | `globe-imagery.mjs` genbruger op til 28 dekodede 512-pixel kortfelter i hukommelsen, højst 14 pr. dato (28 for to datoer), fire samtidige arbejdere, 180 ms forsinkelse efter en stationær visning, 20 s frist. Bevægelser afbryder uaktuel hentning. Grundkortet fra 2004 forbliver tilgængeligt uden net. | [NASA GIBS API og tilskrivning](https://nasa-gibs.github.io/gibs-api-docs/), del af NASA ESDIS. [NASA vejledning om bulk-download](https://nasa-gibs.github.io/gibs-api-docs/map-library-usage/#bulk-downloading) gælder planlagte massive hentninger, ikke normal interaktiv visning; ingen bulk-download her. Visning kan være grovere end produktets bedste opløsning. |
| NASA GIBS Aqua MODIS skydække | Seks samtidige kortfelter ved hver datohentning, ca. 0,28° gitter, én komplet dato i den lokale hukommelse, og en afbrydbar forespørgsel. Delvis data er særskilt fra ingen måling. | NASA GIBS/ESDIS, dagligt dagslysprodukt; ikke realtid eller lokal prognose. |
| EOxCloudless 2016-vintage | `s2cloudless_3857` raster til zoom 14. Lokalt display i 3D åbnes af brugeren. Ingen massenedhentning eller offline-pakker. | [Vintagens CC BY 4.0-licens og præcise tilskrivning](https://cloudless.eox.at/license-non-commercial); [offentlig endpoint FAQ](https://cloudless.eox.at/documentation/faq) tillader 2016-vintagen til kommercielt brug ved rimelig trafik og tilskrivning, uden garanti for oppetid. Nyere år kræver kommerciel licens ved kommerciel brug. Oprindelige rå kortfelter tilbydes ikke til download her. |
| Mapzen / Tilezen AWS Terrain Tiles | Terrarium DEM til zoom 14. Oversampling giver ikke nye elevationsmålinger. Kildedata har varierende opløsning. | [AWS åbent datasæt](https://registry.opendata.aws/terrain-tiles/), [oprindelige kilders tilskrivning](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), [opløsning og proveniens](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md). Tilskrivning varierer med kilden; visningen angiver kendte dataleverandører og linker til detaljerne. |
| OpenFreeMap | Vektorbaseret OSM-geometri, bygning og veje fra zoom 14. MapLibre håndterer visningsspecifikke kortfelter; ingen offline-/massehentning er implementeret. | [OpenFreeMap FAQ og tilskrivning](https://openfreemap.org/). Den offentlige tjeneste tillader kommerciel interaktiv brug og oplyser ingen SLA. OpenMapTiles og OpenStreetMap tilskrivning er påkrævet. [OSM ophavsret og ODbL](https://www.openstreetmap.org/copyright). |

MapLibre-indlæsningen er versionslåst og bruger SRI i browseren. Tjenesternes anmodningsmønster afhænger af brugerens valgte kortudsnit. Der er ikke en målt total kvote for hele døgnet eller på tværs af brugere for den dynamiske lokale 3D-visning; normal browser- og kortmotorcache anvendes. Der er ingen nye nøgler, betalingsmetoder, servere eller baggrundsdownload. Tilgængelighed, hastighed, prisvilkår og cachepolitik kan ændres.

## Rettelser

- 3D havde forkortet EOxCloudless kreditering og skjulte alle kildenavne i landskabsformat. Den fulde 2016-vintage tilskrivning med originaldata fra 2016 og 2017, EOX-link og licens er nu direkte synlig, ligesom OpenMapTiles, OpenStreetMap og Mapzen. Kildepanelet angiver historisk mosaik, forskellen mellem zoom og kildens detaljer og leverandørvilkår. Ingen ny kortkilde.
- Ved delvis fejl i NASA's statiske reliefvisning stod der stadig kun terræn/havdybde. Status siger nu, hvis kortfelter er tomme, afvist eller ikke kunne hentes. GIBS datoafvigelse i læsbar svardato afvises fortsat. Hvis headeren ikke er læsbar (f.eks. CORS), rapporteres datoen som forespurgt, ikke uafhængigt verificeret. Samme sondring ved MODIS skydække. Der bruges ikke anden dags billede som udfyldning.

Browserkontrollen er lokal Chromium med syntetisk PNG/JPEG, blokeret kortmotor til at kontrollere fejltilstand, og tre viewports. Den kontrollerer ikke en fysisk mobil, leverandørernes faktiske tilgængelighed, netværksydelse, kortmotorens live trafikmængde eller eksterne datas rigtighed.

```sh
node --test automation/globe-imagery.test.mjs automation/geo-terrain.test.mjs
CHROME_PATH=/path/to/chrome node automation/globe-assets.browser.mjs
```
