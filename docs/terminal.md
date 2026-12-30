# Fra globus til markedsanalyse

## Det første arbejdsområde til computer

Vi prioriterer det daglige arbejde ved en stor skærm. Cirka 85 % af indsatsen går til research på computer og 15 % til at bevare adgang og betjening på mobilen. Det er en produktprioritet, ikke et måltal for skærmareal eller en antagelse om besøgende.

Vi overvejede et selvstændigt dashboard og et panel ved kortet. Et separat dashboard gav mere plads til diagrammer, men tvang brugeren væk fra stedet. Vi valgte at flytte det eksisterende Markedsblik op ved siden af globussen. Terminalen kan skjules, og diagrammet kan udvides. Begge valg bevarer kortets position.

1. Åbn **Udforsk** og vælg en række i **Markedsblik**. Blyanten ændrer de fem genveje. Stjernen bruger samme liste som Radar og stedpanelet under **Serier**. Listen **Følger** kan også være tom.
2. Vælg op til 10, 30 eller alle målinger. Peg på grafen, eller brug Tab og piletasterne på skyderen. Home og End vælger første og sidste måling. Udvid diagrammet for at se periodens yderpunkter. Luk med Escape.
3. Vælg en sammenlignelig serie, f.eks. USD/DKK og USD/NOK. **Analysér par** åbner den eksisterende sammenligning for de valgte tidsnøgler. **Kilde A** og **Kilde B** viser de oprindelige observationer, kilde, hentetid og eksportmuligheder. For en enkelt egnet serie åbner **Quant Lab** strategitesten.
4. Vælg **Terminal** i toppen for at få kortets fulde bredde tilbage. Markedsblik findes så under kortet som før. Under 1101 px i bredden eller 620 px i højden bruges den oprindelige visning.

## Data og afgrænsning

- `atlas.js` genbruger de allerede indlæste målinger i `market.js`. Terminalen starter ingen livestream, abonnementer, ekstra datakilder eller tidsstyrede kald. Genindlæs henter det senest publicerede udtræk. De enkelte serier kan være fra forskellige datoer.
- `terminal-model.mjs` følger Radar-kvalitet og kildestop. Ændringen i listen er fra forrige måling, mens det store diagram bruger første og sidste punkt i perioden. Procentserier viser ændringer i procentpoint. Ved et nul eller negativt udgangspunkt vises forskellen i oprindelige enheder. Små kurver viser op til 30 målinger.
- Ved par kræves mindst tre sammenfaldende tidsnøgler og positive værdier i begge serier. Begge kurver starter ved indeks 100 på den første fælles dato i udsnittet. Grafen forbinder de registrerede punkter. Markøren viser kun registrerede værdier, og der indsættes ingen observationer for manglende datoer. Samme dato betyder ikke nødvendigvis samme opgørelsestid. Prisudvikling siger ikke noget om årsag.
- `terminal.mjs` gemmer visning, serie-id'er og interval i browseren. Ingen noter, brugerprofiler eller private navne føjes til delingslinks. De eksisterende gennemgåede kilder og rettigheder er uændrede.

## Kontrol

En lokal Chrome-måling fra `47f9d0d` sammenlignet med terminalen, under samme datagrundlag og uden eksterne kald. Tabellen viser synlige serier ved start og globussens diameter ved 1× i CSS-pixel. Det er automatiske kontroller og ingen brugerundersøgelse.

| Vindue | Synlige serier før → nu | Globus før → nu |
| --- | --- | --- |
| 1440 × 900 | 0 → 5 | 747 → 723 |
| 1280 × 720 | 0 → 5 | 579 → 579 |
| 390 × 844 | 0 → 0 | 367 → 367 |
| 320 × 568 | 0 → 0 | 260 → 260 |

Ingen af de fire vinduer krævede vandret rulning. Ved 1440 × 900 begyndte oversigten før 1.222 pixel fra sidens top. Nu begynder panelet 68 pixel fra toppen. Det giver flere synlige kontroller, og den større graf kræver et klik. Korte vinduer og lange lister kan kræve rulning inden i panelet.

Kør `node --test automation/terminal-model.test.mjs` for datakontroller og `node automation/terminal.browser.mjs` for tastatur, sammenligning, kilder, Radar, gemte valg, kameratilstand, mobilbredder og genindlæsning efter fejl. Kontrollen af forhåndsvisning og axe omfatter også terminalen. En fysisk mobilprøve indgår ikke.

## Tilbageførsel

Skjul panelet med **Terminal** for en enkelt browser. Ved samlet tilbageførsel kan ændringen fortrydes i en separat pull request med GitHubs Revert på det flettede ændringssæt. Biblioteker, datafiler og opdateringsjob kræver ingen migrering. Bevar efterfølgende dataopdateringer og de delte lokale favoritter.
