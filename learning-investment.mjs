// Nordværk is a fictional company. Amounts are local to each exercise.
export const topics=[
  {
    id:'ratio',title:'Nøgletal og driftsmargin',minutes:15,
    body:'Hvor meget tjener Nordværk på hver krone, det sælger for? Del driftsresultatet før renter og skat (EBIT) med omsætningen. Med 12 mio. kr. i EBIT og 120 mio. kr. i omsætning beholder virksomheden 10 øre pr. salgskrone før renter og skat.',
    task:'Året efter når omsætningen 150 mio. kr. og EBIT 13,5 mio. kr. Beregn driftsmarginen og forklar, hvordan indtjeningen og marginen kan bevæge sig i hver sin retning.',
    check:'13,5 / 150 = 9 %. EBIT er steget med 12,5 %, mens omsætningen er steget med 25 %. Derfor falder marginen med 1 procentpoint.',
    q:'Hvor høj skulle EBIT være ved 150 mio. kr. i omsætning for at fastholde en margin på 10 %?',
    answers:['12 mio. kr.','15 mio. kr.','16,5 mio. kr.'],correct:1,
    why:'10 % af 150 mio. kr. er 15 mio. kr. Det er 1,5 mio. kr. mere end det realiserede driftsresultat.',
    href:'#viden/kvalitet',action:'Undersøg lønsomhed',
    source:['SEC · Læs et regnskab','https://www.sec.gov/investor/pubs/begfinstmtguide.htm']
  },
  {
    id:'dcf',title:'Nutidsværdi med DCF',minutes:25,
    body:'En DCF-model omregner fremtidige pengestrømme til deres værdi i dag. Brug de vægtede kapitalomkostninger som afkastkrav for frie pengestrømme til både ejere og långivere. Ved et årligt krav på 10 % er 11 mio. kr. om ét år værd 10 mio. kr. i dag.',
    task:'Et projekt giver 11 mio. kr. om ét år og 12,1 mio. kr. om to år og lukker derefter uden restværdi. Beregn nutidsværdien af betalingerne ved et årligt afkastkrav på henholdsvis 10 % og 20 %.',
    check:'Ved 10 % får du 11 / 1,10 + 12,1 / 1,10² = 20 mio. kr. Ved 20 % får du 11 / 1,20 + 12,1 / 1,20² ≈ 17,57 mio. kr. Det højere krav sænker værdien af begge betalinger.',
    q:'Projektet koster 18 mio. kr. i dag. Hvad er nettonutidsværdien ved 10 %?',
    answers:['20 mio. kr.','5,1 mio. kr.','2 mio. kr.'],correct:2,
    why:'Nettonutidsværdien er nutidsværdien af indbetalingerne fratrukket startudgiften. Her er det 20 − 18 = 2 mio. kr.',
    href:'#viden/value',action:'Læs om valueinvestering',
    source:['NYU Stern · DCF med Aswath Damodaran (PDF)','https://pages.stern.nyu.edu/adamodar/pdfiles/eqnotes/dcfall2pg.pdf']
  },
  {
    id:'multipler',title:'Multipler og EV/EBITDA',minutes:20,
    body:'EV/EBITDA sammenholder værdien af driften med indtjeningen før renter, skat og afskrivninger. I et enkelt selskab med aktier til 90 mio. kr., gæld på 40 mio. kr. og overskydende kontanter på 10 mio. kr. er virksomhedsværdien (EV) 120 mio. kr. Med EBITDA på 15 mio. kr. er multiplen 8×.',
    task:'Sammenlignelige selskaber handles til 7–9 gange EBITDA. Beregn intervallet for Nordværks aktieværdi med samme EBITDA, gæld og kontanter som i eksemplet.',
    check:'EV ligger mellem 7 × 15 = 105 og 9 × 15 = 135 mio. kr. Træk nettogælden på 30 mio. kr. fra begge ender. Aktierne er dermed vurderet til 75–105 mio. kr. i alt.',
    q:'Hvilken forskel kan gøre en direkte sammenligning af to ens EV/EBITDA-multipler misvisende?',
    answers:['Meget forskellige investeringsbehov','Forskelligt antal udstedte aktier','Forskellig kurs efter et aktiesplit'],correct:0,
    why:'EBITDA tager ikke højde for de nødvendige investeringer i fx maskiner. To selskaber med ens EBITDA kan derfor have forskellige frie pengestrømme.',
    href:'#viden/periodisering',action:'Tjek indtjeningens kontantandel',
    source:['CFI · Beregn EV/EBITDA','https://corporatefinanceinstitute.com/resources/valuation/ev-ebitda/']
  },
  {
    id:'moat',title:'Varige konkurrencefordele',minutes:20,
    body:'En økonomisk voldgrav er en fordel, der kan beskytte en virksomheds indtjening mod konkurrenter. En kunde kan fx spare 20.000 kr. om året på et andet regnskabssystem, men flytning af data og oplæring koster 80.000 kr. Kunden skal bruge fire år på at tjene skiftet hjem, når vi ser bort fra renter.',
    task:'Konkurrenten tilbyder nu at betale 60.000 kr. af skifteomkostningen. Beregn den nye tilbagebetalingstid, og foreslå en måling, der kan udfordre tesen om loyale kunder.',
    check:'Kunden betaler selv 20.000 kr. og tjener dem hjem på ét år. Sammenlign fx andelen af kunder, der forlader leverandøren ved kontraktudløb, før og efter at tilbuddet blev indført.',
    q:'Hvilken observation svækker mest tesen om, at høje skifteomkostninger fastholder kunderne?',
    answers:['Selskabet får flere sælgere','Kunderne skifter ofte trods fuld egenbetaling','Omsætningen vokser med 2 %'],correct:1,
    why:'Hyppige leverandørskift trods høje udgifter udfordrer direkte den mekanisme, som skulle beskytte indtjeningen.',
    href:'./investorer.html#profil/Warren%20Buffett',action:'Udforsk Warren Buffett i People',
    source:['CFI · Kunders omkostninger ved at skifte','https://corporatefinanceinstitute.com/resources/management/switching-costs/']
  },
  {
    id:'kapitalstruktur',title:'Kapitalstruktur og WACC',minutes:25,
    body:'WACC er et vægtet gennemsnit af ejernes afkastkrav og gældens omkostning efter skat. Brug markedsværdier til at beregne vægtene. Hvis lånerenten er 5 %, skattesatsen er 25 %, og rentefradraget kan udnyttes fuldt ud, koster gælden 5 % × 0,75 = 3,75 % efter skat.',
    task:'Nordværk finansieres med 60 % egenkapital og 40 % gæld, og ejerne kræver 10 % i afkast. Beregn WACC med eksemplets skatteforhold først ved en lånerente på 5 % og så ved 7 %, mens vægtene er uændrede.',
    check:'Først får du 0,60 × 10 % + 0,40 × 5 % × 0,75 = 7,5 %. Ved 7 % i lånerente stiger WACC til 8,1 %. Gældens vægt og rentefradraget dæmper ændringen.',
    q:'Hvad sker der med WACC ved 5 % i lånerente, hvis hele rentefradraget bortfalder og alt andet er uændret?',
    answers:['Den falder til 7 %','Den forbliver 7,5 %','Den stiger til 8 %'],correct:2,
    why:'Uden rentefradrag bidrager gælden med 0,40 × 5 % = 2 procentpoint. Egenkapitalen bidrager stadig med 6 procentpoint.',
    href:'#viden/gearing',action:'Undersøg gearing',
    source:['OpenStax · Regn på WACC','https://openstax.org/books/principles-finance/pages/17-3-calculating-the-weighted-average-cost-of-capital']
  },
  {
    id:'ma',title:'Fusioner og opkøb',minutes:25,
    body:'Ved et opkøb er synergien den ekstra værdi, virksomhederne kan skabe sammen. Hvis et fælles lager sparer udgifter med en nutidsværdi på 20 mio. kr., og sammenlægningen koster 6 mio. kr. i dag, er nettosynergien 14 mio. kr. En del af den kan gå til sælgeren som en højere købspris.',
    task:'Køberen tilbyder 110 mio. kr. for alle aktierne i et gældfrit selskab, der er 100 mio. kr. værd alene. Fordel de 14 mio. kr. i nettosynergi mellem parterne, og find den pris, hvor køberen går i nul.',
    check:'Sælger får en præmie på 110 − 100 = 10 mio. kr. Køber beholder 14 − 10 = 4 mio. kr. Ved en pris på 114 mio. kr. tilfalder hele nettosynergien sælger.',
    q:'Hvad bliver køberens nettogevinst ved en pris på 110 mio. kr., hvis sammenlægningen koster 12 mio. kr.?',
    answers:['−2 mio. kr.','2 mio. kr.','8 mio. kr.'],correct:0,
    why:'De samlede besparelser på 20 mio. kr. skal dække både 12 mio. kr. i omkostninger og 10 mio. kr. i præmie. Der mangler 2 mio. kr.',
    href:'#radar/journal',action:'Skriv en opkøbstese i journalen',
    source:['NYU Stern · Værdiansættelse af opkøb (PDF)','https://pages.stern.nyu.edu/~adamodar/pdfiles/AcqValn.pdf']
  },
  {
    id:'lbo',title:'Gældsfinansierede opkøb',minutes:30,
    body:'I et gældsfinansieret opkøb (LBO) kan virksomhedens pengestrømme bruges til at afdrage på lånene. En fond køber fx en virksomhed for 100 mio. kr. med 60 mio. kr. i gæld og 40 mio. kr. fra fonden. Falder nettogælden til 35 mio. kr., er egenkapitalen nu 65 mio. kr. værd ved uændret virksomhedsværdi.',
    task:'Beregn, hvor mange gange fonden får sin investering tilbage ved et salg til henholdsvis 120 og 70 mio. kr. i virksomhedsværdi. Brug 35 mio. kr. i nettogæld ved salget og se bort fra gebyrer og udbytter.',
    check:'Ved 120 mio. kr. får fonden (120 − 35) / 40 ≈ 2,13 gange sit indskud. Ved 70 mio. kr. får den (70 − 35) / 40 ≈ 0,88 gange indskuddet. Multiplen siger intet om afkastet pr. år uden en ejerperiode.',
    q:'Hvilken virksomhedsværdi ved salg giver præcis det oprindelige indskud tilbage med 35 mio. kr. i nettogæld?',
    answers:['40 mio. kr.','75 mio. kr.','100 mio. kr.'],correct:1,
    why:'Virksomhedsværdien skal dække både nettogælden på 35 mio. kr. og fondens oprindelige indskud på 40 mio. kr.',
    href:'#viden/gearing',action:'Se, hvordan gearing virker',
    source:['CFI · Virksomheder egnede til LBO','https://corporatefinanceinstitute.com/resources/valuation/good-lbo-candidate/']
  },
  {
    id:'kredit',title:'Forventet kredittab',minutes:20,
    body:'I en enkel etårig kreditmodel ganger du eksponeringen ved misligholdelse (EAD) med sandsynligheden for misligholdelse (PD) og tabsandelen i så fald (LGD). For et lån på 1 mio. kr. med PD på 2 % og LGD på 40 % bliver det forventede tab 8.000 kr. Ved faktisk misligholdelse er det anslåede tab på lånet 400.000 kr.',
    task:'Stresstest lånet ved at øge PD til 4 % og LGD til 55 %. Beregn ændringen i forventet tab, hvis eksponeringen fortsat er 1 mio. kr.',
    check:'1.000.000 × 0,04 × 0,55 = 22.000 kr. Det er 14.000 kr. mere end før, fordi både sandsynligheden for misligholdelse og tabet i tilfælde af misligholdelse stiger.',
    q:'Banken får ekstra sikkerhed, som øger det beløb, den kan inddrive efter misligholdelse. Hvilket input falder direkte?',
    answers:['EAD','PD','LGD'],correct:2,
    why:'En større inddrivelse reducerer tabsandelen ved misligholdelse. I eksemplet er lånebeløbet og låntagerens betalingsevne uændrede.',
    href:'./investorer.html#profil/Howard%20Marks',action:'Udforsk Howard Marks i People',
    source:['CFI · Eksponering og forventet tab','https://corporatefinanceinstitute.com/resources/commercial-lending/exposure-at-default-ead/']
  },
  {
    id:'obligationer',title:'Obligationer og kuponer',minutes:15,
    body:'En fastforrentet obligation med en pålydende værdi på 1.000 kr. og en årlig kupon på 4 % betaler 40 kr. om året. Betaler du 950 kr. for obligationen, er den direkte rente 40 / 950 ≈ 4,21 %. Den effektive rente tager også højde for betalingen ved udløb.',
    task:'Du køber obligationen til 950 kr. lige efter en kuponbetaling og får både den sidste kupon og 1.000 kr. ved udløbet om ét år. Find det samlede afkast i kroner og procent før skat og omkostninger.',
    check:'Du modtager 40 kr. i rente og tjener 50 kr. på indfrielsen. Det giver 90 kr. i alt, svarende til 90 / 950 ≈ 9,47 % på ét år.',
    q:'Hvad får en ny køber i årlig kupon, hvis obligationens pris stiger til 1.050 kr.?',
    answers:['40 kr.','42 kr.','50 kr.'],correct:0,
    why:'Den faste kupon beregnes af den pålydende værdi på 1.000 kr. Markedsprisen påvirker køberens direkte rente.',
    href:'#viden/direkte-rente',action:'Læs om direkte rente',
    source:['Investor.gov · Sådan fungerer obligationer','https://www.investor.gov/introduction-investing/investing-basics/glossary/bonds']
  },
  {
    id:'rentefoelsomhed',title:'Rentefølsomhed og varighed',minutes:20,
    body:'Modificeret varighed giver et skøn over, hvor følsom en obligationskurs er over for små ændringer i den effektive rente. Gang ændringen i renten med den negative varighed. Ved en varighed på 5 og en rentestigning på 0,25 procentpoint falder kursen omtrent 5 × 0,25 % = 1,25 %.',
    task:'To obligationer har hver en markedsværdi på 100.000 kr. og en modificeret varighed på henholdsvis 2 og 8. Beregn det omtrentlige tab på hver, hvis begge effektive renter stiger med 50 basispoint.',
    check:'50 basispoint er 0,5 procentpoint. Kurserne falder omtrent 1 % og 4 %, svarende til 1.000 kr. og 4.000 kr. Samlet er tabet ca. 5.000 kr. på 200.000 kr.',
    q:'Hvad sker der omtrent med kursen på obligationen med varighed 8, hvis renten i stedet falder med 25 basispoint?',
    answers:['Den falder 2 %','Den stiger 2 %','Den stiger 0,2 %'],correct:1,
    why:'−8 × (−0,0025) = 0,02. Kursen stiger ca. 2 %. Ved større renteændringer kan krumningen i sammenhængen mellem kurs og rente få større betydning.',
    href:'#viden/modificeret-varighed',action:'Se formlen for varighed',
    source:['FINRA · Varighed og renterisiko','https://syndication.finra.org/content/duration-what-interest-rate-hike-could-do-your-bond-portfolio']
  }
]
