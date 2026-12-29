# Hvad QuantAtlas kan lære af otte tjenester

Gennemgået 29. december 2026. **Set** beskriver den danske webvisning af Google Earth og Windy samt læsbar tekst og links på de øvrige offentlige sider. **Dokumenteret** henviser til udgiverens egen vejledning. **Valg** er vores anbefalinger. Vi har hverken undersøgt private arbejdsrum eller målt, hvad rigtige brugere forstår.

## Udforsk

### Google Earth

**Set.** I [Earth](https://earth.google.com/web/) åbnede *Oplev Earth* en globus fra projektoversigten. Søgning lå øverst til venstre, kompas og zoom nederst til højre. En nyhedsmeddelelse dækkede midten.

**Dokumenteret.** [Stedsøgning](https://support.google.com/earth/answer/148081?hl=en) kan flytte kortet til et resultat. [Tastaturguiden](https://support.google.com/earth/answer/148115?hl=en) beskriver bl.a. nulstilling mod nord.

**Valg.** Åbn direkte på Jorden med synlig søgning og zoom. Spring projektstart og velkomstvindue over. Lad valg af søgeresultat flytte kameraet, mens et lagskift bevarer udsnittet.

### Windy

**Set.** Ved skift fra vind til temperatur på [kortet](https://www.windy.com/) skiftede farveskalaens enhed fra kt til °C. De samme byer var synlige. Tidslinjen lå under kortet. En dialog begrænsede den videre afprøvning.

**Dokumenteret.** [Windys produktguide](https://community.windy.com/topic/27232/windy-39-is-here-learn-how-to-masterclass-new-features) beskriver fastgjorte lag og stedbundne handlinger.

**Valg.** Knyt signaturforklaring, enhed og dækningsstatus til det aktive lag. Vis kun tidsvalg ved flere relevante tidspunkter. En lang stribe faste lagskift optager plads på smalle skærme. Brug én lagvælger og ét stedpanel.

### Linear

**Set.** [Produktsiden](https://linear.app/) viser særskilte visninger for opgaver og dokumenter.

**Dokumenteret.** [Søgeguiden](https://linear.app/docs/search) skelner mellem søgning i hele arbejdsrummet og i den aktuelle visning. En knap og en genvej åbner samme søgning.

**Valg.** Navngiv søgefelter efter indhold, fx *Søg efter land eller by* og *Find værktøj*. Gør genveje synlige og valgfrie. Undgå skjulte kommandokoder og overtagelse af browserens tekstsøgning.

## Forstå

### FRED

**Set.** [BNP-serien](https://fred.stlouisfed.org/series/GDP) viser kvartal, enhed, sæsonkorrektion og frekvens ved tallet. Opdateringstid, oprindelig udgiver og kildehenvisning står særskilt.

**Dokumenteret.** [Seriebeskrivelsen](https://fred.stlouisfed.org/docs/api/fred/series.html) har separate felter for observationsperiode og seneste opdatering.

**Valg.** Vis måleperiode, geografi og enhed ved værdien. Adskil udgiverens opdatering fra QuantAtlas’ hentetid. Behold kilde og metode tæt på grafen, og undgå at gentage samme resume flere steder.

### Our World in Data

**Set.** [Forventet levetid](https://ourworldindata.org/grapher/life-expectancy) forklarer målet og viser, hvordan bearbejdning af krisedødsfald kan give bratte udsving.

**Dokumenteret.** [Vejledningen om genbrug](https://ourworldindata.org/faqs) skelner mellem egne og eksterne kilder og forklarer, hvor citatoplysninger findes.

**Valg.** Skriv én kort begrænsning ved resultatet, fx at en udgivers hjemsted ikke fastslår hændelsesstedet. Læg længere forklaringer og tilladt eksport under metode. Undgå artikellange tekster oven på globussen.

## Analysér

### TradingView

**Set.** [Markedsoversigten](https://www.tradingview.com/markets/) samler instrumenter i navngivne grupper med direkte links til instrumenter og længere lister.

**Dokumenteret.** [Symbolsøgning](https://www.tradingview.com/support/solutions/43000746682-symbol-search-find-any-symbol-on-tradingview/) kan afgrænses efter aktivtype.

**Valg.** Gå fra en kort emneoversigt til en konkret serie med kilde og et relevant værktøj i Quant Lab. Undgå popularitetslister og kurstavler, der kan give indtryk af realtidsdata.

### Koyfin

**Set.** [Produktsiden](https://www.koyfin.com/) viser eksempler på tilpassede oversigter. Vi afprøvede ingen kontofunktioner.

**Dokumenteret.** [My Dashboards](https://www.koyfin.com/help/mydashboards-myd/) beskriver sammenkoblede paneler, så et valg kan opdatere flere visninger.

**Valg.** Bevar det valgte sted på tværs af nyheder, økonomi og kortlag. Gendan gemte visninger lokalt. Undgå et krav om først at bygge et arbejdsrum eller trække elementer mellem paneler.

### QuantConnect

**Set.** [Det offentlige eksempel](https://www.quantconnect.com/) viser både en strategis værdi og et sammenligningsgrundlag.

**Dokumenteret.** [Resultatguiden](https://www.quantconnect.com/docs/v2/cloud-platform/backtesting/results) adskiller samlede og rullende mål, handler og rapporter.

**Valg.** Start med testperiode, sammenligningsgrundlag og største fald. Markér manglende sammenligningsdata. Lad brugeren folde antagelser og detaljer ud. Hold handel og fulde logfiler ude af overblikket.

## Hvad skal afprøves?

Hypotesen er, at en synlig stedsøgning og et fast stedpanel gør det lettere at gå fra kort til kilde. Mål handlinger og bevaret position ved skift fra nyheder til skibsruter. Observer senere, om førstegangsbrugere finder søgningen inden fem sekunder og kan forklare forskellen på en lokal udgiver og en omtale af byen.
