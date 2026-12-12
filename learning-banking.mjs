// Fiktive regneeksempler. Beløb i abonnementsmodellen er uden moms.
export const topics=[
  {
    id:'budget',title:'Byg et driftsbudget',minutes:20,
    body:'Et driftsbudget forbinder virksomhedens aktiviteter med indtægter og udgifter. En betalingstjeneste budgetterer med 1.000 kunder til 120 kr. pr. måned. Hver kunde koster 35 kr. at betjene, og de faste udgifter er 68.000 kr. om måneden. Det giver et forventet driftsresultat på 17.000 kr.',
    task:'Lav to kolonner for en normal måned og en stille måned med 900 kunder. Beregn omsætning, variable udgifter og driftsresultat i begge kolonner. Hold prisen og de faste udgifter uændret.',
    check:'Med 1.000 kunder får du 120.000 − 35.000 − 68.000 = 17.000 kr. Med 900 får du 108.000 − 31.500 − 68.000 = 8.500 kr. Et fald på 10 % i kundetal halverer overskuddet.',
    q:'Hvor meget vokser månedens driftsresultat ved 20 ekstra kunder på samme vilkår?',
    answers:['700 kr.','1.700 kr.','2.400 kr.'],correct:1,
    why:'Hver ekstra kunde bidrager med 120 − 35 = 85 kr. De faste udgifter er uændrede, så effekten er 20 × 85 kr.',
    href:'#viden/saeson',action:'Undersøg sæsonvariation',
    source:['OpenStax · Driftsbudgetter','https://openstax.org/books/principles-managerial-accounting/pages/7-2-prepare-operating-budgets']
  },
  {
    id:'afvigelse',title:'Forklar budgetafvigelsen',minutes:20,
    body:'En betalingstjeneste forventede 1.000 kunder til 120 kr. og fik 900 til 125 kr. Omsætningen blev 112.500 kr. mod de planlagte 120.000 kr. For at skille mængde fra pris kan du først regne med det faktiske kundetal og den planlagte pris.',
    task:'Beregn omsætningen ved 900 kunder til budgetprisen. Brug mellemregningen til at forklare de manglende 7.500 kr. i to trin.',
    check:'Ved budgetprisen giver 900 kunder 108.000 kr. De færre kunder koster 12.000 kr., mens prisstigningen bidrager med 4.500 kr. Samlet bliver det −7.500 kr.',
    q:'Hvad sker der med prisbidraget, hvis alle 900 kunder i stedet betaler 118 kr.?',
    answers:['Det bliver −2.000 kr.','Det bliver +1.800 kr.','Det bliver −1.800 kr.'],correct:2,
    why:'Prisforskellen på −2 kr. ganges med det faktiske antal kunder, som er 900.',
    href:'#viden/z-score',action:'Sæt afvigelser i perspektiv',
    source:['ACCA · Fleksible budgetter','https://www.accaglobal.com/sg/en/student/exam-support-resources/fundamentals-exams-study-resources/f5/technical-articles/budgeting1.html']
  },
  {
    id:'enhed',title:'Indtjening pr. kunde',minutes:15,
    body:'Dækningsbidraget viser, hvor meget en ekstra kunde bidrager til at dække faste omkostninger og skabe overskud. Et abonnement til 120 kr. med variable udgifter på 35 kr. giver 85 kr. om måneden. Ved 68.000 kr. i faste månedlige udgifter går driften i nul med 800 kunder.',
    task:'En kampagne sænker abonnementsprisen til 100 kr. for alle kunder. Hvor mange betalende kunder kræver det nu mindst at dække alle udgifter, hvis omkostningerne er uændrede?',
    check:'Dækningsbidraget falder til 65 kr. pr. kunde. 68.000 / 65 ≈ 1.046,15. Rund op til 1.047 kunder. Med 1.046 kunder mangler der stadig 10 kr.',
    q:'Hvad koster en rabat på 20 kr. pr. måned i tabt dækningsbidrag ved uændret kundetal på 800?',
    answers:['16.000 kr.','52.000 kr.','68.000 kr.'],correct:0,
    why:'Ved uændrede omkostninger falder bidraget med hele rabatten. 800 × 20 kr. giver 16.000 kr.',
    href:'#viden/kvalitet',action:'Se et andet mål for lønsomhed',
    source:['OpenStax · Nulpunkt og dækningsbidrag','https://openstax.org/books/principles-managerial-accounting/pages/3-2-calculate-a-break-even-point-in-units-and-dollars']
  },
  {
    id:'betaling',title:'Fra reservation til betaling',minutes:15,
    body:'En kortbetaling kan ske i flere trin. Ved autorisation reserverer kortudstederen et beløb. Ved det efterfølgende træk, også kaldet capture, anmoder butikken om at få beløbet overført. Et hotel kan for eksempel reservere 1.000 kr. og nøjes med at trække 850 kr. ved afrejse.',
    task:'Et hotel har tre reservationer på 1.000 kr. hver. Hotellet trækker endeligt 850 kr. og 900 kr. på de første to kort og annullerer den sidste reservation. Opgør det samlede træk og det beløb, der skal frigives.',
    check:'Hotellet trækker 1.750 kr. De resterende 150 + 100 + 1.000 = 1.250 kr. skal frigives. Tidspunktet for frigivelsen hos kunden kan variere.',
    q:'Hvilket tal skal du bruge som udgangspunkt, når du afstemmer hotellets korttræk før gebyrer?',
    answers:['De 3.000 kr. i reservationer','De 1.750 kr. i endelige træk','De 1.250 kr. til frigivelse'],correct:1,
    why:'Kun de endelige træk indgår i bruttobeløbet. Udbetalingen til bankkontoen kan komme senere og være reduceret med gebyrer.',
    href:'#viden/periodisering',action:'Sammenhold indtjening og betalinger',
    source:['Stripe · Autorisation og træk','https://stripe.com/resources/more/authorize-and-capture']
  },
  {
    id:'kontrol',title:'Afstem bank og bogføring',minutes:20,
    body:'En bankafstemning forklarer forskellen mellem bankens saldo og virksomhedens bogførte saldo på samme dato. En indbetaling på vej kan stå i bogføringen før banken. Et bankgebyr kan omvendt stå på kontoudtoget før bogholderen har registreret det.',
    task:'Banken viser 48.000 kr. og bogføringen 49.350 kr. En indbetaling på 1.500 kr. er bogført og endnu ikke registreret i banken. Banken har trukket et gebyr på 150 kr., der mangler i bogføringen. Afstem begge sider og angiv, hvad der skal bogføres.',
    check:'Tallene stemmer ikke. Banken giver 48.000 + 1.500 = 49.500 kr. Bogføringen giver 49.350 − 150 = 49.200 kr. Bogfør det dokumenterede gebyr og undersøg den resterende difference på 300 kr. mod bilagene.',
    q:'Hvilken bogført saldo før gebyret ville få denne afstemning til at gå op?',
    answers:['49.350 kr.','49.500 kr.','49.650 kr.'],correct:2,
    why:'Når gebyret på 150 kr. trækkes fra 49.650 kr., er begge korrigerede saldi 49.500 kr.',
    href:'#radar/journal',action:'Dokumentér øvelsen i Journal',
    source:['OpenStax · Bankafstemning','https://openstax.org/books/principles-financial-accounting/pages/8-6-define-the-purpose-of-a-bank-reconciliation-and-prepare-a-bank-reconciliation-and-its-associated-journal-entries']
  },
  {
    id:'etik',title:'Interessekonflikter',minutes:15,
    body:'En analytiker modtager et honorar fra en fond, som hun også skal bedømme for en kunde. Betalingen kan påvirke hendes vurdering og kundens tillid til den. CFA Institutes faglige standard VI(A) lægger vægt på at undgå interessekonflikter og oplyse klart om dem, der består.',
    task:'Skriv to sætninger til kunden om, hvem der betaler analytikeren, og hvordan betalingen kan påvirke vurderingen. Foreslå derefter en konkret ændring i arbejdsfordelingen.',
    check:'Et muligt svar er “Fonden betaler mig for undervisning. Det kan give mig en interesse i at fremstille fonden positivt.” Lad en kollega uden tilknytning til fonden overtage vurderingen.',
    q:'Hvilket tiltag fjerner den direkte økonomiske binding fra den person, der foretager vurderingen?',
    answers:['En uafhængig kollega overtager','Analytikeren bruger en ny skabelon','Fonden godkender analysen'],correct:0,
    why:'En ny, uafhængig analytiker modtager ingen betaling fra fonden. Virksomheden bør stadig vurdere eventuelle øvrige bindinger.',
    href:'#radar/journal',action:'Skriv en begrundet beslutning',
    source:['CFA Institute · Interessekonflikter','https://www.cfainstitute.org/standards/professionals/code-ethics-standards/standards-of-practice-vi-a']
  },
  {
    id:'hvidvask',title:'Vurdér en hvidvaskalarm',minutes:20,
    body:'En automatisk alarm kan pege på en usædvanlig bevægelse på en konto. En dansk bank skal undersøge baggrunden og formålet med usædvanlige transaktioner. Ved mistanke om hvidvask, som banken ikke kan afkræfte, skal banken omgående underrette Hvidvasksekretariatet.',
    task:'En fiktiv virksomhed har modtaget en usædvanlig stor indbetaling. Den oplyser, at den har solgt en maskine. Skriv en kort sagsnote med observationen, den mulige forklaring og det materiale, der kan belyse forklaringen.',
    check:'Adskil det observerede beløb fra virksomhedens forklaring. Sammenhold købsaftale, beløb, dato og modpart, dokumentér din vurdering og angiv, hvilke spørgsmål der fortsat står åbne.',
    q:'Hvad skal en dansk bank gøre ved en mistanke om hvidvask, som den ikke kan afkræfte?',
    answers:['Afvente næste årsrapport','Omgående underrette Hvidvasksekretariatet','Lukke sagen uden vurdering'],correct:1,
    why:'Underretning kræver en relevant mistanke. Banken behøver ikke på forhånd at bevise en strafbar handling.',
    href:'#viden/praecision',action:'Forstå præcision og falske alarmer',
    source:['Finanstilsynet · Underretninger','https://www.finanstilsynet.dk/finansielle-temaer/hvidvask/indberetning-til-nsk']
  },
  {
    id:'forsikring',title:'Hyppighed og skadestørrelse',minutes:20,
    body:'Skadehyppigheden er antallet af skader pr. forsikringsår. Den gennemsnitlige skadestørrelse er det samlede skadebeløb delt med antallet af skader. Gang de to tal for at finde den historiske skadeudgift pr. forsikringsår. To policer, der hver dækker et halvt år, bidrager tilsammen med ét forsikringsår.',
    task:'Et selskab har 2.000 forsikringsår, 100 skader og samlede skadeudgifter på 800.000 kr. Beregn hyppigheden, den gennemsnitlige skade og skadeudgiften pr. forsikringsår.',
    check:'100 / 2.000 giver 0,05 skader pr. forsikringsår. Hver skade koster i snit 8.000 kr. Dermed er skadeudgiften 0,05 × 8.000 = 400 kr. pr. forsikringsår før administration og andre tillæg.',
    q:'Hvad bliver udgiften pr. forsikringsår ved 0,06 skader i gennemsnit og uændret skadestørrelse?',
    answers:['400 kr.','408 kr.','480 kr.'],correct:2,
    why:'0,06 × 8.000 kr. giver 480 kr. Hyppigheden er steget med 20 %, og udgiften er steget tilsvarende.',
    href:'#viden/konfidensinterval',action:'Undersøg usikkerheden ved et estimat',
    source:['Loss Data Analytics · Præmieberegning','https://openacttexts.github.io/Loss-Data-Analytics/ChapPremiumFoundations.html']
  },
  {
    id:'pension',title:'Finansiering af pensionsløfter',minutes:25,
    body:'En ydelsesbaseret pensionsordning har lovet fremtidige udbetalinger. Her måler vi finansieringsgraden som investeringernes værdi delt med nutidsværdien af de lovede ydelser. Med investeringer på 105 mio. kr. og forpligtelser på 100 mio. kr. er finansieringsgraden 105 %.',
    task:'Efter et rentefald stiger investeringernes værdi til 108 mio. kr. og forpligtelsernes nutidsværdi til 112 mio. kr. Beregn den nye finansieringsgrad og ændringen i overskuddet af aktiver.',
    check:'108 / 112 ≈ 96,4 %. Et overskud på 5 mio. kr. er blevet til et underskud på 4 mio. kr. Saldoen er forværret med 9 mio. kr., selv om investeringerne steg i værdi.',
    q:'Hvad sker der med nutidsværdien af et fast beløb, der skal betales om ti år, når diskonteringsrenten falder?',
    answers:['Den stiger','Den er uændret','Den falder'],correct:0,
    why:'Ved en fast årlig rente r er nutidsværdien lig med beløbet divideret med (1 + r)¹⁰. Når renten falder, bliver nævneren mindre.',
    href:'#viden/modificeret-varighed',action:'Udforsk rentefølsomhed',
    source:['OECD · Finansieringsgrad i pensionsordninger','https://www.oecd.org/en/publications/pensions-at-a-glance-2025_e40274c1-en/full-report/funding-ratios-of-defined-benefit-plans_f60ef645.html']
  },
  {
    id:'skade',title:'Skadeprocent og hensættelser',minutes:25,
    body:'Skadeprocenten viser, hvor stor en del af periodens optjente præmier skaderne bruger. I en enkel opgørelse tæller både periodens erstatningsudbetalinger og ændringen i hensættelser til ubetalte skader med. Et selskab kan derfor få en højere skadeprocent, længe før det udbetaler erstatningerne.',
    task:'Et selskab har optjent 10 mio. kr. i præmier og udbetalt 6 mio. kr. Hensættelserne er steget fra 2 til 3,5 mio. kr. Beregn skadeprocenten uden genforsikring, diskontering og administrationsudgifter.',
    check:'Skadeudgiften er 6 + (3,5 − 2) = 7,5 mio. kr. Skadeprocenten bliver 7,5 / 10 = 75 %. Ser du kun på udbetalinger, får du 60 % og overser 15 procentpoint.',
    q:'Hvad bliver skadeprocenten, hvis hensættelserne ved periodens slutning i stedet er 4 mio. kr.?',
    answers:['60 %','80 %','100 %'],correct:1,
    why:'Ændringen i hensættelser er nu 2 mio. kr. Sammen med 6 mio. kr. i udbetalinger giver det 8 mio. kr. i skadeudgifter på 10 mio. kr. i optjente præmier.',
    href:'#viden/expected-shortfall',action:'Udforsk store tab i fordelingens hale',
    source:['NAIC · Skadeprocent og reserver','https://content.naic.org/glossary-insurance-terms']
  }
]
