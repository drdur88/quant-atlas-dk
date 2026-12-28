# Kortguide, tastaturorden og dataarkiv

Tre afgrænsede forbedringer efter en syntetisk lokal audit af desktop (1440 px) og mobilvisninger (390 og 320 px). Det er observerede browserhandlinger og layoutmålinger, ikke feedback fra mennesker.

1. **Læs og navigér i den viste rækkefølge.** Ved det tidligere layout var jordkloden visuelt først, men fokus efter hovedmenuen gik til verdensoversigtens opdateringsknap, tabs, kurskort og kortlag under globussen. Den eksisterende skip-link virkede allerede uden at ændre route. DOM-rækkefølgen er nu i samme orden som det viste kort. Det flytter kun de øvrige søskendeelementer; canvas og kontroller genskabes ikke. Globusområdet har et navngivet region-landmark. Efter skip-link og Tab går fokus til Find sted på alle tre testede bredder.
2. **Guide i stedet for et ubeskrevet spørgsmålstegn.** Den eksisterende kort-hjælp har nu synligt navn, direkte handlinger for Dækning, Trafikanalyse, Kildestatus/CSV, Forskningsradar og Quant Lab, plus de detaljerede eksisterende metode- og tastaturforklaringer. Ved åbning af et kortværktøj fra guiden lander fokus på værktøjspanelets overskrift. Ved skift til en anden side går fokus til hovedindholdet. Der er ingen nye eksterne tjenester; udbydere kan have særskilte vilkår og omkostninger. Et signal er ikke en prognose eller et investeringsråd.
3. **Arkivlink før scroll.** Dækningsværktøjets eksisterende arkiv-/CSV-afsnit står direkte efter områdevalg. På 320 px var arkivets overskrift tidligere cirka y1022 i et panel, hvis synlige bund var cirka y774. Efter flytningen lå overskriften cirka y669–705, inden for panellets synlige del. Tallene er CSS-pixels fra det lokale preview ved 844 px højde og ikke mål for brugertilfredshed.

## Gentag kontrollen

```sh
npm ci --prefix automation --ignore-scripts
node --test automation/globe-guide.test.mjs automation/product.test.mjs
CHROME_PATH=/path/to/chrome node automation/product/check.mjs
CHROME_PATH=/path/to/chrome node automation/free-data-tools.browser.mjs
```

Product Manager og User Testing Agent har fået en ekstra guide-rejse ved 320 px og en faktisk skip-link/Tab-kontrol i tastaturrejsen. Product Manager behandler beståede assertions som regressionsdækning, ikke intuitiv brugbarhed. Browserne kører mod tracked lokale filer med eksterne provider-kald blokeret. Tastatur- og layoutkontrollen er ikke en fuld WCAG-audit, screenreader-test eller test på fysiske mobiler; rækkefølgen og linkmålene skal fortsat valideres med virkelige brugere, hvis der planlægges en egentlig brugertest.
