# WTI og manuel tilgængelighedskontrol · 30. december 2026

## Hvorfor er WTI markeret som forældet?

Ved kontrollen kl. 06.27 UTC viste både [EIA](https://www.eia.gov/dnav/pet/hist/RWTCD.htm) og [FRED](https://fred.stlouisfed.org/series/DCOILWTICO) 86,64 USD pr. tønde den 22. december. Den næste offentliggørelse var planlagt til den 30. december. FRED gengiver EIA-serien. Tidspunktet for en vellykket hentning siger ikke, hvornår prisen blev observeret.

- Kontrollér EIA-tabellen, hvis regnearket er tomt eller den seneste observation er over otte døgn gammel. Behold gyldige data, hvis tabellen er ældre eller utilgængelig. Bevar intervallet på seks timer mellem planlagte hentninger.
- Brug samme aldersgrænse ved kontrol af FRED for de lange energiserier. Afrunding til midnat kunne forsinke kontrollen næsten et døgn.
- Åbn WTI i terminalen. En forældet serie skal have en tydelig dato, en særskilt hentetid og et link til kildestatus. Skjul graf og ændring, indtil serien er aktuel. Kontrollér også mærkningen i den kompakte visning.

## De 30 manuelle vurderinger

Grundlag var 19 visninger af ef29783 i Chrome ved 1440 × 900, 390 × 844 og 320 × 568. Gentagne elementer tæller med i hver visning. Automatiseret kontrol markerede 15 grupper for kontrast og 15 for symbolknapper.

| Visning | Kontrast, 1440 / 390 / 320 | Knapnavne, 1440 / 390 / 320 |
| --- | --- | --- |
| Globus | 42 / 47 / 49 | 2 / 2 / 2 |
| Terminalgraf | 5 / – / – | 0 / – / – |
| Værktøjer | 0 / 0 / 0 | 1 / 1 / 1 |
| Bynyheder | 69 / 43 / 44 | 2 / 2 / 2 |
| Detaljer | 75 / 66 / 67 | 3 / 3 / 3 |
| Stedsøgning | 2 / 2 / 0 | 0 / 0 / 0 |
| Dækning | 40 / 47 / 53 | 4 / 4 / 4 |

For [tekstkontrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) blev tekstens farve sammenholdt med den gengivne baggrund uden teksten. De 645 synlige forekomster opfyldte grænsen på 4,5:1 for almindelig eller 3:1 for stor tekst. Detaljepanelet dækkede tre knaptekster på desktop og tre signaturforklaringer ved 390 px. Samme elementer på den åbne globus målte henholdsvis 12,85:1 og 9,46–11,80:1.

En ekstra prøve på hvidt kort viste, at målestokken var afhængig af kortfarven. Med fast baggrund steg kontrasten fra 1,17:1 til 15,16:1. Kontrollér også, at Skift+Tab fra Detaljer lukker panelet og viser næste fokuserede knap, og at begge panelknapper i Dækning er synlige ved 320 × 568.

Alle 36 forekomster af +, − og × angiver funktioner. Bevar de danske navne Zoom ind, Zoom ud, Luk menuen, Luk detaljepanel, Fold panel sammen og Luk værktøj. Sammenfoldning skifter til Vis panel. Se [WCAG 2.5.3 om symboler](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html#symbolic-text-characters).

Kør `node --test automation/wti-prices.test.mjs automation/public-source-link.test.mjs automation/terminal-model.test.mjs`, `node automation/accessibility.browser.mjs`, `node automation/explore.browser.mjs` og `node automation/terminal.browser.mjs`. Gentag vurderingerne ved ændring af tema, kortlag eller knapper. Antallet af markeringer kan ændre sig med data og kortets indhold. Kontrollen er afgrænset til disse arbejdsgange.
