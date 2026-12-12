export const topics=[
  {
    id:'marked',title:'Aktier og obligationer',minutes:15,
    body:'Et rederi kan skaffe kapital ved at udstede aktier eller obligationer. Med en aktie ejer du en andel af rederiet. Med en almindelig virksomhedsobligation låner du rederiet penge på aftalte vilkår. Selv når udbyttet bortfalder, skylder rederiet stadig långiverne de aftalte betalinger.',
    task:'Rederiet har 1.000 ens aktier og beslutter at udbetale 20.000 kr. i samlet udbytte. Sammenlign betalingen for 10 aktier med årets rente på en obligation med 4.000 kr. i pålydende værdi og en årlig kupon på 4 %.',
    check:'De 10 aktier giver 1 % af udbyttet, altså 200 kr. Den aftalte rentebetaling er 4 % af 4.000 kr., altså 160 kr. Beløbene alene fortæller ikke, hvilken investering der gav det højeste afkast.',
    q:'Hvad sker der med den aftalte rente på en almindelig fastforrentet obligation, hvis rederiet fordobler udbyttet?',
    answers:['Den fordobles','Den er uændret','Den bortfalder'],correct:1,
    why:'Obligationens vilkår fastsætter renten. Beslutningen om udbytte gælder aktionærerne.',
    href:'#marked',action:'Udforsk børser på globussen',
    source:['Investor.gov · Obligationer','https://www.investor.gov/introduction-investing/investing-basics/investment-products/bonds-or-fixed-income-products/bonds']
  },
  {
    id:'afkast',title:'Kursændring og afkast',minutes:15,
    body:'Det samlede afkast medregner både kursændring og udbetalinger. En aktie købt for 100 kr. og solgt for 97 kr. efter et udbytte på 5 kr. har givet 2 % før skat og omkostninger. En kursgraf alene kan derfor give et misvisende billede.',
    task:'Du køber 10 aktier til 80 kr. stykket, modtager 3 kr. i udbytte pr. aktie og sælger alle til kurs 85. Beregn kursafkast og samlet afkast før skat og omkostninger.',
    check:'Kursgevinsten er 50 kr. på 800 kr., svarende til 6,25 %. Med 30 kr. i udbytte bliver gevinsten 80 kr. og det samlede afkast 10 %.',
    q:'En aktie falder fra 200 til 190 kr. og betaler 6 kr. i udbytte. Hvad er det samlede afkast før skat og omkostninger?',
    answers:['−5 %','+3 %','−2 %'],correct:2,
    why:'Du taber 10 kr. på kursen og modtager 6 kr. i udbytte. Nettotabet på 4 kr. svarer til 2 % af købsprisen.',
    href:'#viden/simpelt-afkast',action:'Se formlen for simpelt afkast',
    source:['FINRA · Samlet afkast','https://www.finra.org/investors/investing/investing-basics/evaluating-performance']
  },
  {
    id:'rente',title:'Rentes rente og nutidsværdi',minutes:20,
    body:'Når renterne bliver stående, får du også rente af tidligere renter. Ved 5 % om året vokser 1.000 kr. til 1.050 kr. efter ét år og 1.102,50 kr. efter to. Du kan vende regnestykket om og finde nutidsværdien af en fremtidig betaling ved at dividere med den samlede vækstfaktor.',
    task:'Et projekt giver én betaling på 12.100 kr. om to år. Find nutidsværdien ved et årligt afkastkrav på først 10 % og dernæst 5 %. Hold betalingen fast.',
    check:'Med 10 % er værdien 12.100 / 1,10² = 10.000 kr. Med 5 % er den 12.100 / 1,05² ≈ 10.975 kr. Det lavere afkastkrav giver en højere nutidsværdi.',
    q:'Hvad er 2.000 kr. værd efter to år ved 10 % årlig rente med årlig rentetilskrivning og ingen hævninger?',
    answers:['2.420 kr.','2.400 kr.','2.200 kr.'],correct:0,
    why:'I andet år beregnes renten af 2.200 kr. De første 200 kr. i rente bidrager selv med 20 kr.',
    href:'#viden/effektiv-rente',action:'Undersøg effektiv rente',
    source:['Investor.gov · Beregn rentes rente','https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator']
  },
  {
    id:'risiko',title:'Risiko og koncentration',minutes:20,
    body:'Flere værdipapirer kan være følsomme over for samme hændelse. Ejer du både flyselskaber og en fond med mange flyselskaber, kan en stigning i brændstofpriserne ramme begge dele. Du kan måle effekten i et konkret scenarie ved at gange hver positions vægt med dens antagne afkast og lægge bidragene sammen.',
    task:'En portefølje består af 60 % i A og 40 % i B. I en stresstest falder A med 15 %, mens B stiger med 5 %. Beregn porteføljens afkast, og gentag med lige store vægte.',
    check:'Bidragene er −9 og +2 procentpoint, så porteføljen taber 7 %. Med lige vægte bliver tabet 5 %. Du har kun undersøgt ét tænkt scenarie.',
    q:'En aktie udgør 25 % af porteføljen og falder 20 %. Resten står stille. Hvor stort er porteføljens tab?',
    answers:['20 %','5 %','25 %'],correct:1,
    why:'Kun en fjerdedel af kapitalen rammes af faldet. Tabet bliver 0,25 × 20 % = 5 %.',
    href:'#radar/portefoelje',action:'Afprøv en portefølje i Radar',
    source:['FINRA · Koncentrationsrisiko','https://www.finra.org/investors/insights/concentration-risk']
  },
  {
    id:'regnskab',title:'Læs en balance',minutes:20,
    body:'Balancen viser, hvad en virksomhed råder over på en bestemt dato, og hvordan det er finansieret. Aktiverne svarer til summen af forpligtelser og egenkapital. Et selskab med aktiver for 500 mio. kr. og forpligtelser for 350 mio. kr. har derfor en bogført egenkapital på 150 mio. kr.',
    task:'Selskabet optager et lån på 100 mio. kr. og lader hele beløbet stå på bankkontoen. Beregn de tre balanceposter umiddelbart efter lånet, og find egenkapitalens andel af aktiverne før og efter.',
    check:'Aktiverne stiger til 600 mio. kr. og forpligtelserne til 450 mio. kr. Egenkapitalen er stadig 150 mio. kr., så andelen falder fra 30 % til 25 %.',
    q:'En virksomhed køber en maskine kontant for 40.000 kr. og bogfører den som et aktiv til købsprisen. Hvordan ændres de samlede aktiver ved købet?',
    answers:['De stiger 40.000 kr.','De falder 40.000 kr.','De er uændrede'],correct:2,
    why:'Bankindeståendet falder lige så meget, som værdien af maskiner stiger. Senere afskrivninger er en særskilt post.',
    href:'#katalog/kilde/4',action:'Se kilden til Apples aktiver',
    source:['SEC · Læs et regnskab','https://www.sec.gov/about/reports-publications/investorpubsbegfinstmtguide']
  },
  {
    id:'cashflow',title:'Fra resultat til pengestrøm',minutes:20,
    body:'Et salg på kredit kan øge indtjeningen, før kunden betaler. En afskrivning reducerer derimod resultatet uden en samtidig udbetaling. For at gå fra resultat til pengestrøm fra driften lægger du blandt andet afskrivninger tilbage og trækker stigninger i kundetilgodehavender fra.',
    task:'Årets resultat er 80.000 kr., afskrivningerne er 15.000 kr., og kundetilgodehavenderne stiger med 25.000 kr. Beregn pengestrømmen fra driften uden andre korrektioner, og find ændringen i kontanter efter et kontant maskinkøb på 30.000 kr. som eneste øvrige betaling.',
    check:'Driften giver 80.000 + 15.000 − 25.000 = 70.000 kr. Maskinkøbet hører under investeringer. Samlet stiger kontantbeholdningen med 40.000 kr.',
    q:'En kunde betaler en faktura på 8.000 kr., som blev indtægtsført i sidste måned. Hvad sker der ved betalingen?',
    answers:['Kontanter stiger, og tilgodehavender falder','Omsætningen stiger igen','Pengestrømmen fra driften falder'],correct:0,
    why:'Kunden indfrier en gæld til virksomheden. Omsætningen blev registreret, da salget blev indtægtsført.',
    href:'#viden/periodisering',action:'Læs om periodisering',
    source:['IFRS Foundation · Pengestrømsopgørelsen','https://www.ifrs.org/issued-standards/list-of-standards/ias-7-statement-of-cash-flows/']
  },
  {
    id:'statistik',title:'Gennemsnit og median',minutes:15,
    body:'En stor handel kan trække gennemsnittet langt væk fra den typiske handelsstørrelse. Handler på 10, 12 og 98 mio. kr. har et gennemsnit på 40 mio. kr., mens den midterste handel er på 12 mio. kr. Medianen beskriver midten af de sorterede observationer, mens gennemsnittet fordeler den samlede volumen ligeligt.',
    task:'Fem handler er på 5, 6, 8, 9 og 72 mio. kr. Beregn gennemsnit og median, og undersøg, hvad der sker med begge mål, hvis den største handel rettes til 12 mio. kr.',
    check:'Gennemsnittet falder fra 20 til 8 mio. kr., mens medianen forbliver 8 mio. kr. Undersøg kilden, før du beslutter, om en usædvanlig handel er en fejl.',
    q:'Hvad er medianen af de fire handelsstørrelser 2, 4, 8 og 50 mio. kr.?',
    answers:['4 mio. kr.','16 mio. kr.','6 mio. kr.'],correct:2,
    why:'Der er et lige antal observationer. De to midterste værdier er 4 og 8, og deres gennemsnit er 6.',
    href:'#radar/afvigelser',action:'Undersøg afvigelser i Radar',
    source:['NIST · Gennemsnit og median','https://www.itl.nist.gov/div898/handbook/eda/section3/eda351.htm']
  },
  {
    id:'data',title:'Datakvalitet og revisioner',minutes:20,
    body:'Et nøgletal for januar kan blive offentliggjort i februar og rettet i marts. I en historisk test er det afgørende, hvilken version der var tilgængelig på beslutningsdagen. Gem både perioden, tidspunktet for offentliggørelsen og det tidspunkt, hvor dit system faktisk modtog værdien.',
    task:'Et januartal offentliggøres som 2,1 % den 10. februar og rettes til 1,8 % den 15. marts. Dit system modtager tallene samme dag. Hvilken januarværdi kan du bruge den 1. februar, 1. marts og 1. april?',
    check:'Den 1. februar mangler januarværdien. Den 1. marts har du 2,1 %, og den 1. april har du 1,8 %. Behold begge udgaver, så beslutningen fra marts kan genskabes.',
    q:'Et tal offentliggøres kl. 9.00 og kommer ind i dit system kl. 9.12. Hvad kan systemets automatiske test bruge kl. 9.05?',
    answers:['Den seneste tidligere modtagne værdi, hvis en findes','Det nye tal fra kl. 9.00','Den senest reviderede værdi i dag'],correct:0,
    why:'Systemet havde først det nye tal kl. 9.12. Bruger du tallet tidligere, får testen viden fra fremtiden.',
    href:'#radar/replay/11',action:'Sammenlign arkiverede udtræk',
    source:['FRED · Historiske dataversioner','https://fred.stlouisfed.org/docs/api/fred/realtime_period.html']
  },
  {
    id:'python',title:'Beregn afkast i Python',minutes:25,
    body:'I pandas beregner priser.pct_change() den relative ændring fra den foregående række. Ved en stigning fra 80 til 84 er resultatet 0,05, svarende til 5 %. Sortér først kurserne efter tidspunkt, så hver observation sammenlignes med den rigtige forgænger.',
    task:'Kør import pandas as pd i en notebook. Beregn dernæst pd.Series([100, 110, 99]).pct_change().mul(100).round(2) og forklar, hvorfor seriens samlede kursafkast er negativt.',
    check:'Du får NaN, 10 og −10. Første række mangler en tidligere kurs. Det andet udsving regnes fra 110, så slutkursen 99 svarer til et samlet tab på 1 %.',
    q:'Hvilket tal giver pct_change() for den sidste række, når kursen går fra 50 til 55, før du ganger med 100?',
    answers:['5','0,10','10'],correct:1,
    why:'Den relative ændring er (55 − 50) / 50 = 0,10. Ganger du med 100, får du ændringen i procent.',
    href:'#viden/geometrisk-afkast',action:'Forbind flere perioders afkast',
    source:['pandas · Beregn relative ændringer','https://pandas.pydata.org/docs/reference/api/pandas.Series.pct_change.html']
  },
  {
    id:'sql',title:'Opsummér handler med SQL',minutes:25,
    body:'I en handelstabel kan hver række være én handel. Med GROUP BY ticker får du én række pr. aktiesymbol, mens SUM(antal) lægger antallene sammen i hver gruppe. Køber du samme aktie i to handler på 20 og 30 styk, giver COUNT(*) værdien 2 og SUM(antal) værdien 50.',
    task:'Tabellen handler har kolonnerne ticker og antal med tre køb på henholdsvis A 10, B 5 og A 7. Skriv en forespørgsel, der viser det samlede antal købte aktier pr. ticker i alfabetisk orden.',
    check:'SELECT ticker, SUM(antal) AS stk FROM handler GROUP BY ticker ORDER BY ticker giver A med 17 og B med 5. Hver handel indgår én gang.',
    q:'Hvilken betingelse efter GROUP BY viser kun de tickere, hvor det samlede antal er over 10?',
    answers:['WHERE antal > 10','HAVING COUNT(*) > 10','HAVING SUM(antal) > 10'],correct:2,
    why:'HAVING filtrerer de beregnede grupper. COUNT(*) tæller handler, mens SUM(antal) summerer antallet af aktier.',
    href:'#katalog',action:'Find finansielle datakilder',
    source:['PostgreSQL · Grupper og summer','https://www.postgresql.org/docs/current/tutorial-agg.html']
  }
]
