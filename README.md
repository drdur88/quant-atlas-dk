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

## Radar

Vælg **Radar** i hovedmenuen. Smalle skærme har en rullemenu til de ni visninger. De samme funktioner kan åbnes fra den fælles søgning.

| Start | Hvad kan du gøre? |
| --- | --- |
| `#radar` | Læs Morgenblik. Vælg serier under Afvigelser og markér den aktuelle rapport som læst. Næste gang vises ændringer i de seneste målinger. Rapporten kan hentes som tekst. |
| `#radar/afvigelser/14` | Undersøg VIX med robust afvigelse, CUSUM, Isolation Forest og Local Outlier Factor. Se de tre inputfaktorers Shapley-bidrag og beregn scoren med en alternativ sidste værdi. |
| `#marked/afvigelser` | Find geografisk tilknyttede serier på globussen. Markøren viser den højeste aktive score for stedet. Markedssted, udgiver eller region kan være fælles for flere serier. |
| `#radar/netvaerk/chokepoint6` | Åbn netværket fra Hormuzstrædet, justér et chok og redigér hver antagelse. Kun udgangspunktet og de viste referenceserier kommer fra målinger. Pilene og virkningerne er regneeksempler. |
| `#radar/test/15/momentum` | Byg, test og gem en regel. Forslag rangeres kun på udviklingsperioden. Se en senere testperiode, gebyrer for egnede prisserier, bayesianske træfsandsynligheder og opfølgning efter registrering. |
| `#radar/relationer/14` | Sammenlign tidsforskudte ændringer med en ekstra kontrolserie og se, om mønstret holder i en senere periode. Udforskningen dokumenterer ingen årsag. |
| `#radar/replay/11` | Afspil en serie, vælg det arkiverede udtræk, vis rettelser og eksportér historikken frem til et valgt tidspunkt. |
| `#radar/ejerskab` | Sammenlign originale 13F-HR-indberetninger fra Berkshire Hathaway og Himalaya Capital. Visningen knytter antal og værdier til kvartal, indberetningsdato og SEC-kilde. Den beskriver forvalterens indberetning, ikke personlige handler. |
| `#radar/forskning` | Find mulige forsøg ud fra artikeltitler og metadata. Gem emner, åbn artiklen og afprøv en beslægtet regel. Forslaget er ikke en reproduktion af studiet. |
| `#radar/journal` | Gem en analyse, beslutning eller prognose. Tilføj opfølgning, og hent en JSON-kopi. Journal, emner, læsestatus og gemte regler findes kun i din browser på det aktuelle domæne. |

### Hvornår kendte vi en observation?

Hver planlagt opdatering beregner en fælles oversigt over afvigelser, regeltest og forskning. Morgenblik tilpasses i browseren, når siden åbnes. Der udsendes ingen e-mails. Tider for markedsdata og publicering kan være forskellige.

`archive.json` starter med projektets første registrerede markedsudtræk. Tidligere observationer i samme udtræk kan være revideret. Først fra arkivets start kan man genskabe det konkrete udtræk på en tidligere kørselsdato. Historiske modeltest på én serie bruger observationernes rækkefølge i det valgte udtræk og kan være påvirket af revisioner og udgivelsesforsinkelser. Afvigelsesscorer er indeks fra 0 til 100.

Arkivet gemmer ændringer for op til 240 udtræk og højst 3 MB. Det ældste bevarede udtræk står altid alene. Ældre publicerede filer og de øvrige datasæt kan findes i Git-historikken. Når journalen åbnes, vurderes en prognose mod den første tilgængelige observation fra og med fristen i et senere gyldigt arkivudtræk. En vurdering gemmes lokalt og bliver stående ved senere rettelser. Hvis fristen er faldet ud af arkivet inden første vurdering, er resultatet utilgængeligt.

Den eksisterende `SEC_CONTACT` bruges til automatiske opslag i SEC. Uden den eller ved afviste kald bevares de sidst kontrollerede indberetninger. De direkte links i Ejerændringer peger på de oprindelige dokumenter.

## Udforsk globussen

Prøv **Skibsruter** i stor visning. Søg efter Øresund, vælg **Fastgør på globussen** og derefter **Mål afstand**. Søg efter Gibraltarstrædet og vælg **Brug som slutpunkt**. **Vis begge** tilpasser udsnittet til de to steder. Afstanden er storcirkelafstanden på en kugle. Lysene på linjerne illustrerer udvalgte ruter og angiver hverken skibenes positioner eller deres sejlretning.

- Træk for at dreje. Brug hjul, to fingre, dobbeltklik på kortet eller zoomskyderen. Hold **+** eller **−** nede for trinløs zoom fra 1× til 12×.
- Hold på kortet i et halvt sekund for at sætte en nål. Nåle og udsnit bevares ved kortlagsskift. Et eksplicit regionsvalg flytter udsnittet. Nålene nulstilles ved genindlæsning.
- **Sollys** simulerer dag og nat op til 12 timer før eller efter nu. Tidspunktet vises i dansk tid. Børsuret og markedsdataene ændres ikke. **Grænser** viser landegrænser. Kystlinjer og landenavne er omtrentlige.
- Med fokus på globussen drejer piletasterne kortet. Shift giver mindre trin. P fastgør midtpunktet, mellemrum styrer rotation, og Home gendanner kortlagets udsnit. Escape afbryder en måling eller lukker den store visning.

## Lokal kørsel

Start en HTTP-server i mappen over projektet med `python -m http.server 8123 --bind 127.0.0.1`. Åbn [QuantAtlas lokalt](http://127.0.0.1:8123/quant-atlas-dk/). Hvis mappen har et andet navn, skal du også ændre stien i adressen. Siden bruger ES-moduler og henter JSON via HTTP.

## Test og udgivelse

Fra projektmappen installerer `npm ci --prefix automation --ignore-scripts` testafhængighederne. Brug Node 24, og sæt `CHROME_PATH` til den installerede Chrome-fil, eller installer Playwrights Chromium. Kør beregningstest med `node --test automation/*.test.mjs`. Kør `node automation/check.mjs`, mens serveren kører. Testen bruger mappen `site/quant-atlas-dk`, hvis den findes, og ellers projektmappen. `ATLAS_URL` kan sættes til en anden lokal basisadresse med afsluttende skråstreg.

GitHub Actions klargør data, tester de statiske sider og udgiver til Pages ved ændringer på `main`, planlagte kørsler og manuelle kørsler. Kun filer i roden indgår i selve websiden. Datakildernes opdateringsjob ligger i `automation/`.

**Opdatér** genindlæser de senest publicerede data. Observationstid, hentetid og sidens indlæsningstid kan være forskellige. De direkte handelsstrømme under **Kurser og signaler** er adskilt fra de historiske målinger.
