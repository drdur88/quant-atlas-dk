export const topics=[
  {
    id:'tidsserier',title:'Fra kurs til tidsserie',minutes:15,
    body:'En kurs fortæller, hvor markedet står. Første differens måler bevægelsen siden sidste observation i samme enhed som kursen. En stigning på 2 kr. svarer til 2 % fra kurs 100 og 1 % fra kurs 200. Brug ens tidsintervaller, når du sammenligner bevægelserne.',
    task:'Fire lukkekurser i træk er 100, 102, 102 og 99 kr. Beregn de tre differenser og de tre simple afkast. Rund afkastene til to decimaler.',
    check:'Differenserne er +2, 0 og −3 kr. Afkastene er +2,00 %, 0,00 % og −2,94 %. Sidste afkast bruger 102 kr. som udgangspunkt.',
    q:'En kurs stiger fra 80 til 84 kr. Hvad er første differens?',
    answers:['5 %','4 kr.','1,05 kr.'],correct:1,
    why:'Træk den tidligere kurs fra den nye. Afkastet på 5 % får du ved også at dividere med 80.',
    href:'#viden/differens',action:'Undersøg differenser',
    source:['Hyndman og Athanasopoulos · Stationaritet og differenser','https://otexts.com/fpp3/arima.html']
  },
  {
    id:'regression',title:'Regression og markedsbeta',minutes:25,
    body:'En lineær regression kan beskrive en akties merafkast over den risikofrie rente som alfa plus beta gange markedets merafkast. Ved en beta på 1,2 svarer et ekstra procentpoint på markedet til 1,2 procentpoint i modellens beregnede merafkast. Afstanden fra den beregnede til den faktiske værdi kaldes residualet.',
    task:'Antag en månedlig alfa på 0,2 %, en beta på 1,2 og et markedsmerafkast på 2 %. Beregn aktiens forventede merafkast ifølge modellen og residualet, hvis det faktiske merafkast blev 1,6 %.',
    check:'Modellen giver 0,2 % + 1,2 × 2 % = 2,6 %. Residualet er 1,6 % − 2,6 % = −1,0 procentpoint.',
    q:'Hvad giver den samme model, når markedets merafkast er nul?',
    answers:['0 %','1,2 %','0,2 %'],correct:2,
    why:'Markedsleddet falder bort, så kun konstantleddet alfa er tilbage. Beta er en estimeret sammenhæng og kan ændre sig.',
    href:'#viden/beta',action:'Udforsk beta',
    source:['Hyndman og Athanasopoulos · Regression på tidsserier','https://otexts.com/fpp3/regression.html']
  },
  {
    id:'signal',title:'Signal uden datalækage',minutes:20,
    body:'Et signal er en regel, som omsætter tilgængelige data til en beslutning. Et regnskab kan dække december og først blive offentliggjort i februar. Hvis en model bruger tallet i januar, har den fået adgang til fremtiden.',
    task:'En model kører kl. 09.00 hver handelsdag. Resultatvæksten offentliggøres tirsdag kl. 10.00 som 8 % og rettes torsdag kl. 08.00 til 5 %. Afgør, hvornår reglen “vækst over 6 %” først kan udløses, og hvornår den slukker igen.',
    check:'Onsdag kl. 09.00 er 8 % tilgængeligt, og signalet tænder. Torsdag kl. 09.00 er rettelsen kendt, og signalet slukker. Bevar begge versioner med offentliggørelsestidspunkt.',
    q:'Hvilket tal skal bruges, når du senere genskaber onsdagens beslutning?',
    answers:['8 %','5 %','Gennemsnittet på 6,5 %'],correct:0,
    why:'Kun den første offentliggørelse var kendt onsdag. En efterfølgende rettelse må først påvirke beregningen fra sit eget tidspunkt.',
    href:'#radar/replay/11',action:'Genspil et dataudtræk',
    source:['scikit-learn · Undgå datalækage','https://scikit-learn.org/stable/common_pitfalls.html']
  },
  {
    id:'backtest',title:'Test en regel frem i tid',minutes:30,
    body:'En historisk test skal følge den rækkefølge, du ville have modtaget tallene i. Med et voksende træningsvindue tester du fx først på april med januar til marts som grundlag. Når april er afsluttet, kan du tage den med i træningen før maj. Hold en sidste periode urørt, mens du vælger regler.',
    task:'Du har 12 måneders observationer. Brug januar til juni som første træningsvindue og oktober til december som afsluttende test. Skriv de tre trin, der kan bruges til at sammenligne regler før den afsluttende test.',
    check:'Træn på januar–juni og vurder juli. Træn på januar–juli og vurder august. Træn på januar–august og vurder september. Fastlæg reglen, før du ser resultaterne for oktober–december.',
    q:'Du justerer reglen efter at have set december. Hvad kræver en ny, uafhængig vurdering?',
    answers:['Samme test med flere decimaler','En ny urørt periode','Tilfældig rækkefølge af månederne'],correct:1,
    why:'December har påvirket valget af regel. Den periode er dermed blevet en del af udviklingsarbejdet.',
    href:'#radar/test',action:'Afprøv en hypotese',
    source:['scikit-learn · Tidsopdelt krydsvalidering','https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html']
  },
  {
    id:'handel',title:'Ordrebogen og prisen på handel',minutes:20,
    body:'Ordrebogen viser købsbud og salgsudbud ved forskellige priser. Er højeste bud 99,90 kr. og laveste udbud 100,10 kr., er spændet 0,20 kr. En stor markedsordre kan blive udført til flere priser, fordi der kun er et begrænset antal aktier på hvert prisniveau.',
    task:'I en uændret ordrebog udbydes 40 aktier til 100,10 kr. og 60 til 100,30 kr. Beregn den gennemsnitlige købspris for 100 aktier og merprisen i forhold til midtkursen på 100 kr. Se bort fra kurtage.',
    check:'Købet koster 40 × 100,10 + 60 × 100,30 = 10.022 kr. Gennemsnitsprisen er 100,22 kr., og merprisen er 22 kr. i alt.',
    q:'Hvor mange aktier kunne du i stedet købe straks med en prisgrænse på 100,15 kr. i den oprindelige ordrebog?',
    answers:['100 aktier','60 aktier','40 aktier'],correct:2,
    why:'Kun det første udbud er inden for prisgrænsen. En limitordre kan derfor blive delvist udført.',
    href:'#viden/spread',action:'Undersøg bud og udbud',
    source:['Investor.gov · Markedsordrer og limitordrer','https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders']
  },
  {
    id:'ml',title:'Maskinlæring og sjældne udfald',minutes:25,
    body:'En model, der aldrig varsler et stort kursfald, får 98 % af dagene rigtige, hvis der kun er to store fald på 100 dage. Præcision måler, hvor mange af alarmerne der rammer rigtigt. Recall måler, hvor mange af alle de faktiske fald modellen finder.',
    task:'I en testperiode forekom 10 store fald. En model udsendte 16 alarmer, hvoraf 8 var korrekte. Beregn præcision, recall, falske alarmer og oversete fald.',
    check:'Præcisionen er 8/16 = 50 %, og recall er 8/10 = 80 %. Der var 8 falske alarmer og 2 oversete fald.',
    q:'Hvilket mål skal du følge for at se, om modellen finder en større andel af alle de faktiske fald?',
    answers:['Recall','Præcision','Antal alarmer'],correct:0,
    why:'Recall har alle faktiske fald i nævneren. Du kan samtidig følge præcisionen for at se, om flere fund koster ekstra falske alarmer.',
    href:'#viden/recall',action:'Se beregningen af recall',
    source:['Google · Præcision og recall','https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall']
  },
  {
    id:'xai',title:'Forklar en model med SHAP',minutes:25,
    body:'Shapley-værdier fordeler forskellen mellem en reference og modellens resultat på de enkelte input. Hvis udgangspunktet er 30 point, og to bidrag er +12 og −5, ender scoren på 37. Bidragene afhænger af den valgte reference og kan ikke i sig selv påvise en årsag i markedet.',
    task:'En model starter på 20 point. Den seneste kursændring bidrager med +17, udsvingene med +9 og tendensen med −6. Beregn scoren og rangér de tre bidrag efter absolut størrelse. Find derefter det største bidrag i Radars forklaring af VIX.',
    check:'Scoren er 40 point. Kursændringen har størst betydning i regneeksemplet, fulgt af udsvingene og tendensen. I Radar skal du se efter den længste bjælke på hver side af nul og sammenligne dem.',
    q:'Hvad betyder et bidrag på −6 point i denne forklaring?',
    answers:['Kursen falder 6 % i morgen','Inputtet trækker modelscoren 6 point ned','Risikoen falder altid 6 procentpoint'],correct:1,
    why:'Tallet er et bidrag på modellens pointskala for denne observation. Det siger i sig selv intet om morgendagens kurs.',
    href:'#radar/afvigelser/14',action:'Forklar VIX i Radar',
    source:['SHAP · Sådan fordeles en models resultat','https://shap.readthedocs.io/en/latest/example_notebooks/overviews/An%20introduction%20to%20explainable%20AI%20with%20Shapley%20values.html']
  },
  {
    id:'modelrisiko',title:'Modelrisiko og datadrift',minutes:30,
    body:'Datadrift opstår, når fordelingen af modellens input ændrer sig. En model kan fx møde langt flere dage med høj volatilitet end under træning. Et skift er en anledning til at kontrollere datakilden og undersøge, om modellens fejl også har ændret sig.',
    task:'I referenceperioden havde 20 af 200 dage høj volatilitet. I den nye periode gælder det 30 af 100 dage. Beregn ændringen i procentpoint, og skitsér en kontrol, der kan skelne et markedsudsving fra en fejl i datakilden.',
    check:'Andelen steg fra 10 % til 30 %, altså 20 procentpoint. Kontrollér enhed, tidsinterval og manglende værdier mod en anden kilde. Sammenlign dernæst fejl på nye og gamle observationer inden for samme volatilitetsgruppe.',
    q:'Hvilken observation dokumenterer i sig selv et fald i modellens præcision på et nyt evalueringssæt?',
    answers:['Flere urolige dage','Dobbelt så mange alarmer','En mindre andel korrekte alarmer'],correct:2,
    why:'Præcision beregnes ud fra de faktiske udfald af alarmerne. Et skift i inputfordelingen kan forekomme, selv om præcisionen er uændret.',
    href:'#radar/arena',action:'Sammenlign perioder i Modelarena',
    source:['Evidently · Mål ændringer i datafordelingen','https://docs.evidentlyai.com/metrics/explainer_drift']
  },
  {
    id:'portefolje',title:'Porteføljevægte og afkast',minutes:20,
    body:'Et aktivs bidrag til porteføljens afkast er dets startvægt gange periodens simple afkast, når der ikke handles undervejs. Et afkast på 10 % i en position med en vægt på 20 % bidrager med 2 procentpoint. Når aktiverne udvikler sig forskelligt, ændrer vægtene sig også.',
    task:'Start med 6.000 kr. i A og 4.000 kr. i B. A stiger 10 %, og B falder 5 %. Beregn det samlede afkast og A’s nye vægt uden handler eller omkostninger.',
    check:'Bidragene er +6 og −2 procentpoint. Porteføljen er 10.400 kr. værd, svarende til +4 %. A fylder nu 6.600/10.400 ≈ 63,46 %.',
    q:'Hvor meget skal flyttes fra A til B for at genskabe startvægtene ved periodens slutning?',
    answers:['360 kr.','600 kr.','240 kr.'],correct:0,
    why:'60 % af 10.400 kr. er 6.240 kr. Forskellen mellem 6.600 og 6.240 kr. er 360 kr.',
    href:'#lab/portefolje',action:'Sammenlign porteføljer i Quant Lab',
    source:['Eric Zivot · Porteføljer og afkast','https://bookdown.org/compfinezbook/introcompfinr/portfolios-and-portfolio-returns.html']
  },
  {
    id:'faktorer',title:'Aktiefaktorer hos Fama–French',minutes:25,
    body:'En aktiefaktor kan beskrives som forskellen mellem to porteføljers afkast. Hos Fama og French måler SMB forskellen mellem små og store selskaber. HML sammenligner selskaber med høj og lav bogført egenkapital i forhold til markedsværdi, med både små og store selskaber på hver side.',
    task:'Denne måned gav de to porteføljer med høj bogført værdi i forhold til markedsværdi 4 % og 2 %. De to med lav værdi gav 1 % og −1 %. Beregn HML ved at vægte de to porteføljer på hver side lige.',
    check:'Den høje gruppe gav i gennemsnit 3 %, den lave 0 %. HML blev 3 % − 0 % = 3 %. Forskellen beskriver den valgte måned og kan skifte fortegn.',
    q:'Hvad sker der med HML, hvis alle fire porteføljer giver præcis ét procentpoint mere?',
    answers:['HML stiger til 4 %','HML forbliver 3 %','HML falder til 2 %'],correct:1,
    why:'Begge gruppers gennemsnit stiger ét procentpoint. Forskellen mellem dem er derfor uændret.',
    href:'#viden/value',action:'Læs om værdifaktoren',
    source:['Kenneth R. French · De tre aktiefaktorer','https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/Data_Library/f-f_factors.html']
  }
]
