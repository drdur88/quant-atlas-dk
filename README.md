# QuantAtlas

Dansk markedsoversigt med interaktiv globus, energi, strategitest, forskning, investorprofiler og datakatalog. Den statiske side bruger publicerede dataudtræk. Der kræves ingen API-nøgler til at åbne den lokalt.

## Prøv et forløb

- **Markedsblik** · Klik på en af de fem målinger for at se historik, observationsdato og kilde. Vælg **Tilpas** for at ændre rækkefølge og udvalg. Den viste ændring gælder siden den foregående observation i den enkelte serie. Observationerne kan have forskellige datoer og frekvenser.
- **Energi** · Åbn `#energi/el/DK1/1/DK2` for at sammenligne elprisområderne vest og øst for Storebælt. Vælg en periode, og hent de viste serier som CSV.
- **Quant Lab** · Vælg en observation i strategitesten, åbn forklaringen, og gå videre til markedsregimet. En delt adresse fastholder indstillinger og tidspunkt, så længe observationen stadig indgår i det rullende dataudtræk.
- **Videnscenter** · Start ved `#viden/signal/forloeb/test` og gå fra et signal til en backtest. Forskning, begreber og strategier har hver deres direkte links.
- **People** · Åbn `investorer.html#profil/Howard%20Marks`. Vælg en forbindelse i netværket, og fordel point mellem personer. Fælles temaer er redaktionelle vurderinger. Pointene angiver vægten i dit eget udvalg.
- **Datakatalog** · Åbn en kilde, følg dens status, eller sammenlign op til tre kilder. Under **Samlinger** finder du kilder grupperet efter analyseopgave.

**Ctrl K** eller **⌘ K** åbner den fælles søgning. **Gemte** viser kilder, opslag, artikler, den gemte strategi og dine valgte profiler. Valgene opbevares i browseren på det aktuelle domæne.

## Lokal kørsel

Start en HTTP-server i mappen over projektet med `python -m http.server 8123 --bind 127.0.0.1`. Åbn [QuantAtlas lokalt](http://127.0.0.1:8123/quant-atlas-dk/). Hvis mappen har et andet navn, skal du også ændre stien i adressen. Siden bruger ES-moduler og henter JSON via HTTP.

## Test og udgivelse

Fra projektmappen installerer `npm ci --prefix automation --ignore-scripts` testafhængighederne. Brug Node 24, og sæt `CHROME_PATH` til den installerede Chrome-fil, eller installer Playwrights Chromium. Kør `node automation/check.mjs`, mens serveren kører. Testen bruger mappen `site/quant-atlas-dk`, hvis den findes, og ellers projektmappen. `ATLAS_URL` kan sættes til en anden lokal basisadresse med afsluttende skråstreg.

GitHub Actions klargør data, tester de statiske sider og udgiver til Pages ved ændringer på `main`, planlagte kørsler og manuelle kørsler. Kun filer i roden indgår i selve websiden. Datakildernes opdateringsjob ligger i `automation/`.

**Opdatér** genindlæser de senest publicerede data. Observationstid, hentetid og sidens indlæsningstid kan være forskellige. De direkte handelsstrømme under **Kurser og signaler** er adskilt fra de historiske målinger.
