// All numeric exercises are self-contained examples, independent of the live snapshot.
export const topics=[
  {
    id:'makro',title:'Fra styringsrente til forbrug',minutes:15,
    body:'Når centralbanken hæver renten, kan bankernes lån blive dyrere. En familie med variabel rente får så mindre til forbrug, mens en familie med fast rente først mærker ændringen på lånet ved en ny aftale. Det er en af grundene til, at en rentebeslutning virker med forsinkelse.',
    task:'En familie skylder 2 mio. kr. uden afdrag. Beregn merudgiften pr. måned før skat, hvis banken hæver den årlige lånerente fra 3,00 til 3,60 % og fordeler renterne jævnt over året.',
    check:'Forskellen er 0,60 procentpoint. 2.000.000 × 0,006 giver 12.000 kr. ekstra om året eller 1.000 kr. om måneden.',
    q:'Styringsrenten stiger med 25 basispoint. Hvad kan du udlede af det alene?',
    answers:['Alle lånerenter stiger lige meget','Styringsrenten er steget 0,25 procentpoint','Inflationen falder straks 0,25 procentpoint'],
    correct:1,why:'100 basispoint svarer til ét procentpoint. Bankernes reaktion og virkningen på priserne afhænger af flere forhold.',
    href:'#marked/centralbanker',action:'Se rentebeslutninger på globussen',
    source:['ECB · Sådan påvirker pengepolitik økonomien','https://www.ecb.europa.eu/mopo/intro/transmission/html/index.en.html']
  },
  {
    id:'valuta',title:'Valuta i virksomhedens budget',minutes:15,
    body:'En dansk importør med en regning i dollar er udsat for en stigende dollarkurs. Ved 6,80 DKK pr. USD koster en regning på 10.000 USD 68.000 kr. En eksportør, der skal modtage samme beløb, har den modsatte risiko.',
    task:'En virksomhed skal betale 40.000 USD og modtage 15.000 USD samme dag. Beregn ændringen i nettoudgiften i kroner, hvis dollaren stiger fra 6,80 til 7,10 DKK. Se bort fra gebyrer.',
    check:'Virksomheden mangler 25.000 USD. Nettoudgiften stiger fra 170.000 til 177.500 kr., altså med 7.500 kr.',
    q:'Hvad sker der med nettoudgiften, hvis kursen i stedet falder med 0,10 DKK pr. USD?',
    answers:['Den falder 4.000 kr.','Den stiger 2.500 kr.','Den falder 2.500 kr.'],
    correct:2,why:'Det er nettobetalingen på 25.000 USD, der ændrer værdi. Et fald på 10 øre sparer virksomheden 2.500 kr.',
    href:'#radar/replay/27',action:'Undersøg USD/DKK i Historik',
    source:['Danmarks Nationalbank · Valutakurser','https://www.nationalbanken.dk/da/vores-arbejde/stabile-priser-pengepolitik-og-dansk-oekonomi/valutakurser']
  },
  {
    id:'futures',title:'Futures og kontraktstørrelse',minutes:20,
    body:'En future er en standardiseret aftale om fremtidig afregning. Hvis én kontrakt dækker 1.000 tønder olie, ændrer en prisbevægelse på 0,01 USD pr. tønde kontraktens værdi med 10 USD. En køber tjener på en stigning, mens en sælger taber det samme før omkostninger.',
    task:'Du har i et regneeksempel købt to kontrakter på hver 1.000 tønder til 75,20 USD pr. tønde. Beregn resultatet, hvis du lukker begge ved 74,85 USD uden gebyrer.',
    check:'Prisen falder 0,35 USD pr. tønde. Resultatet er −0,35 × 1.000 × 2 = −700 USD.',
    q:'Hvad bliver resultatet for en sælger af én kontrakt ved samme prisfald?',
    answers:['+350 USD','−350 USD','+700 USD'],
    correct:0,why:'Sælgeren vinder 0,35 USD på hver af de 1.000 tønder i én kontrakt.',
    href:'#viden/future',action:'Gennemgå en futureskontrakt',
    source:['CME Group · Beregn gevinst og tab på futures','https://www.cmegroup.com/education/courses/introduction-to-futures/calculating-futures-contract-profit-or-loss']
  },
  {
    id:'optioner',title:'Optionens værdi ved udløb',minutes:20,
    body:'En calloption giver køberen ret til at købe en aktie til en aftalt pris, også kaldet strike. Ved udløb er værdien pr. aktie det største af nul og aktiekursen minus strike. Med strike 100 kr. og en betalt præmie på 6 kr. går køberen først i nul ved kurs 106 før gebyrer.',
    task:'Beregn både værdien og køberens nettoresultat pr. aktie ved udløbskurserne 90, 103 og 115. Brug strike og præmie fra eksemplet.',
    check:'Værdierne er 0, 3 og 15 kr. Træk præmien på 6 kr. fra hver værdi. Nettoresultaterne bliver −6, −3 og +9 kr.',
    q:'Hvordan kan en call være noget værd ved udløb, selv om køberen taber penge?',
    answers:['Køberen har aldrig betalt præmie','Værdien er mindre end den betalte præmie','Aktiekursen er under strike'],
    correct:1,why:'Ved kurs 103 er retten til at købe for 100 kr. værd 3 kr. Køberen gav 6 kr. for retten og har derfor tabt 3 kr.',
    href:'#viden/call',action:'Læs om calloptioner',
    source:['Investor.gov · Introduktion til optioner','https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-63']
  },
  {
    id:'hedging',title:'Afdækning og basisrisiko',minutes:25,
    body:'Et bageri kan købe hvedefutures for at begrænse virkningen af stigende indkøbspriser. Lokal hvede og børsens standardhvede kan dog ændre pris i forskelligt tempo. Den risiko, der opstår, når forskellen mellem de to priser ændrer sig, kaldes basisrisiko.',
    task:'Bageriet skal købe 100 ton og har købt futures svarende til hele mængden. Den lokale pris stiger 160 kr. pr. ton, mens futuresprisen stiger 130 kr. pr. ton. Beregn den resterende merudgift før omkostninger.',
    check:'Hveden koster 16.000 kr. ekstra, og futures giver 13.000 kr. i gevinst. De resterende 3.000 kr. skyldes forskellen i prisændringerne.',
    q:'Hvad ville merudgiften være, hvis bageriet kun havde afdækket 50 ton?',
    answers:['1.500 kr.','8.000 kr.','9.500 kr.'],
    correct:2,why:'Den fysiske ordre er stadig på 100 ton. Gevinsten falder til 50 × 130 = 6.500 kr., som trækkes fra de 16.000 kr.',
    href:'#viden/basis-momentum',action:'Udforsk prisforskelle i råvarer',
    source:['CME Group · Sådan afdækker virksomheder prisrisiko','https://www.cmegroup.com/education/courses/introduction-to-futures/understanding-the-role-of-hedgers']
  },
  {
    id:'energi',title:'Hvad fortæller gaslagrene?',minutes:15,
    body:'Fyldningsgraden viser, hvor meget af den brugbare lagerkapacitet der er i brug. Et lager med 80 TWh gas og 100 TWh kapacitet er 80 % fyldt. Hvor meget gas der kan leveres på en kold dag, afhænger også af, hvor hurtigt den kan trækkes ud.',
    task:'I en uge tilføres 3 TWh, og der trækkes 8 TWh ud. Beregn den nye beholdning, ændringen i fyldningsgrad i procentpoint og det relative fald i beholdningen. Antag uændret kapacitet og ingen tab.',
    check:'80 + 3 − 8 giver 75 TWh. Fyldningsgraden falder fra 80 til 75 %, altså 5 procentpoint. Beholdningen falder med 5 / 80 = 6,25 %.',
    q:'To lagre er begge 75 % fyldte. Hvad kan du med sikkerhed sige?',
    answers:['De bruger samme andel af deres kapacitet','De indeholder lige mange TWh','De kan levere lige meget pr. døgn'],
    correct:0,why:'Procenttallet viser en andel. Et større lager kan indeholde mere gas, og den mulige udtrækshastighed kan variere.',
    href:'#energi/lagre/euGas',action:'Sammenlign europæiske gaslagre',
    source:['EIA · Kapacitet og udtræk fra gaslagre','https://www.eia.gov/naturalgas/storage/basics/']
  },
  {
    id:'elmarked',title:'Elpriser i DK1 og DK2',minutes:20,
    body:'Vestdanmark og Østdanmark har hvert sit elprisområde, DK1 og DK2. Når der er begrænset plads på elnettet, kan priserne være forskellige i samme tidsrum. En pris på 400 kr. pr. MWh svarer til 40 øre pr. kWh før tariffer, afgifter og moms.',
    task:'I samme kvarter er prisen 420 kr. pr. MWh i DK1 og 660 kr. pr. MWh i DK2. Hvad er forskellen i ren eludgift for to fabrikker, der hver bruger en konstant effekt på 2 MW i kvarteret?',
    check:'Hver fabrik bruger 2 MW × 0,25 timer = 0,5 MWh. Udgiften er 210 kr. i DK1 og 330 kr. i DK2. Forskellen er 120 kr.',
    q:'Hvad bliver prisforskellen i kroner, hvis begge fabrikker holder samme effekt i en hel time ved uændrede priser?',
    answers:['240 kr.','480 kr.','960 kr.'],
    correct:1,why:'En time ved 2 MW giver 2 MWh. Hver MWh koster 240 kr. mere i DK2 end i DK1.',
    href:'#energi/el/DK1/1/DK2',action:'Sammenlign DK1 og DK2',
    source:['Nord Pool · Prisområder og flaskehalse','https://www.nordpoolgroup.com/en/the-power-market/Bidding-areas/']
  },
  {
    id:'likviditet',title:'Virksomhedens likviditet',minutes:20,
    body:'En virksomhed kan have overskud og alligevel mangle penge på lønningsdagen. I et likviditetsbudget tæller en faktura som indbetaling den dag, kunden forventes at betale. Derfor følger du saldoen efter hver betaling, også når måneden samlet ender i plus.',
    task:'En virksomhed har 80.000 kr. mandag morgen, betaler løn på 110.000 kr. tirsdag og modtager 140.000 kr. fredag. Beregn den laveste saldo, saldoen fredag aften og det mindste lånebehov uden andre betalinger.',
    check:'Uden finansiering ville saldoen være −30.000 kr. tirsdag og 110.000 kr. fredag. En kredit på mindst 30.000 kr. dækker hullet frem til fredag, når vi ser bort fra renter og gebyrer.',
    q:'Hvad er det største træk på kreditten, hvis kunden i stedet betaler hele beløbet mandag?',
    answers:['30.000 kr.','110.000 kr.','0 kr.'],
    correct:2,why:'Mandag vokser saldoen til 220.000 kr., før lønnen trækkes. Tidspunktet ændrer lånebehovet, selv om slutsaldoen er den samme.',
    href:'#radar/journal',action:'Notér en plan for sene betalinger',
    source:['Virksomhedsguiden · Lav et likviditetsbudget','https://virksomhedsguiden.dk/content/ydelser/likviditetsbudget/6451e0a5-56ed-4292-a8d7-74c54d00a18e/']
  },
  {
    id:'stresstest',title:'Stresstest en portefølje',minutes:25,
    body:'I en stresstest vælger du en belastning og regner på, hvad den vil betyde. Du kan for eksempel undersøge et samtidigt fald i aktier og obligationer. Resultatet fortæller, hvad dine antagelser koster, mens sandsynligheden for scenariet stadig er ukendt.',
    task:'Fordel 100.000 kr. med 60 % i aktier og 40 % i obligationer. Beregn tabet, hvis aktierne falder 20 % og obligationerne 5 %. Find derefter det største aktiefald, der holder det samlede tab på højst 10.000 kr. ved samme obligationsfald.',
    check:'Aktierne taber 12.000 kr. og obligationerne 2.000 kr. Det samlede tab er 14.000 kr. Med et loft på 10.000 kr. er der 8.000 kr. tilbage til aktietab, svarende til 13⅓ % af 60.000 kr.',
    q:'Hvad er porteføljens værdi efter det første scenarie?',
    answers:['86.000 kr.','75.000 kr.','88.000 kr.'],
    correct:0,why:'De to beholdninger er efter faldet henholdsvis 48.000 og 38.000 kr. Begge tab bidrager til resultatet.',
    href:'#radar/portefoelje',action:'Afprøv et aktiefald i Portefølje',
    source:['Bank of England · Et konkret stresscenarie','https://www.bankofengland.co.uk/news/2025/march/boe-launches-the-2025-bank-capital-stress-test']
  },
  {
    id:'var',title:'VaR og Expected Shortfall',minutes:25,
    body:'Value at Risk (VaR) angiver en tabsgrænse ved et valgt niveau og en valgt tidshorisont. Sortér 100 lige vægtede dagstab fra mindst til størst. Her bruger vi det 95. tal som historisk 95 % VaR og gennemsnittet af de fem største tab som 95 % Expected Shortfall (ES).',
    task:'Det 95. tab er 8.000 kr. De fem største er 9.000, 10.000, 11.000, 12.000 og 18.000 kr. Beregn begge risikomål og gentag med 38.000 kr. som det største tab.',
    check:'VaR er 8.000 kr. i begge tilfælde. Først er ES 60.000 / 5 = 12.000 kr. Med det større tab bliver ES 80.000 / 5 = 16.000 kr.',
    q:'Hvorfor kan ES stige, selv om VaR er uændret?',
    answers:['VaR er altid det største tab','De værste tab kan vokse uden at flytte grænsen','ES måler kun antallet af tabsdage'],
    correct:1,why:'Her ændrer vi kun det største tab. Det indgår i gennemsnittet af de fem værste dage, mens tabet på plads 95 er det samme.',
    href:'#viden/expected-shortfall',action:'Undersøg Expected Shortfall',
    source:['BIS · Markedsrisiko, afsnit 10.17 og 10.18','https://www.bis.org/committees/bcbs/basel-framework/standard/mar/10/inforce/2023-01-01/published/2020-03-27']
  }
]
