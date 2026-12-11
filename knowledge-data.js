window.quantLibrary = [
  {
    "id": "trend",
    "title": "Tidsseriemomentum",
    "aliases": [
      "trend following",
      "trendfølgning",
      "trendfilter",
      "time series momentum",
      "TSMOM",
      "CTA",
      "momentum",
      "trend following strategy"
    ],
    "level": "Veletableret",
    "category": "Trend",
    "year": 2012,
    "summary": "Et aktivs eget historiske afkast afgør, om strategien følger en opadgående eller nedadgående trend.",
    "mechanism": "Beregn aktivets afkast ud over den risikofrie rente over en fast periode. En klassisk regel tager en lang position ved positivt merafkast og en kort ved negativt. Positionens størrelse kan tilpasses aktivets volatilitet.",
    "example": "Et råvareindeks giver 8 % på et år, mens den risikofrie rente giver 3 %. Forskellen på 5 procentpoint giver et positivt trendsignal, selv hvis andre råvarer er steget mere.",
    "risk": "Når markedet hurtigt skifter retning, kan strategien gentagne gange skifte position lige før næste vending.",
    "evidence": "Moskowitz, Ooi og Pedersen undersøgte 58 futures og terminskontrakter over mere end 25 år. De fandt, at trenden ofte fortsatte i op til et år og delvist vendte på længere sigt.",
    "source": "Moskowitz, Ooi & Pedersen · Time Series Momentum",
    "url": "https://www.aqr.com/insights/research/journal-article/time-series-momentum",
    "related": [
      "momentum",
      "volatilitet",
      "drawdown"
    ]
  },
  {
    "id": "parhandel",
    "title": "Parhandel",
    "aliases": [
      "pairs trading",
      "statistisk arbitrage",
      "stat arb",
      "spread",
      "mean reversion",
      "konvergens",
      "pair trading"
    ],
    "level": "Under debat",
    "category": "Relativ værdi",
    "year": 1999,
    "summary": "Parhandel søger midlertidige prisforskelle mellem to aktiver, der historisk har bevæget sig tæt sammen.",
    "mechanism": "Udvælg par på en historisk periode, og fastlæg en regel for, hvornår afstanden er usædvanlig stor. Strategien køber den relativt billige side og sælger den dyre kort. Test på en senere periode, om afstanden faktisk mindskes.",
    "example": "To normaliserede kurser starter på 100 og står nu i 108 og 101. Afstanden er 7 point. Hvis de efterfølgende står i 106 og 104, er afstanden indsnævret til 2 point.",
    "risk": "En fusion eller et skift i indtjening kan gøre prisforskellen permanent. Høj historisk korrelation er utilstrækkelig som bevis for konvergens.",
    "evidence": "Gatev, Goetzmann og Rouwenhorst testede aktiepar i seksmånedersperioder fra 1962 til 1997. De fandt historisk merafkast, men en del kan skyldes forhold omkring selve prisdannelsen og forskellen mellem købs- og salgskurser.",
    "source": "Gatev, Goetzmann & Rouwenhorst · Pairs Trading",
    "url": "https://www.nber.org/papers/w7032",
    "related": [
      "cointegration",
      "z-score",
      "korrelation"
    ]
  },
  {
    "id": "nyhedssignaler",
    "title": "Nyhedssignaler fra sprogmodeller",
    "aliases": [
      "LLM",
      "NLP",
      "ChatGPT",
      "news sentiment",
      "nyhedsanalyse",
      "GPT-4",
      "kunstig intelligens",
      "AI",
      "machine learning",
      "news trading"
    ],
    "level": "Eksperimentel",
    "category": "Alternative data",
    "year": 2023,
    "summary": "Kan en sprogmodel skelne mellem gode og dårlige nyheder for et bestemt selskab, før markedet har reageret fuldt ud?",
    "mechanism": "Modellen vurderer hver overskrift fra det berørte selskabs perspektiv. Strategien samler de positive og negative vurderinger og tester, om kursen fortsætter i samme retning efter den første reaktion.",
    "example": "Et selskab nedjusterer kl. 10.00. Aktien falder fra 100 til 94, før modellen er klar kl. 10.02. Falder den videre til 93, er den efterfølgende bevægelse cirka −1,1 % målt fra 94.",
    "risk": "Et forsinket nyhedsfeed kan opsluge hele fordelen. Modellen kan også kende udfaldet fra sin træning, hvis overskriften er for gammel.",
    "evidence": "Lopez-Lira og Tang finder en sammenhæng med efterfølgende kursbevægelser, især ved negative nyheder og mindre aktier. Deres høje træfsikkerhed for den første reaktion kan ikke direkte omsættes til et handelsafkast.",
    "source": "Lopez-Lira & Tang · Can ChatGPT Forecast Stock Price Movements?",
    "url": "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4412788",
    "related": [
      "sentiment",
      "look-ahead",
      "slippage"
    ]
  },
  {
    "id": "momentum",
    "title": "Tværsnitsmomentum",
    "aliases": [
      "relativ styrke",
      "cross-sectional momentum",
      "relative strength",
      "vindere og tabere",
      "aktiemomentum"
    ],
    "level": "Veletableret",
    "category": "Trend",
    "year": 1993,
    "summary": "Strategien rangerer aktiver efter tidligere afkast og lægger mest vægt på de relative vindere.",
    "mechanism": "Sammenlign afkastet over samme periode for alle aktiver i et på forhånd defineret univers. En variant køber den bedst placerede gruppe og sælger den dårligste gruppe kort. Rangeringen opdateres med faste mellemrum.",
    "example": "Tre aktier falder med henholdsvis 2 %, 8 % og 15 %. Den første bliver relativ vinder, selv om dens eget afkast er negativt.",
    "risk": "Efter kraftige markedsfald kan de tidligere tabere stige hurtigst. Det kan give store tab på de korte positioner.",
    "evidence": "Jegadeesh og Titman fandt positive historiske afkast for amerikanske vinder-minus-taber-porteføljer med holdeperioder på 3–12 måneder. Noget af forskellen forsvandt i de følgende år.",
    "source": "Jegadeesh & Titman · Returns to Buying Winners and Selling Losers",
    "url": "https://onlinelibrary.wiley.com/doi/10.1111/j.1540-6261.1993.tb04702.x",
    "related": [
      "trend",
      "drawdown",
      "omkostninger"
    ]
  },
  {
    "id": "value",
    "title": "Valueinvestering",
    "aliases": [
      "value",
      "værdiinvestering",
      "værdifaktor",
      "book-to-market",
      "HML",
      "pris i forhold til bogført værdi",
      "value investing",
      "værdiinvestering"
    ],
    "level": "Veletableret",
    "category": "Faktorer",
    "year": 2013,
    "summary": "Strategien søger aktiver, hvor prisen er lav i forhold til en målbar økonomisk værdi.",
    "mechanism": "En aktiemodel kan rangere selskaber efter bogført egenkapital divideret med markedsværdi. Selskaber med en høj ratio får større vægt. Brug regnskaber, der var offentliggjort på måletidspunktet.",
    "example": "To selskaber har hver 100 mio. kr. i bogført egenkapital. Ved markedsværdier på 125 og 250 mio. kr. er forholdstallene 0,80 og 0,40. Første selskab scorer højest på dette mål.",
    "risk": "En lav pris kan afspejle varigt forringet indtjening. Regnskabsbaserede værdimål kan desuden være svære at sammenligne på tværs af brancher.",
    "evidence": "Asness, Moskowitz og Pedersen fandt historiske værdipræmier på tværs af otte markeder og aktivklasser. De tilpassede værdimålet til hvert marked, så én aktieformel kan ikke overføres direkte til alle aktiver.",
    "source": "Asness, Moskowitz & Pedersen · Value and Momentum Everywhere",
    "url": "https://www.aqr.com/insights/research/journal-article/value-and-momentum-everywhere",
    "related": [
      "momentum",
      "korrelation",
      "backtest"
    ]
  },
  {
    "id": "tidsseriemodeller",
    "title": "Grundmodeller for tidsserier",
    "aliases": [
      "foundation models",
      "TSFM",
      "zero-shot",
      "transformer",
      "tidsserieprognoser",
      "AI",
      "machine learning"
    ],
    "level": "Eksperimentel",
    "category": "Maskinlæring",
    "year": 2025,
    "summary": "En model trænet på mange tidsserier bruges til at rangere markeder efter forventet merafkast.",
    "mechanism": "Modellen modtager historiske afkast og laver en prognose for hver serie. I en test kan man sammenligne en generel model, en model trænet på finansdata og en simpel regel på præcis de samme datoer.",
    "example": "En model forventer 0,08 % i dagligt merafkast på marked A og 0,03 % på B. Forskellen på 5 basispoint forsvinder, hvis et skift fra B til A koster 6 basispoint.",
    "risk": "Træningsdata kan overlappe med testperioden. Selv en præcis prognose kan have for lille økonomisk værdi til at dække omkostningerne.",
    "evidence": "Rahimikia, Ni og Wang undersøger daglige merafkast på tværs af markeder. I deres arbejdspapir klarer generelle modeller sig svagt både direkte og efter finjustering. Træning fra bunden på finansdata virker bedre i deres forsøg.",
    "source": "Rahimikia, Ni & Wang · Re(Visiting) Time Series Foundation Models in Finance",
    "url": "https://arxiv.org/abs/2511.18578",
    "related": [
      "out-of-sample",
      "omkostninger",
      "walk-forward"
    ]
  },
  {
    "id": "carry",
    "title": "Carry",
    "aliases": [
      "carry trade",
      "rentedifference",
      "valutacarry",
      "FX carry",
      "renteforskel",
      "løbende afkast"
    ],
    "level": "Veletableret",
    "category": "Relativ værdi",
    "year": 2013,
    "summary": "Carry måler det afkast, en position kan give, hvis de relevante markedspriser forbliver uændrede.",
    "mechanism": "I valuta kan en position finansieres i en valuta med lav rente og placeres i en valuta med højere rente. Renteforskellen er udgangspunktet for signalet. Valutakursen afgør sammen med renter og omkostninger det realiserede afkast.",
    "example": "En placering giver 5 %, og finansieringen koster 2 %. Ved uændret valutakurs er forskellen 3 procentpoint på et år før gebyrer. Falder placeringsvalutaen 5 %, er resultatet negativt.",
    "risk": "Når finansiering bliver dyr eller svær at få, kan mange investorer afvikle lignende positioner samtidig.",
    "evidence": "Koijen og medforfattere undersøgte blandt andet valuta, obligationer og råvarer. De fandt perioder under globale recessioner, hvor flere carrystrategier tabte samtidig trods lav gennemsnitlig korrelation.",
    "source": "Koijen, Moskowitz, Pedersen & Vrugt · Carry",
    "url": "https://www.nber.org/papers/w19325",
    "related": [
      "korrelation",
      "likviditet",
      "gearing"
    ]
  },
  {
    "id": "aktierangering",
    "title": "Aktierangering med maskinlæring",
    "aliases": [
      "stock selection",
      "random forest",
      "gradient boosting",
      "ML",
      "neural networks",
      "faktormodel",
      "aktieudvælgelse",
      "machine learning"
    ],
    "level": "Under debat",
    "category": "Maskinlæring",
    "year": 2020,
    "summary": "En model kombinerer selskabs- og markedsdata for at rangere aktier efter forventet afkast.",
    "mechanism": "Beslutningstræer eller neurale netværk lærer, hvordan flere variable spiller sammen. Ved hvert nyt tidspunkt rangerer modellen aktierne med de oplysninger, der var offentligt tilgængelige den dag.",
    "example": "Blandt 500 aktier placeres 50 i den øverste tiendedel og 50 i den nederste. Hvis grupperne giver henholdsvis 1,4 % og 0,9 % i næste måned, er afkastforskellen 0,5 procentpoint før omkostninger.",
    "risk": "Modellen kan lære tilfældigheder i små og illikvide aktier. En test med senere reviderede regnskabstal kan overvurdere resultatet.",
    "evidence": "Gu, Kelly og Xiu finder, at træer og neurale netværk kan udnytte samspil mellem blandt andet momentum, likviditet og volatilitet. Den praktiske værdi afhænger af aktieunivers og handelsomkostninger.",
    "source": "Gu, Kelly & Xiu · Empirical Asset Pricing via Machine Learning",
    "url": "https://academic.oup.com/rfs/article/33/5/2223/5758276",
    "related": [
      "feature",
      "overfitting",
      "momentum"
    ]
  },
  {
    "id": "lav-beta",
    "title": "Defensiv lav beta",
    "aliases": [
      "betting against beta",
      "BAB",
      "low beta",
      "defensive aktier",
      "lav markedsfølsomhed"
    ],
    "level": "Veletableret",
    "category": "Faktorer",
    "year": 2014,
    "summary": "Strategien undersøger, om aktier med lav markedsfølsomhed giver mere afkast pr. enhed markedsrisiko.",
    "mechanism": "Estimér hver akties beta i forhold til samme indeks. Den klassiske BAB-portefølje køber gruppen med lav beta og sælger gruppen med høj beta kort. Begge sider skaleres til samme estimerede markedsfølsomhed.",
    "example": "En lang position på 150 kr. med beta 0,6 har samme estimerede markedsfølsomhed som en kort position på 75 kr. med beta 1,2. De to bidrag på 90 kr. udligner hinanden i modellen.",
    "risk": "Beta ændrer sig, og finansiering af den lange side koster penge. En lav samlet beta kan stadig dække over betydelig risiko i enkelte brancher.",
    "evidence": "Frazzini og Pedersen undersøgte internationale aktier og andre aktivklasser. Resultaterne knytter præmien til investorers begrænsede adgang til gearing, som også kan gøre strategien vanskelig at gennemføre.",
    "source": "Frazzini & Pedersen · Betting Against Beta",
    "url": "https://www.aqr.com/Insights/Research/Journal-Article/Betting-Against-Beta",
    "related": [
      "beta",
      "gearing",
      "alpha"
    ]
  },
  {
    "id": "kvalitet",
    "title": "Kvalitet og lønsomhed",
    "aliases": [
      "quality",
      "profitability",
      "gross profits to assets",
      "bruttofortjeneste",
      "rentabilitet",
      "kvalitetsaktier"
    ],
    "level": "Veletableret",
    "category": "Faktorer",
    "year": 2010,
    "summary": "Strategien prioriterer selskaber, der skaber høj bruttofortjeneste i forhold til deres samlede aktiver.",
    "mechanism": "Træk vareforbruget fra omsætningen, og dividér resultatet med selskabets samlede aktiver. Rangér sammenlignelige selskaber efter dette mål. Andre kvalitetsmodeller inddrager også gæld eller stabilitet i indtjeningen.",
    "example": "Et selskab har en omsætning på 100 mio. kr., et vareforbrug på 60 mio. kr. og aktiver på 200 mio. kr. Lønsomhedsmålet er 40/200 = 20 %.",
    "risk": "Forskelle i regnskabspraksis og kapitalbehov kan få én branche til systematisk at score højere end andre.",
    "evidence": "Novy-Marx fandt i amerikanske aktiedata, at bruttofortjeneste i forhold til aktiver kunne forklare forskelle i gennemsnitsafkast omtrent lige så godt som bogført værdi i forhold til markedsværdi. Studiet tester ét bestemt kvalitetsmål.",
    "source": "Novy-Marx · The Other Side of Value: Good Growth and the Gross Profitability Premium",
    "url": "https://www.nber.org/papers/w15940",
    "related": [
      "backtest",
      "alpha",
      "overfitting"
    ]
  },
  {
    "id": "reversal",
    "title": "Kortsigtet kursvending",
    "aliases": [
      "short-term reversal",
      "mean reversion",
      "contrarian",
      "tilbagevenden til gennemsnittet",
      "modtrend",
      "likviditetspræmie",
      "mean reversion",
      "tilbagevenden til gennemsnittet"
    ],
    "level": "Under debat",
    "category": "Relativ værdi",
    "year": 2011,
    "summary": "Strategien søger korte prisbevægelser, der kan vende, når midlertidigt købs- eller salgspres aftager.",
    "mechanism": "Mål en akties seneste afkast i forhold til markedet eller branchen. En simpel model køber de største relative tabere og sælger de største relative vindere kort i en kort periode. Sammenhold bruttogevinsten med de samlede handelsomkostninger.",
    "example": "En aktie falder fra 100 til 96, mens branchen står stille. En bevægelse tilbage til 97 giver cirka 1,04 % fra 96 før omkostninger. Kun en del af faldet er genvundet.",
    "risk": "Ny information kan have ændret selskabets værdi varigt. Hyppig handel og stor forskel mellem købs- og salgspriser kan opsluge gevinsten.",
    "evidence": "Nagel fandt, at afkastet af kortsigtede vendinger i aktier varierede betydeligt med volatilitetsindekset VIX. En mulig forklaring er betaling for at stille likviditet til rådighed i urolige perioder.",
    "source": "Nagel · Evaporating Liquidity",
    "url": "https://www.nber.org/papers/w17653",
    "related": [
      "likviditet",
      "omkostninger",
      "volatilitet"
    ]
  },
  {
    "id": "risikoparitet",
    "title": "Risikoparitet",
    "aliases": [
      "risk parity",
      "equal risk contribution",
      "ERC",
      "lige risikobidrag",
      "risikofordeling"
    ],
    "level": "Veletableret",
    "category": "Portefølje",
    "year": 2010,
    "summary": "Porteføljens vægte vælges, så hvert aktiv bidrager lige meget til den anslåede samlede risiko.",
    "mechanism": "Estimér volatiliteten for hvert aktiv og korrelationerne mellem dem. Justér vægtene, indtil hvert aktiv bidrager lige meget til porteføljens volatilitet. Gentag beregningen, når risikomønstret ændrer sig.",
    "example": "To ukorrelerede aktiver har en årlig volatilitet på 20 % og 10 %. Med en tredjedel i det første og to tredjedele i det andet bliver deres risikobidrag lige store.",
    "risk": "Flere aktivklasser kan blive følsomme over for samme økonomiske chok. En portefølje med ens beregnede risikobidrag kan derfor stadig have en fælles sårbarhed.",
    "evidence": "Maillard, Roncalli og Teïletche analyserede egenskaberne ved lige risikobidrag og sammenlignede metoden med lige vægt og minimumsvarians. Lige risikobidrag gælder for de anvendte estimater og kan ændre sig i praksis.",
    "source": "Maillard, Roncalli & Teïletche · The Properties of Equally Weighted Risk Contribution Portfolios",
    "url": "https://doi.org/10.3905/jpm.2010.36.4.060",
    "related": [
      "risikobudget",
      "korrelation",
      "volatilitet"
    ]
  },
  {
    "id": "volatilitetsstyring",
    "title": "Volatilitetsstyring",
    "aliases": [
      "volatility targeting",
      "vol targeting",
      "volatility scaling",
      "volatilitetsmål",
      "risikostyring",
      "vol target"
    ],
    "level": "Veletableret",
    "category": "Portefølje",
    "year": 2018,
    "summary": "Strategien tilpasser eksponeringen for at holde de forventede kursudsving nær et valgt niveau.",
    "mechanism": "Dividér den ønskede volatilitet med den estimerede volatilitet for samme tidshorisont. Gang den oprindelige position med forholdstallet, og anvend et loft for eksponeringen. Opdatér beregningen med de senest tilgængelige data.",
    "example": "Ved et årligt mål på 10 % og en anslået volatilitet på 20 % bliver eksponeringen 10/20 = 50 %. Den resterende halvdel kan stå kontant.",
    "risk": "Et pludseligt kursfald kan ramme, før estimatet når at reagere. Nedskalering efter faldet kan også begrænse deltagelsen i et hurtigt opsving.",
    "evidence": "Harvey og medforfattere fandt højere historiske Sharpe-rater for aktier og kredit efter skalering. For obligationer, valuta og råvarer var forskellen beskeden.",
    "source": "Harvey m.fl. · The Impact of Volatility Targeting",
    "url": "https://people.duke.edu/~charvey/Research/Published_Papers/P135_The_impact_of.pdf",
    "related": [
      "volatilitet",
      "gearing",
      "sharpe"
    ]
  },
  {
    "id": "forstaerkningslaering",
    "title": "Porteføljestyring med forstærkningslæring",
    "aliases": [
      "reinforcement learning",
      "RL",
      "PPO",
      "agent",
      "deep reinforcement learning",
      "FinRL",
      "AI"
    ],
    "level": "Eksperimentel",
    "category": "Portefølje",
    "year": 2026,
    "summary": "En agent lærer i en simulator, hvornår det kan betale sig at ændre porteføljens vægte.",
    "mechanism": "Agenten ser markedsdata og den nuværende portefølje. Den vælger nye vægte og får en belønning baseret på resultatet efter omkostninger. Modellen for prispåvirkning bestemmer, hvor dyrt det er at flytte store positioner.",
    "example": "En agent vil øge en akties vægt fra 10 % til 15 % i en portefølje på én million kroner. Det kræver et køb på 50.000 kr. Ved 0,1 % i handelsomkostninger koster købet 50 kr. før yderligere prispåvirkning.",
    "risk": "Agenten kan udnytte urealistiske regler i simulatoren. Derfor er det vigtigt at variere handelsstørrelse, likviditet og omkostninger i testen.",
    "evidence": "Abbade og Costa afprøver fem algoritmer på Nasdaq-100 i et arbejdspapir. Algoritmernes indbyrdes placering ændrer sig, når faste handelsomkostninger erstattes af en model for prispåvirkning. Resultaterne bygger på simulering.",
    "source": "Abbade & Costa · Realistic Market Impact Modeling for Reinforcement Learning Trading Environments",
    "url": "https://arxiv.org/abs/2603.29086",
    "related": [
      "slippage",
      "likviditet",
      "omkostninger"
    ]
  },
  {
    "id": "dyb-trend",
    "title": "Trend med neurale netværk",
    "aliases": [
      "deep momentum",
      "LSTM",
      "deep learning",
      "trend following",
      "tidsseriemomentum",
      "futures",
      "CTA"
    ],
    "level": "Under debat",
    "category": "Trend",
    "year": 2019,
    "summary": "Et neuralt netværk lærer både trendens retning og størrelsen på eksponeringen.",
    "mechanism": "Netværket kombinerer prisbevægelser over flere tidshorisonter. Signalet justeres efter markedets volatilitet, og træningen kan belønne et højt risikojusteret afkast eller straffe hyppige positionsskift.",
    "example": "Et signal på 0,6 ganges med forholdet mellem en målvolatilitet på 10 % og en målt volatilitet på 20 %. Den beregnede eksponering er 0,6 × 10/20 = 0,3 af kapitalen.",
    "risk": "Mange små positionsændringer kan gøre strategien dyr. Resultatet afhænger også af, hvordan data fra udløbne futureskontrakter kædes sammen.",
    "evidence": "Lim, Zohren og Roberts tester metoden på 88 sammenkædede futuresserier. I deres historiske test holder fordelen over simple trendregler ved omkostninger op til omtrent 2–3 basispoint. Grænsen afhænger af forsøgets antagelser.",
    "source": "Lim, Zohren & Roberts · Enhancing Time-Series Momentum Strategies Using Deep Neural Networks",
    "url": "https://doi.org/10.3905/jfds.2019.1.015",
    "related": [
      "trend",
      "sharpe",
      "volatilitet"
    ]
  },
  {
    "id": "statistisk-arbitrage",
    "title": "Statistisk arbitrage med dyb læring",
    "aliases": [
      "stat arb",
      "deep learning statistical arbitrage",
      "residualer",
      "mean reversion",
      "transformer",
      "relative value",
      "machine learning"
    ],
    "level": "Eksperimentel",
    "category": "Maskinlæring",
    "year": 2021,
    "summary": "Modellen leder efter mønstre i den del af en akties bevægelser, som fælles markedsfaktorer ikke forklarer.",
    "mechanism": "Først estimeres hver akties følsomhed over for fælles faktorer. Dernæst undersøger et neuralt netværk, om afvigelser fra den forventede bevægelse plejer at fortsætte eller vende. Modellen bruger mønstrene til at vælge porteføljevægte.",
    "example": "En aktie falder 3 %, mens faktormodellen tilsiger et fald på 1 %. Afvigelsen er −2 procentpoint. Modellen sammenholder forløbet med tidligere afvigelser, før den beregner et signal.",
    "risk": "Afvigelsen kan skyldes permanent ny information. Mange samtidige positioner kan desuden være udsat for den samme skjulte risiko.",
    "evidence": "Guijarro-Ordonez, Pelger og Zanotti rapporterer bedre risikojusterede resultater end deres sammenligningsmodeller på daglige amerikanske aktiedata uden for træningsperioden. Det er en historisk test med risiko for tab.",
    "source": "Guijarro-Ordonez, Pelger & Zanotti · Deep Learning Statistical Arbitrage",
    "url": "https://arxiv.org/abs/2106.04028",
    "related": [
      "beta",
      "out-of-sample",
      "korrelation"
    ]
  },
  {
    "id": "satellitdata",
    "title": "Regnskabssignaler fra satellitdata",
    "aliases": [
      "satellite imagery",
      "nowcasting",
      "parkeringspladser",
      "butikstrafik",
      "detailhandel",
      "alternative data",
      "earnings"
    ],
    "level": "Under debat",
    "category": "Alternative data",
    "year": 2025,
    "summary": "Antallet af biler ved butikker bruges til at vurdere salget før næste regnskab.",
    "mechanism": "Satellitbilleder tæller biler ved de samme butikker over tid. Efter korrektion for sæson, helligdage og billeddækning sammenlignes udviklingen med de forventninger, markedet allerede har til selskabet.",
    "example": "Antallet af biler ved sammenlignelige butikker falder fra 10.000 til 9.200 på et år. Faldet på 8 % giver anledning til at undersøge, om salgsprognosen er for høj. Kunder kan også have flyttet købene til nettet.",
    "risk": "Skydække, ændrede åbningstider og forskelle i køb pr. kunde kan svække signalet. Historiske billeder kan have været tilgængelige med stor forsinkelse.",
    "evidence": "Katona og medforfattere undersøger store detailkæder og finder især informationsværdi før skuffende regnskaber. Adgang til satellitdata og prisen på dem kan afgøre, om resultaterne kan gentages.",
    "source": "Katona, Painter, Patatoukas & Zeng · On the Capital Market Consequences of Big Data",
    "url": "https://doi.org/10.1017/S0022109023001448",
    "related": [
      "feature",
      "look-ahead",
      "signal"
    ]
  },
  {
    "id": "kundemomentum",
    "title": "Momentum i forsyningskæder",
    "aliases": [
      "customer momentum",
      "kundemomentum",
      "leverandører",
      "supply chain",
      "lead-lag",
      "økonomiske forbindelser"
    ],
    "level": "Under debat",
    "category": "Alternative data",
    "year": 2023,
    "summary": "Store kunders kursbevægelser bruges som et muligt forvarsel om afkastet hos deres leverandører.",
    "mechanism": "Strategien kortlægger offentligt kendte kunde- og leverandørforhold. Leverandørerne rangordnes efter deres kunders seneste afkast, og man måler, om forskellen mellem grupperne viser sig med forsinkelse.",
    "example": "To kunder vægter 60 % og 40 % i et kundesignal. Stiger den ene aktie 5 %, mens den anden falder 2 %, er signalet 0,6 × 5 % − 0,4 × 2 % = 2,2 %. Tallet beskriver kundernes afkast.",
    "risk": "Kundeforhold kan være forældede. Et kursfald hos kunden kan skyldes en begivenhed uden betydning for leverandøren.",
    "evidence": "Pinchuk genundersøger i 2023 en strategi beskrevet af Cohen og Frazzini i 2008. Effekten er svagere og mister statistisk signifikans i perioden efter offentliggørelsen af det oprindelige fund.",
    "source": "Pinchuk · Customer Momentum",
    "url": "https://arxiv.org/abs/2301.11394",
    "related": [
      "momentum",
      "out-of-sample",
      "signal"
    ]
  },
  {
    "id": "sharpe",
    "title": "Sharpe-ratio",
    "aliases": [
      "Sharpe ratio",
      "risikojusteret afkast",
      "risikojustering"
    ],
    "category": "Risiko",
    "summary": "Sharpe-ratioen viser det gennemsnitlige merafkast pr. enhed risiko.",
    "mechanism": "Træk den risikofrie rente fra afkastet i hver periode. Dividér gennemsnittet af disse merafkast med deres standardafvigelse.",
    "example": "Et gennemsnitligt månedligt merafkast på 0,6 % med en standardafvigelse på 3 % giver en månedlig Sharpe-ratio på 0,20.",
    "risk": "Sammenlign samme perioder og frekvens. Store, sjældne tab kan være skjult i et kort datasæt.",
    "source": "William F. Sharpe · The Sharpe Ratio",
    "url": "https://web.stanford.edu/~wfsharpe/art/sr/SR.htm",
    "related": [
      "volatilitet",
      "drawdown"
    ]
  },
  {
    "id": "volatilitet",
    "title": "Volatilitet",
    "aliases": [
      "volatility",
      "standard deviation",
      "standardafvigelse",
      "udsving",
      "historisk volatilitet"
    ],
    "category": "Risiko",
    "summary": "Volatilitet måler størrelsen af udsvingene i afkast.",
    "mechanism": "Historisk volatilitet beregnes typisk som standardafvigelsen af afkastene i et valgt tidsrum. Både positive og negative udsving tæller.",
    "example": "To aktiver har samme gennemsnitsafkast. Det med 3 % daglig volatilitet har tre gange så stor spredning som det med 1 %.",
    "risk": "En rolig måned kan undervurdere risikoen i en krise. Angiv altid måleperioden.",
    "source": "Morningstar · Standard Deviation",
    "url": "https://www.morningstar.com/investing-terms/standard-deviation",
    "related": [
      "sharpe",
      "regimeskift"
    ]
  },
  {
    "id": "korrelation",
    "title": "Korrelation",
    "aliases": [
      "correlation",
      "Pearson",
      "samvariation",
      "diversificering"
    ],
    "category": "Statistik",
    "summary": "Pearsons korrelation måler, hvor tæt to variable bevæger sig sammen i en lineær sammenhæng.",
    "mechanism": "Dividér kovariansen med produktet af de to standardafvigelser. Resultatet ligger mellem −1 og +1, når begge har variation.",
    "example": "En korrelation på −0,7 mellem to afkastserier peger på en tydelig tendens til modsatrettede bevægelser.",
    "risk": "En værdi tæt på nul kan skjule en stærk, ikke-lineær sammenhæng. Korrelation kan ændre sig under pres.",
    "source": "Penn State · STAT 505",
    "url": "https://online.stat.psu.edu/stat505/Lesson01",
    "related": [
      "kovarians",
      "cointegration"
    ]
  },
  {
    "id": "drawdown",
    "title": "Drawdown",
    "aliases": [
      "maximum drawdown",
      "MDD",
      "max drawdown",
      "fald fra toppen",
      "maksimalt kurstab"
    ],
    "category": "Risiko",
    "summary": "Drawdown er faldet fra den hidtil højeste værdi til den aktuelle værdi.",
    "mechanism": "Beregn aktuel værdi divideret med hidtidig top minus 1. Det dybeste fald i perioden kaldes maksimalt drawdown.",
    "example": "Fra 125 til 100 er faldet 20 %. Fra 100 kræver det en stigning på 25 % at nå tilbage til toppen.",
    "risk": "Daglige lukkekurser kan skjule større fald i løbet af handelsdagen.",
    "source": "Morningstar · Maximum Drawdown",
    "url": "https://www.morningstar.com/investing-terms/maximum-drawdown",
    "related": [
      "volatilitet",
      "expected-shortfall"
    ]
  },
  {
    "id": "z-score",
    "title": "Z-score",
    "aliases": [
      "z score",
      "zscore",
      "standardisering",
      "standard score",
      "normalisering",
      "zscore"
    ],
    "category": "Statistik",
    "summary": "En z-score viser, hvor mange standardafvigelser en værdi ligger fra gennemsnittet.",
    "mechanism": "Beregn z = (værdi − gennemsnit) / standardafvigelse. Et positivt tal placerer værdien over gennemsnittet.",
    "example": "En prisforskel på 14 med historisk gennemsnit 10 og standardafvigelse 2 giver z = 2.",
    "risk": "En høj z-score siger i sig selv intet om, hvornår afvigelsen forsvinder. Ved nul spredning er scoren udefineret.",
    "source": "Penn State · STAT 500",
    "url": "https://online.stat.psu.edu/stat500/Lesson03",
    "related": [
      "cointegration",
      "signal"
    ]
  },
  {
    "id": "beta",
    "title": "Beta",
    "aliases": [
      "market beta",
      "markedsfølsomhed",
      "markedsrisiko",
      "CAPM",
      "β"
    ],
    "category": "Risiko",
    "summary": "Beta måler, hvor følsomt et afkast typisk er over for et valgt marked.",
    "mechanism": "I en simpel markedsmodel er beta kovariansen mellem aktivets og markedets afkast divideret med markedets varians.",
    "example": "Ved beta 1,3 svarer en markedsbevægelse på 2 % til et estimeret markedsbidrag på 2,6 procentpoint.",
    "risk": "Et aktiv med lav beta kan stadig have betydelig selskabsspecifik risiko. Valget af indeks påvirker tallet.",
    "source": "Morningstar · Beta",
    "url": "https://www.morningstar.com/investing-terms/beta",
    "related": [
      "alpha",
      "kovarians"
    ]
  },
  {
    "id": "alpha",
    "title": "Alfa",
    "aliases": [
      "alpha",
      "Jensen’s alpha",
      "Jensens alfa",
      "merafkast",
      "CAPM",
      "α"
    ],
    "category": "Risiko",
    "summary": "Alfa er den del af det gennemsnitlige afkast, som den valgte risikomodel ikke forklarer.",
    "mechanism": "I CAPM trækkes den risikofrie rente og beta gange markedets risikopræmie fra aktivets gennemsnitlige afkast.",
    "example": "Med 9 % i afkast, 2 % i risikofri rente, beta 1,2 og en markedspræmie på 5 % er alfa 1 procentpoint.",
    "risk": "Udeladte risikofaktorer kan ligne dygtighed. Test også, om alfa består efter omkostninger.",
    "source": "Morningstar · Alpha",
    "url": "https://admainnew.morningstar.com/WebHelp/glossary_definitions/mutual_fund/glossary_all_Alpha.html",
    "related": [
      "beta",
      "omkostninger"
    ]
  },
  {
    "id": "likviditet",
    "title": "Likviditet",
    "aliases": [
      "liquidity",
      "market depth",
      "markedsdybde",
      "omsættelighed"
    ],
    "category": "Handel",
    "summary": "Likviditet beskriver, hvor let du kan handle en given mængde uden at flytte prisen væsentligt.",
    "mechanism": "Se både på forskellen mellem købs- og salgspriser og på mængden, der er tilgængelig ved hver pris.",
    "example": "Der udbydes 100 aktier til 50 kr. og 900 til 51 kr. Et køb af alle 1.000 ville i dette øjeblik koste 50,90 kr. pr. aktie i gennemsnit.",
    "risk": "Et lille spænd kan skjule en tynd ordrebog. Likviditet afhænger af størrelsen på ordren.",
    "source": "Investor.gov · Liquidity",
    "url": "https://www.investor.gov/introduction-investing/investing-basics/glossary/liquidity-or-marketability",
    "related": [
      "spread",
      "slippage"
    ]
  },
  {
    "id": "omkostninger",
    "title": "Handelsomkostninger",
    "aliases": [
      "transaction costs",
      "trading costs",
      "kurtage",
      "gebyrer",
      "market impact",
      "markedspåvirkning"
    ],
    "category": "Handel",
    "summary": "Handelsomkostninger er de direkte og indirekte udgifter ved at gennemføre handler.",
    "mechanism": "Direkte udgifter omfatter kurtage og gebyrer. Indirekte udgifter kan skyldes spændet mellem købs- og salgspris og ordrens påvirkning af markedet.",
    "example": "En strategi tjener 0,18 % før omkostninger. Med 0,06 % ved både køb og salg er der cirka 0,06 % tilbage.",
    "risk": "Medregn begge sider af en handel. Undgå at trække spreadet fra to gange, hvis handelspriserne allerede afspejler det.",
    "source": "CFA Institute · Trading Costs and Electronic Markets",
    "url": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/trading-costs-and-electronic-markets",
    "related": [
      "spread",
      "slippage"
    ]
  },
  {
    "id": "backtest",
    "title": "Backtest",
    "aliases": [
      "backtesting",
      "historisk test",
      "strategitest",
      "historisk simulering"
    ],
    "category": "Modeltest",
    "summary": "En backtest viser, hvordan faste regler ville have klaret sig på historiske data.",
    "mechanism": "Genskab de oplysninger, der var tilgængelige ved hver beslutning. Simulér derefter priser, positioner og omkostninger i tidsrækkefølge.",
    "example": "En regel beregnes ved dagens lukning. Testen bruger først næste åbning som mulig handelspris.",
    "risk": "Et flot historisk afkast kan skyldes efterrationalisering. Afprøv låste regler på en ubrugt periode.",
    "source": "CFA Institute · Backtesting & Simulation",
    "url": "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/backtesting-and-simulation",
    "related": [
      "look-ahead",
      "out-of-sample"
    ]
  },
  {
    "id": "cointegration",
    "title": "Kointegration",
    "aliases": [
      "cointegration",
      "co-integration",
      "stationaritet",
      "stationarity",
      "ligevægtsforhold",
      "Engle-Granger"
    ],
    "category": "Statistik",
    "summary": "To ikke-stationære serier er kointegrerede, hvis en vægtet kombination af dem er stationær.",
    "mechanism": "Kurserne kan hver især drive over tid, mens deres vægtede forskel holder sig omkring et stabilt niveau. Vægten estimeres på historiske data.",
    "example": "Antag, at A − 2 × B normalt ligger omkring 5. Ved A = 111 og B = 52 er forskellen 7, altså 2 over normalen.",
    "risk": "Høj korrelation beviser ikke kointegration. Et strukturelt skift kan bryde et tidligere stabilt forhold.",
    "source": "Hyndman og Athanasopoulos · Advanced forecasting methods",
    "url": "https://otexts.com/fpp3/advanced.html",
    "related": [
      "korrelation",
      "z-score"
    ]
  },
  {
    "id": "gearing",
    "title": "Gearing",
    "aliases": [
      "leverage",
      "margin",
      "lånefinansiering",
      "eksponering"
    ],
    "category": "Risiko",
    "summary": "Gearing forstørrer effekten af prisbevægelser ved at øge eksponeringen i forhold til egenkapitalen.",
    "mechanism": "For en enkel lånefinansieret position er gearingen positionens værdi divideret med egenkapitalen. Både gevinster og tab forstærkes.",
    "example": "Med 100.000 kr. i egenkapital og 200.000 kr. investeret giver et kursfald på 5 % et tab på 10 % af egenkapitalen før renter.",
    "risk": "Krav om ekstra sikkerhed kan tvinge en position til at lukke under et kursfald.",
    "source": "Investor.gov · Leveraged Investing Strategies",
    "url": "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/leveraged-investing-strategies-know-risks-using-these-advanced-investment-tools",
    "related": [
      "drawdown",
      "risikobudget"
    ]
  },
  {
    "id": "risikobudget",
    "title": "Risikobudget",
    "aliases": [
      "risk budgeting",
      "risk budget",
      "risk contribution",
      "risikobidrag",
      "risikofordeling"
    ],
    "category": "Risiko",
    "summary": "Et risikobudget angiver, hvor meget hver position må bidrage til porteføljens samlede risiko.",
    "mechanism": "Med volatilitet som risikomål afhænger bidraget både af positionens vægt og dens samvariation med resten af porteføljen.",
    "example": "To positioner kan have lige mange kroner investeret, mens den ene står for 80 % af risikoen og den anden for 20 %.",
    "risk": "Risikobidrag ændrer sig, når korrelationerne skifter. Historiske vægte holder derfor ikke automatisk budgettet.",
    "source": "Eric Zivot · Portfolio Risk Budgeting",
    "url": "https://bookdown.org/compfinezbook/introcompfinr/Risk-Budgeting.html",
    "related": [
      "korrelation",
      "volatilitet"
    ]
  },
  {
    "id": "overfitting",
    "title": "Overtilpasning",
    "aliases": [
      "overfitting",
      "curve fitting",
      "data mining",
      "overfit",
      "machine learning"
    ],
    "category": "Maskinlæring",
    "summary": "En model er overtilpasset, når den lærer tilfældige detaljer, der svækker præstationen på nye data.",
    "mechanism": "Jo flere regelsæt du prøver på samme historik, desto lettere kan du finde en tilsyneladende vinder ved tilfældighed.",
    "example": "Blandt 500 testede vinduer ser 37 dage bedst ud. Resultatet forsvinder ved 36 og 38 dage og i næste periode.",
    "risk": "Gentagen tilpasning efter et testresultat gør også testperioden til en del af udviklingen.",
    "source": "Google · Machine Learning Glossary",
    "url": "https://developers.google.com/machine-learning/glossary/fundamentals",
    "related": [
      "out-of-sample",
      "walk-forward"
    ]
  },
  {
    "id": "walk-forward",
    "title": "Walk-forward-test",
    "aliases": [
      "walk forward validation",
      "tidsserievalidering",
      "rullende test",
      "expanding window",
      "rolling window",
      "time series split"
    ],
    "category": "Modeltest",
    "summary": "En walk-forward-test flytter træning og test frem gennem tiden i kronologisk rækkefølge.",
    "mechanism": "Træn på fortiden, test på den næste periode og gentag. Træningsvinduet kan vokse eller bevare en fast længde.",
    "example": "Træn på januar–juni og test i juli. Træn derefter på februar–juli og test i august.",
    "risk": "Hvis målet dækker flere fremtidige dage, skal træningen slutte tidligt nok til, at alle dens udfald er kendt.",
    "source": "scikit-learn · TimeSeriesSplit",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html",
    "related": [
      "out-of-sample",
      "look-ahead"
    ]
  },
  {
    "id": "look-ahead",
    "title": "Fremtidsbias",
    "aliases": [
      "look-ahead bias",
      "look ahead bias",
      "fremtidsinformation",
      "tidslækage"
    ],
    "category": "Modeltest",
    "summary": "Fremtidsbias opstår, når en historisk beslutning bruger oplysninger, der først blev tilgængelige senere.",
    "mechanism": "Registrér, hvornår en observation blev offentliggjort og eventuelt revideret. En periodes slutdato kan ligge længe før udgivelsen.",
    "example": "Et kvartalsregnskab dækker marts, men udkommer 8. maj. En test, der bruger resultatet i april, ser ind i fremtiden.",
    "risk": "Selv med korrekt dato kan en nyhed efter børslukning være for sen til dagens simulerede handel.",
    "source": "QuantConnect · Strategy Risk",
    "url": "https://www.quantconnect.com/docs/v2/cloud-platform/live-trading/risks",
    "related": [
      "backtest",
      "datalaekage"
    ]
  },
  {
    "id": "sentiment",
    "title": "Markedsstemning",
    "aliases": [
      "sentiment",
      "investor sentiment",
      "news sentiment",
      "sentimentanalyse",
      "nyhedsstemning",
      "machine learning"
    ],
    "category": "Maskinlæring",
    "summary": "Markedsstemning beskriver investorers optimisme eller pessimisme og måles gennem indirekte indikatorer.",
    "mechanism": "En tekstmodel kan eksempelvis klassificere nyheder og samle vurderingerne til et indeks. Det giver et mål for tonen i de valgte tekster.",
    "example": "Med 60 positive, 25 negative og 15 neutrale overskrifter giver (60 − 25) / 100 en stemningsscore på 0,35.",
    "risk": "Gentagne nyheder kan dominere målet. Positiv omtale kan allerede være afspejlet i prisen.",
    "source": "Baker og Wurgler · Investor Sentiment",
    "url": "https://www.nber.org/papers/w10449",
    "related": [
      "feature",
      "signal"
    ]
  },
  {
    "id": "regimeskift",
    "title": "Regimeskift",
    "aliases": [
      "regime shift",
      "market regime",
      "regime change",
      "markedsregime",
      "Markov switching",
      "strukturelt brud"
    ],
    "category": "Statistik",
    "summary": "Et regimeskift er en overgang mellem perioder med forskellige statistiske egenskaber.",
    "mechanism": "En model kan estimere sandsynligheden for, at markedet befinder sig i en rolig eller urolig tilstand, ud fra observerede afkast.",
    "example": "Den daglige spredning stiger fra 0,7 % til 2,1 % og forbliver høj i flere uger. Det kan være tegn på et nyt regime.",
    "risk": "En efterfølgende beregning med hele historikken kan placere vendepunktet mere præcist, end man kunne i realtid.",
    "source": "statsmodels · Markov switching models",
    "url": "https://www.statsmodels.org/v0.14.0/examples/notebooks/generated/markov_regression.html",
    "related": [
      "volatilitet",
      "look-ahead"
    ]
  },
  {
    "id": "out-of-sample",
    "title": "Test på nye data",
    "aliases": [
      "out of sample",
      "out-of-sample",
      "OOS",
      "holdout",
      "testsæt",
      "test set"
    ],
    "category": "Modeltest",
    "summary": "En test på nye data måler, hvordan en låst model klarer sig på observationer, der blev holdt uden for udviklingen.",
    "mechanism": "Brug træningsdata til at estimere modellen og valideringsdata til at vælge indstillinger. Gem en separat periode til sluttesten.",
    "example": "Træn på 2016–2021, vælg indstillinger på 2022–2023 og mål først derefter resultatet på 2024–2025.",
    "risk": "Hvis du bruger sluttesten til at vælge en anden model, kræver en ny uafhængig vurdering friske data.",
    "source": "Hyndman og Athanasopoulos · The forecaster’s toolbox",
    "url": "https://otexts.com/fpp3/toolbox.html",
    "related": [
      "walk-forward",
      "overfitting"
    ]
  },
  {
    "id": "slippage",
    "title": "Slippage",
    "aliases": [
      "prisglidning",
      "execution slippage",
      "udførelsespris",
      "handelsafvigelse"
    ],
    "category": "Handel",
    "summary": "Slippage er forskellen mellem den forventede og den faktiske handelspris.",
    "mechanism": "Fastlæg en referencepris på forhånd. Ved køb er en højere udførelsespris en ekstra omkostning, mens en lavere pris er en forbedring.",
    "example": "Et køb af 200 enheder til 100,15 kr. mod forventet 100 kr. koster 30 kr. ekstra inden gebyrer.",
    "risk": "En fast antagelse kan undervurdere afvigelsen under markedsuro og ved store ordrer.",
    "source": "QuantConnect · Slippage",
    "url": "https://www.quantconnect.com/docs/v2/writing-algorithms/reality-modeling/slippage/key-concepts",
    "related": [
      "likviditet",
      "omkostninger"
    ]
  },
  {
    "id": "signal",
    "title": "Handelssignal",
    "aliases": [
      "signal",
      "trading signal",
      "alpha signal",
      "modeloutput",
      "prognose"
    ],
    "category": "Handel",
    "summary": "Et signal omsætter information til en vurdering af en mulig markedsbevægelse over en bestemt tidshorisont.",
    "mechanism": "En regel eller model kan returnere en retning, en styrke eller et forventet afkast. En separat regel afgør, om det skal ændre porteføljen.",
    "example": "En model estimerer næste uges afkast til 0,1 %. Anslåede handelsomkostninger på 0,2 % kan opveje hele signalet.",
    "risk": "Et højt modeltal er kun en sandsynlighed, hvis modellen er konstrueret og kalibreret til det.",
    "source": "QuantConnect · Alpha models",
    "url": "https://www.quantconnect.com/docs/v2/writing-algorithms/algorithm-framework/alpha/key-concepts",
    "related": [
      "feature",
      "omkostninger"
    ]
  },
  {
    "id": "feature",
    "title": "Inputvariabel",
    "aliases": [
      "feature",
      "predictor",
      "forklarende variabel",
      "modelinput",
      "features",
      "feature engineering",
      "machine learning"
    ],
    "category": "Maskinlæring",
    "summary": "En inputvariabel er en egenskab, som en model bruger til at beregne en forudsigelse.",
    "mechanism": "Den kan være en direkte observation eller en beregnet størrelse. Til en prognose skal værdien kunne beregnes på beslutningstidspunktet.",
    "example": "Hvis en kurs er steget fra 100 til 105 på fem dage, kan femdagesafkastet på 5 % være et input til næste dags prognose.",
    "risk": "Standardisering på hele datasættet lader fremtidige observationer påvirke historiske input.",
    "source": "Google · Machine Learning Glossary",
    "url": "https://developers.google.com/machine-learning/glossary/fundamentals",
    "related": [
      "maalvariabel",
      "datalaekage"
    ]
  },
  {
    "id": "spread",
    "title": "Bid-ask-spread",
    "aliases": [
      "spread",
      "bid ask spread",
      "kursspænd",
      "købspris",
      "salgspris",
      "bud og udbud"
    ],
    "category": "Handel",
    "summary": "Spreadet er forskellen mellem det laveste salgsudbud og det højeste købstilbud.",
    "mechanism": "Træk bedste købstilbud fra bedste salgsudbud. Dividér med midtprisen for at sammenligne på tværs af prisniveauer.",
    "example": "Ved et købstilbud på 99,90 kr. og et salgsudbud på 100,10 kr. er spændet 0,20 kr. eller 0,2 % af midtprisen.",
    "risk": "Kun en begrænset mængde kan handles til de bedste priser. En stor ordre kan koste mere.",
    "source": "Investor.gov · Bid Price/Ask Price",
    "url": "https://www.investor.gov/introduction-investing/investing-basics/glossary/ask-price",
    "related": [
      "likviditet",
      "slippage"
    ]
  },
  {
    "id": "var",
    "title": "Value at Risk",
    "aliases": [
      "VaR",
      "value-at-risk",
      "tabsgrænse",
      "risikomål"
    ],
    "category": "Risiko",
    "summary": "Value at Risk er en bestemt fraktil i den estimerede tabsfordeling over en valgt tidshorisont.",
    "mechanism": "En daglig VaR på 95 %-niveau angiver det tab, som modellen forventer kun bliver overskredet på cirka 5 % af dagene.",
    "example": "Hvis daglig VaR ved 95 % er 8.000 kr., anslår modellen omkring fem dage med større tab pr. 100 dage i gennemsnit.",
    "risk": "VaR sætter ingen øvre grænse for tabet på de værste dage.",
    "source": "BIS · Market risk terminology",
    "url": "https://www.bis.org/committees/bcbs/basel-framework/standard/mar/10/inforce/2023-01-01/published/2020-03-27",
    "related": [
      "expected-shortfall",
      "drawdown"
    ]
  },
  {
    "id": "expected-shortfall",
    "title": "Expected Shortfall",
    "aliases": [
      "ES",
      "CVaR",
      "conditional value at risk",
      "halerisiko",
      "forventet tab i halen"
    ],
    "category": "Risiko",
    "summary": "Expected Shortfall måler det gennemsnitlige tab i den værste del af en tabsfordeling.",
    "mechanism": "Ved 95 % tager man gennemsnittet af de værste 5 % af udfaldene for den valgte horisont.",
    "example": "I 100 lige sandsynlige scenarier er de fem største tab 8, 9, 10, 11 og 17 tusind kr. Det giver et gennemsnitstab på 11.000 kr. i halen.",
    "risk": "Få ekstreme observationer kan flytte estimatet markant. Tjek, hvilke kriser datasættet dækker.",
    "source": "BIS · Market risk terminology",
    "url": "https://www.bis.org/committees/bcbs/basel-framework/standard/mar/10/inforce/2023-01-01/published/2020-03-27",
    "related": [
      "var",
      "drawdown"
    ]
  },
  {
    "id": "autokorrelation",
    "title": "Autokorrelation",
    "aliases": [
      "autocorrelation",
      "serial correlation",
      "ACF",
      "seriel korrelation",
      "lag"
    ],
    "category": "Statistik",
    "summary": "Autokorrelation måler en series lineære sammenhæng med sine egne tidligere værdier.",
    "mechanism": "Ved lag 1 sammenlignes hver observation med den foregående. Ved lag 5 sammenlignes den med observationen fem perioder tidligere.",
    "example": "En negativ autokorrelation ved lag 1 i daglige afkast betyder, at afkast over gennemsnittet ofte efterfølges af afkast under gennemsnittet.",
    "risk": "Et mønster i prisniveauer kan forsvinde, når du i stedet analyserer afkast.",
    "source": "Hyndman og Athanasopoulos · Autocorrelation",
    "url": "https://otexts.com/fpp2/autocorrelation.html",
    "related": [
      "korrelation",
      "p-vaerdi"
    ]
  },
  {
    "id": "survivorship",
    "title": "Overlevelsesbias",
    "aliases": [
      "survivorship bias",
      "survivor bias",
      "udvælgelsesbias",
      "afnotering"
    ],
    "category": "Modeltest",
    "summary": "Overlevelsesbias opstår, når historiske analyser udelader aktiver eller fonde, som siden er forsvundet.",
    "mechanism": "Genskab det investerbare univers for hver dato. Medtag relevante afnoteringer, opkøb og konkurser samt deres afsluttende afkast.",
    "example": "En test fra 2010 med dagens indeksmedlemmer udelader virksomheder, der siden udgik, og kan inkludere fremtidige vindere for tidligt.",
    "risk": "Længere kurshistorik for dagens selskaber løser stadig ikke problemet med manglende selskaber.",
    "source": "QuantConnect · Strategy Risk",
    "url": "https://www.quantconnect.com/docs/v2/cloud-platform/live-trading/risks",
    "related": [
      "look-ahead",
      "backtest"
    ]
  },
  {
    "id": "datalaekage",
    "title": "Datalækage",
    "aliases": [
      "data leakage",
      "target leakage",
      "informationslækage",
      "train test contamination",
      "machine learning"
    ],
    "category": "Maskinlæring",
    "summary": "Datalækage giver modellen adgang til oplysninger under udviklingen, som den ikke ville have ved en ny forudsigelse.",
    "mechanism": "Adskil trænings- og testdata, før du estimerer skalering, udfylder manglende værdier eller vælger variable. Gentag i hvert testvindue.",
    "example": "Hvis du vælger de ti input med størst korrelation til målet i hele historikken, har testperiodens udfald påvirket valget.",
    "risk": "En korrekt tidsopdeling efter udvælgelsen fjerner ikke den lækkede information.",
    "source": "scikit-learn · Data leakage",
    "url": "https://scikit-learn.org/stable/common_pitfalls.html?highlight=mean_squared_error",
    "related": [
      "look-ahead",
      "feature"
    ]
  },
  {
    "id": "maalvariabel",
    "title": "Målvariabel",
    "aliases": [
      "target",
      "target variable",
      "label",
      "responsvariabel",
      "facit",
      "machine learning"
    ],
    "category": "Maskinlæring",
    "summary": "Målvariablen er det udfald, en overvåget model trænes til at forudsige.",
    "mechanism": "Vælg en præcis horisont og enhed. Målet kan være et tal som næste uges afkast eller en klasse som positivt eller negativt afkast.",
    "example": "Ved en stigning fra 200 til 206 er afkastmålet 3 %. Et binært mål for positivt afkast er i samme eksempel 1.",
    "risk": "En træningsrække må først bruges, når hele dens fremtidige måleperiode er afsluttet.",
    "source": "Google · Machine Learning Glossary",
    "url": "https://developers.google.com/machine-learning/glossary/fundamentals",
    "related": [
      "feature",
      "walk-forward"
    ]
  },
  {
    "id": "kovarians",
    "title": "Kovarians",
    "aliases": [
      "covariance",
      "samvariation",
      "kovariansmatrix"
    ],
    "category": "Statistik",
    "summary": "Kovarians beskriver, om to variable typisk ligger på samme eller modsatte side af deres respektive gennemsnit.",
    "mechanism": "Gang de parvise afvigelser fra gennemsnittene sammen og summér dem. For stikprøvekovarians divideres summen med antallet af par minus én.",
    "example": "Når begge afkast er 2 procentpoint over deres egne gennemsnit, bidrager dette par med +4 kvadrerede procentpoint til summen.",
    "risk": "Størrelsen afhænger af enhederne. Brug korrelation til en standardiseret sammenligning.",
    "source": "Penn State · STAT 505",
    "url": "https://online.stat.psu.edu/stat505/Lesson01",
    "related": [
      "korrelation",
      "beta"
    ]
  },
  {
    "id": "p-vaerdi",
    "title": "P-værdi",
    "aliases": [
      "p-value",
      "p value",
      "signifikans",
      "hypotesetest",
      "statistical significance",
      "nulhypotese"
    ],
    "category": "Statistik",
    "summary": "En p-værdi måler, hvor usædvanligt et testresultat er under en bestemt nulhypotese og testens antagelser.",
    "mechanism": "Beregn sandsynligheden for et mindst lige så ekstremt resultat, hvis nulhypotesen og den statistiske model gælder.",
    "example": "Ved en test af nul gennemsnitligt merafkast betyder p = 0,03, at mindst lige så ekstreme testresultater forekommer med 3 % sandsynlighed under nulhypotesen.",
    "risk": "Det er ikke sandsynligheden for, at strategien er værdiløs. Mange parallelle test øger risikoen for tilfældige fund.",
    "source": "American Statistical Association · P-values",
    "url": "https://www.amstat.org/asa/files/pdfs/P-ValueStatement.pdf#page=2",
    "related": [
      "overfitting",
      "out-of-sample"
    ]
  },
  {
    "id": "regnskabsdrift",
    "title": "Kursdrift efter regnskaber",
    "aliases": [
      "PEAD",
      "post earnings announcement drift",
      "regnskabsoverraskelse",
      "earnings surprise",
      "SUE"
    ],
    "category": "Faktorer",
    "year": 1989,
    "level": "Veletableret",
    "summary": "Aktier med store indtjeningsoverraskelser kan fortsætte i overraskelsens retning i ugerne efter et regnskab.",
    "mechanism": "Sammenlign den offentliggjorte indtjening med et skøn, der var kendt inden regnskabet. Standardisér forskellen med spredningen i tidligere prognosefejl. Følg dernæst grupperne med størst positiv og negativ overraskelse fra første mulige handelstidspunkt.",
    "example": "Analytikerne ventede 2,00 kr. pr. aktie. Resultatet blev 2,30 kr. Med en historisk spredning i prognosefejl på 0,15 kr. er overraskelsen to standardafvigelser.",
    "risk": "Bruges samme dags lukkekurs til et regnskab offentliggjort efter lukketid, får testen en uopnåelig indgangskurs.",
    "evidence": "Bernard og Thomas undersøgte, om den efterfølgende kursdrift kunne forklares med risiko eller forsinket prisreaktion. Deres amerikanske data gav støtte til en forsinket reaktion, især for mindre selskaber.",
    "source": "Bernard & Thomas · Post-Earnings-Announcement Drift",
    "url": "https://ideas.repec.org/a/bla/joares/v27y1989ip1-36.html",
    "related": [
      "look-ahead",
      "z-score",
      "slippage"
    ]
  },
  {
    "id": "branchemomentum",
    "title": "Branchemomentum",
    "aliases": [
      "sektormomentum",
      "industry momentum",
      "sector rotation",
      "sektorrotation"
    ],
    "category": "Trend",
    "year": 1999,
    "level": "Veletableret",
    "summary": "Strategien følger brancher, der samlet har klaret sig bedre end andre brancher.",
    "mechanism": "Beregn historiske afkast for ensartet konstruerede brancheporteføljer. Overvægt de stærkeste brancher i en afgrænset periode, og mål forskellen til de svageste. Undersøg også, om få store aktier driver resultatet.",
    "example": "Teknologi er steget 12 %, industri 5 % og forsyning 1 % på seks måneder. En rangering efter det samlede afkast placerer teknologi øverst og forsyning nederst.",
    "risk": "En sektor kan være domineret af enkelte store selskaber. Selv mange positioner kan derfor give en koncentreret risiko.",
    "evidence": "Moskowitz og Grinblatt fandt, at branchebevægelser forklarede en betydelig del af det momentum, de observerede i amerikanske enkeltaktier.",
    "source": "Moskowitz & Grinblatt · Do Industries Explain Momentum?",
    "url": "https://doi.org/10.1111/0022-1082.00146",
    "related": [
      "momentum",
      "korrelation",
      "beta"
    ]
  },
  {
    "id": "aarstop",
    "title": "Afstand til 52-ugers toppen",
    "aliases": [
      "52 week high",
      "52-ugers højeste",
      "anchoring",
      "forankring",
      "årshøj"
    ],
    "category": "Trend",
    "year": 2004,
    "level": "Under debat",
    "summary": "Aktier rangeres efter, hvor tæt de ligger på det seneste års højeste kurs.",
    "mechanism": "Dividér dagens lukkekurs med den højeste sammenlignelige lukkekurs de seneste 52 uger. Sammenlign det senere afkast for aktier tæt på toppen med afkastet for aktier langt fra toppen.",
    "example": "Aktie A står i 98 efter en top på 100. Aktie B står i 75 efter en top på 90. De får værdierne 0,98 og 0,83, så A placeres højest.",
    "risk": "Et aktiesplit kan skabe et kunstigt kurstab i en ujusteret prisserie. En hel branche kan desuden ligge tæt på sin top samtidig.",
    "evidence": "George og Hwang fandt i amerikanske data, at afstanden til en akties 52-ugers top indeholdt information om fremtidigt afkast ud over tidligere kursændringer.",
    "source": "George & Hwang · The 52-Week High and Momentum Investing",
    "url": "https://doi.org/10.1111/j.1540-6261.2004.00695.x",
    "related": [
      "momentum",
      "drawdown",
      "signal"
    ]
  },
  {
    "id": "aktivvaekst",
    "title": "Lav vækst i aktiver",
    "aliases": [
      "CMA",
      "conservative minus aggressive",
      "asset growth",
      "investeringsfaktor",
      "investment factor"
    ],
    "category": "Faktorer",
    "year": 2015,
    "level": "Veletableret",
    "summary": "Selskaber med beskeden vækst i balancen sammenlignes med selskaber, der investerer aggressivt.",
    "mechanism": "Beregn ændringen i de samlede aktiver fra ét regnskabsår til det næste som andel af startværdien. Rangér inden for størrelsesgrupper, og sammenlign porteføljer med lav og høj vækst, efter at regnskaberne blev offentlige.",
    "example": "En balance vokser fra 500 til 525 mio. kr., svarende til 5 %. En anden vokser fra 200 til 250 mio. kr., svarende til 25 %. Den første ligger i den mere konservative ende.",
    "risk": "Opkøb, frasalg og valutaomregning påvirker balancesummen og kan skjule selskabets løbende investeringer.",
    "evidence": "Fama og French inkluderede investeringsfaktoren CMA i deres femfaktormodel. Modellen forklarede flere historiske afkastmønstre, men havde problemer med visse små, svagt indtjenende virksomheder med store investeringer.",
    "source": "Fama & French · A Five-Factor Asset Pricing Model",
    "url": "https://doi.org/10.1016/j.jfineco.2014.10.010",
    "related": [
      "kvalitet",
      "value",
      "look-ahead"
    ]
  },
  {
    "id": "periodisering",
    "title": "Indtjeningens kontantandel",
    "aliases": [
      "periodiseringer",
      "accruals anomaly",
      "Sloan ratio",
      "cash flow quality",
      "indtjeningskvalitet"
    ],
    "category": "Faktorer",
    "year": 1996,
    "level": "Under debat",
    "summary": "Strategien favoriserer selskaber, hvor driftscashflowet understøtter den rapporterede indtjening.",
    "mechanism": "En enkel variant trækker pengestrømme fra driften fra årets resultat og dividerer med gennemsnitlige aktiver. Rangér sammenlignelige virksomheder fra lave til høje periodiseringer, og følg næste års resultater.",
    "example": "Årets resultat er 80 mio. kr., og driften skabte 55 mio. kr. Med gennemsnitlige aktiver på 500 mio. kr. udgør forskellen 5 % af aktiverne.",
    "risk": "Voksende lagre og tilgodehavender kan være en naturlig del af ekspansion. Banker og produktionsselskaber har meget forskellige pengestrømme.",
    "evidence": "Sloan fandt, at den del af indtjeningen, som skyldtes periodiseringer, var mindre vedvarende end kontantdelen. Studiets balancebaserede beregning afviger fra det enkle cashflowmål her.",
    "source": "Sloan · Do Stock Prices Fully Reflect Information in Accruals and Cash Flows About Future Earnings?",
    "url": "https://www.cuhk.edu.hk/acy2/workshop/June2009Wasley/1996TAR%29.pdf",
    "related": [
      "kvalitet",
      "value",
      "look-ahead"
    ]
  },
  {
    "id": "tilbagekoeb",
    "title": "Annoncerede aktietilbagekøb",
    "aliases": [
      "share repurchases",
      "buybacks",
      "tilbagekøbsprogram",
      "event study"
    ],
    "category": "Faktorer",
    "year": 1994,
    "level": "Under debat",
    "summary": "Strategien følger selskaber efter offentliggørelsen af et program for aktietilbagekøb.",
    "mechanism": "Registrér tidspunktet for den første meddelelse, og sammenlign derefter kursudviklingen med lignende virksomheder uden en ny meddelelse. Test særskilt, om signalet varierer med selskabets værdiansættelse.",
    "example": "Et selskab annoncerer en ramme på 40 mio. kr. ved en markedsværdi på én milliard. Rammen svarer til 4 % af markedsværdien, selv om selskabet senere kun bruger halvdelen.",
    "risk": "En godkendt ramme kan forblive uudnyttet. Filtrering på det endelige køb bruger information, der først blev kendt senere.",
    "evidence": "Ikenberry, Lakonishok og Vermaelen undersøgte amerikanske meddelelser fra 1980 til 1990. Det efterfølgende historiske merafkast var især koncentreret i valueaktier.",
    "source": "Ikenberry, Lakonishok & Vermaelen · Market Underreaction to Open Market Share Repurchases",
    "url": "https://www.nber.org/papers/w4965",
    "related": [
      "value",
      "look-ahead",
      "alpha"
    ]
  },
  {
    "id": "kvalitetsjusteret-stoerrelse",
    "title": "Små selskaber med kvalitetsfilter",
    "aliases": [
      "small cap",
      "size premium",
      "størrelsespræmie",
      "size matters",
      "quality adjusted size",
      "SMB"
    ],
    "category": "Faktorer",
    "year": 2018,
    "level": "Under debat",
    "summary": "Små og store selskaber sammenlignes ved omtrent samme indtjeningskvalitet og finansielle robusthed.",
    "mechanism": "Opdel aktier efter kvalitet målt på blandt andet lønsomhed og gæld. Inden for hvert interval sammenlignes små med store selskaber. Saml forskellene på tværs af intervallerne med ens vægte.",
    "example": "I høj kvalitet giver små selskaber 7 % og store 6 %. I lav kvalitet giver de 2 % og 4 %. De to forskelle på +1 og −2 procentpoint giver i gennemsnit −0,5 procentpoint.",
    "risk": "Små aktier kan koste betydeligt mere at handle. En portefølje med ens vægte kan få uforholdsmæssig stor eksponering mod illikvide mikroaktier.",
    "evidence": "Asness og medforfattere fandt, at størrelsespræmien blev mere stabil på tværs af perioder og markeder efter kontrol for selskabskvalitet. Resultatet afhænger af, hvordan kvalitet måles.",
    "source": "Asness m.fl. · Size Matters, If You Control Your Junk",
    "url": "https://www.aqr.com/insights/research/working-paper/size-matters-if-you-control-your-junk",
    "related": [
      "kvalitet",
      "likviditet",
      "omkostninger"
    ]
  },
  {
    "id": "valutamomentum",
    "title": "Valutamomentum",
    "aliases": [
      "FX momentum",
      "currency momentum",
      "valutatrend",
      "foreign exchange"
    ],
    "category": "Valuta",
    "year": 2011,
    "level": "Under debat",
    "summary": "Valutaer med højt historisk merafkast sammenlignes med valutaer, der har klaret sig svagest.",
    "mechanism": "Mål hver valutas afkast i samme basisvaluta inklusive renteforskellen. Rangér valutaerne på en fast historisk periode, og mål derefter forskellen mellem den øverste og nederste gruppe.",
    "example": "To valutaer stiger begge 2 % mod dollar. Rentebidrag på henholdsvis +0,5 og −0,3 procentpoint giver omtrent 2,5 % og 1,7 % samlet afkast før handel.",
    "risk": "Store spreads og kapitalrestriktioner kan gøre historiske priser vanskelige at handle til, især i mindre valutaer.",
    "evidence": "Menkhoff og medforfattere fandt en forskel mellem tidligere vindere og tabere i valutamarkedet. Transaktionsomkostninger kunne forklare en del af afkastforskellen, og strategien adskilte sig fra ren carry.",
    "source": "Menkhoff m.fl. · Currency Momentum Strategies",
    "url": "https://www.bis.org/publications/working-paper-366-currency-momentum-strategies",
    "related": [
      "momentum",
      "carry",
      "spread"
    ]
  },
  {
    "id": "valutavaerdi",
    "title": "Valutaværdi og købekraft",
    "aliases": [
      "currency value",
      "purchasing power parity",
      "PPP",
      "købekraftsparitet",
      "real valutakurs"
    ],
    "category": "Valuta",
    "year": 2017,
    "level": "Under debat",
    "summary": "Strategien søger valutaer, der virker billige relativt til prisniveau og økonomiske forhold.",
    "mechanism": "Korrigér valutakursen for forskelle i prisniveauer, og sammenlign den med en langsigtet reference. Mere avancerede modeller inddrager blandt andet produktivitet og landets nettoformue over for udlandet.",
    "example": "Et realkursindeks, hvor en stigning betyder styrkelse, står i 90 mod en estimeret reference på 100. Afstanden er −10 %. Revideres referencen til 95, er afstanden kun omkring −5,3 %.",
    "risk": "En varig produktivitetsændring kan flytte ligevægtskursen. Reviderede makrodata kan give et urealistisk præcist historisk billede.",
    "evidence": "Menkhoff og medforfattere fandt, at korrektion for landespecifikke fundamentale forhold bedre isolerede information om valutarisikopræmier end den ukorrigerede realkurs.",
    "source": "Menkhoff m.fl. · Currency Value",
    "url": "https://www.diw.de/de/diw_01.c.553899.de/publikationen/externe_referierte_aufsaetze/2017_0002/currency_value.html",
    "related": [
      "value",
      "regimeskift",
      "look-ahead"
    ]
  },
  {
    "id": "dollar-carry",
    "title": "Dollar mod en valutakurv",
    "aliases": [
      "dollar carry trade",
      "gennemsnitlig terminsrabat",
      "average forward discount",
      "USD carry"
    ],
    "category": "Valuta",
    "year": 2010,
    "level": "Under debat",
    "summary": "En samlet renteforskel styrer eksponeringen mod amerikanske dollar i forhold til en bred valutakurv.",
    "mechanism": "Beregn den gennemsnitlige renteforskel mellem udenlandske valutaer og dollar for samme løbetid. I en enkel variant vælges kurven ved positiv forskel og dollar ved negativ forskel. Det er en fælles position mod dollar.",
    "example": "Udenlandske renter på 3 %, 4 % og 5 % har et gennemsnit på 4 %. Er den amerikanske rente 3,5 %, er forskellen +0,5 procentpoint om året før valutaudsving.",
    "risk": "En pludselig dollarstyrkelse kan ramme hele kurven samtidig. Flere valutaer fjerner derfor kun en del af risikoen.",
    "evidence": "Lustig, Roussanov og Verdelhan fandt, at dollarens gennemsnitlige terminsrabat havde prognoseværdi for en kurv af udenlandske valutaer. Sammenhængen varierede med konjunkturerne.",
    "source": "Lustig, Roussanov & Verdelhan · Countercyclical Currency Risk Premia",
    "url": "https://www.nber.org/papers/w16427",
    "related": [
      "carry",
      "korrelation",
      "regimeskift"
    ]
  },
  {
    "id": "realrentevalg",
    "title": "Statsobligationer efter realrente",
    "aliases": [
      "bond value",
      "real yield",
      "realrentespænd",
      "obligationsværdi"
    ],
    "category": "Renter",
    "year": 2016,
    "level": "Under debat",
    "summary": "Lande med høje obligationsrenter efter forventet inflation får større vægt.",
    "mechanism": "Træk forventet inflation fra den nominelle statsobligationsrente ved samme løbetid. Rangér landene efter det omtrentlige realafkast, og udlign rentefølsomhed og valutarisiko mellem grupperne.",
    "example": "Land A har 4,0 % rente og 2,5 % forventet inflation. Land B har 3,5 % rente og 1,5 % forventet inflation. B har den højeste omtrentlige realrente med 2,0 % mod 1,5 %.",
    "risk": "Et land med høj realrente kan samtidig have høj kreditrisiko. Inflationsprognoser kan være baseret på forskellige horisonter.",
    "evidence": "AQR testede et realrentesignal i en hypotetisk portefølje på tværs af 13 udviklede statsobligationsmarkeder. Strategien blev konstrueret med udlignet renterisiko og lokal finansiering.",
    "source": "AQR · Style Investing in Fixed Income",
    "url": "https://www.aqr.com/-/media/AQR/Documents/Insights/Alternative-Thinking/Alternative-Thinking-Style-Investing-in-Fixed-Income.pdf",
    "related": [
      "value",
      "regimeskift",
      "risikobudget"
    ]
  },
  {
    "id": "rentekurve-carry",
    "title": "Rentekurvens hældning",
    "aliases": [
      "term spread",
      "bond carry",
      "rentekurvespænd",
      "yield curve slope",
      "obligationscarry"
    ],
    "category": "Renter",
    "year": 2017,
    "level": "Under debat",
    "summary": "Forskellen mellem lange og korte renter bruges til at sammenligne den løbende rentegevinst på tværs af lande.",
    "mechanism": "Mål den lange statsrente minus den korte finansieringsrente. Rangér landene efter spændet, og sammenlign senere obligationsafkast ved omtrent samme følsomhed over for renteændringer.",
    "example": "Land A har 4 % lang rente og 2 % kort rente. Land B har 5 % lang og 4,5 % kort rente. A har med 2 procentpoint det største spænd, selv om B har den højeste lange rente.",
    "risk": "Stiger den lange rente ét procentpoint, kan en obligation med modificeret varighed på syv år tabe omtrent 7 % i kurs. Det kan overstige flere års renteforskel.",
    "evidence": "Brooks og Moskowitz undersøgte, hvordan rentespænd, værdi og momentum bidrager til at forklare senere obligationsafkast. Spændet alene beskriver kun en del af afkastvariationen.",
    "source": "Brooks & Moskowitz · Yield Curve Premia",
    "url": "https://www.cbs.dk/files/cbs.dk/yield_curve_premia_v5_1.pdf",
    "related": [
      "carry",
      "drawdown",
      "volatilitet"
    ]
  },
  {
    "id": "kurvestejling",
    "title": "Stejlere rentekurve",
    "aliases": [
      "curve steepener",
      "stejling",
      "duration neutral steepener",
      "løbetidsvalg",
      "DV01"
    ],
    "category": "Renter",
    "year": 2016,
    "level": "Under debat",
    "summary": "Strategien søger gevinst, når forskellen mellem lange og korte renter stiger.",
    "mechanism": "Kombinér en lang position i korte obligationer med en kort position i lange obligationer fra samme land. Tilpas størrelserne, så en lille parallel rentebevægelse giver omtrent samme gevinst og tab på de to ben.",
    "example": "Hvert ben ændrer værdi med 100 kr. pr. basispunkt. Den korte rente stiger 5 basispoint og den lange 15. De to ben giver cirka −500 kr. og +1.500 kr., i alt +1.000 kr. før finansiering.",
    "risk": "Følsomheden ændrer sig med renten. Store bevægelser, finansieringsomkostninger og forskelle i obligationernes krumning kan ændre resultatet.",
    "evidence": "AQR undersøgte denne løbetidsstrategi inden for hvert land som en defensiv faktor. Rapportens historiske simulering udlignede rentefølsomheden mellem korte og lange obligationer.",
    "source": "AQR · Style Investing in Fixed Income",
    "url": "https://www.aqr.com/-/media/AQR/Documents/Insights/Alternative-Thinking/Alternative-Thinking-Style-Investing-in-Fixed-Income.pdf",
    "related": [
      "gearing",
      "risikobudget",
      "omkostninger"
    ]
  },
  {
    "id": "forwardrenter",
    "title": "Obligationspræmie fra forwardrenter",
    "aliases": [
      "Cochrane Piazzesi",
      "CP factor",
      "forward rate factor",
      "tent factor",
      "obligationsrisikopræmie"
    ],
    "category": "Renter",
    "year": 2002,
    "level": "Under debat",
    "summary": "Flere fremtidige renter udledt af dagens rentekurve samles i et signal for obligationers forventede merafkast.",
    "mechanism": "Udled etårige forwardrenter for forskellige starttidspunkter. Estimér på historiske data en vægtet kombination, der forklarer det efterfølgende års merafkast på obligationer. Opdatér først modellen, når hvert træningsafkast er kendt.",
    "example": "En forenklet model giver et forventet årligt merafkast på 1,2 %. En på forhånd fastlagt tærskel på 1,0 % udløser en højere obligationsvægt. Ved et skøn på 0,7 % fastholdes grundvægten.",
    "risk": "Overlappende årsafkast giver færre uafhængige observationer end antallet af månedlige datapunkter antyder. Koefficienter estimeret på hele perioden kan overvurdere prognoseevnen.",
    "evidence": "Cochrane og Piazzesi fandt i amerikanske statsobligationer, at en kombination af forwardrenter med størst positiv vægt i midten af kurven kunne forklare en del af variationen i senere merafkast. Tærsklen i eksemplet er illustrativ.",
    "source": "Cochrane & Piazzesi · Bond Risk Premia",
    "url": "https://www.nber.org/papers/w9178",
    "related": [
      "walk-forward",
      "autokorrelation",
      "overfitting"
    ]
  },
  {
    "id": "raavarelagre",
    "title": "Knaphed i råvarelagre",
    "aliases": [
      "inventory strategy",
      "inventories",
      "lagerknaphed",
      "stocks to use",
      "theory of storage"
    ],
    "category": "Råvarer",
    "year": 2007,
    "level": "Under debat",
    "summary": "Strategien leder efter råvarer med usædvanligt små fysiske lagre i forhold til deres normale niveau.",
    "mechanism": "Sammenlign den senest offentliggjorte lagerbeholdning med historiske niveauer for samme sæson. Rangér råvarerne efter relativ knaphed, og undersøg efterfølgende futuresafkast for grupper med små og store lagre.",
    "example": "Et olielager har 80 mio. tønder mod normalt 100 mio. i denne uge. Et kobberlager ligger 5 % under normalen. I denne enkle rangering viser olie med −20 % størst relativ knaphed.",
    "risk": "Lagertal kan dække et enkelt leveringssted. Havnelukninger og forsinkede indberetninger kan ligne reel knaphed i markedet.",
    "evidence": "Gorton, Hayashi og Rouwenhorst knyttede fysiske lagerbeholdninger til risikopræmier i råvarefutures. Forholdet varierede med lagerstanden og var særligt vigtigt ved begrænset tilgængelighed.",
    "source": "Gorton, Hayashi & Rouwenhorst · The Fundamentals of Commodity Futures Returns",
    "url": "https://www.nber.org/papers/w13249",
    "related": [
      "carry",
      "look-ahead",
      "regimeskift"
    ]
  },
  {
    "id": "raavarekurve",
    "title": "Råvarer efter terminskurve",
    "aliases": [
      "backwardation",
      "contango",
      "commodity basis",
      "roll yield",
      "rulleafkast",
      "råvarecarry"
    ],
    "category": "Råvarer",
    "year": 2007,
    "level": "Veletableret",
    "summary": "Prisforskellen mellem nærliggende og senere futureskontrakter bruges til at rangere råvarer.",
    "mechanism": "Sammenlign prisen på en kontrakt tæt på levering med en kontrakt længere ude. En højere nærpris kaldes backwardation. Gør løbetidsforskellen sammenlignelig mellem varer, før du rangerer dem.",
    "example": "Den nærmeste kontrakt koster 82 og den næste 80. Med nærpris divideret med fjernpris minus 1 er kurvesignalet 2,5 %. Det realiserede afkast afhænger af de efterfølgende priser.",
    "risk": "Kontraktskift, forskellige leveringsmåneder og sæsonudsving kan skabe misvisende signaler. En høj nærpris kan falde hurtigt.",
    "evidence": "Gorton, Hayashi og Rouwenhorst fandt, at prisforskelle langs terminskurven indeholdt information om lagerforhold og råvarernes risikopræmier. Det konkrete prisforhold her er en forenkling.",
    "source": "Gorton, Hayashi & Rouwenhorst · The Fundamentals of Commodity Futures Returns",
    "url": "https://www.nber.org/papers/w13249",
    "related": [
      "carry",
      "likviditet",
      "omkostninger"
    ]
  },
  {
    "id": "basis-momentum",
    "title": "Momentum langs råvarekurven",
    "aliases": [
      "basis momentum",
      "basis-momentum",
      "commodity curve momentum",
      "terminskurvemomentum"
    ],
    "category": "Råvarer",
    "year": 2019,
    "level": "Under debat",
    "summary": "Strategien måler, om den nærmeste råvarefuture over tid har klaret sig bedre end den næste kontrakt.",
    "mechanism": "Konstruér to afkastserier med faste regler for kontraktskift. Den ene følger den første relevante leveringsmåned og den anden den næste. Rangér råvarerne efter forskellen mellem de to historiske afkast.",
    "example": "En rullende serie af nærkontrakter er steget 9 % på et år. Serien med næste levering er steget 5 %. Basis-momentum er i dette eksempel 4 procentpoint.",
    "risk": "En prisserie, der blot sætter kontrakter efter hinanden, kan få kunstige spring på rulledatoer. Beregn afkast på den kontrakt, som porteføljen faktisk holdt.",
    "evidence": "Boons og Porras Prado fandt, at basis-momentum indeholdt oplysninger om senere råvareafkast ud over traditionelle mål for momentum og kurvens hældning. En del af sammenhængen knyttes til kurvens krumning.",
    "source": "Boons & Porras Prado · Basis-Momentum",
    "url": "https://doi.org/10.1111/jofi.12738",
    "related": [
      "momentum",
      "carry",
      "backtest"
    ]
  },
  {
    "id": "raavaresaesoner",
    "title": "Kalendermønstre i råvarer",
    "aliases": [
      "return seasonality",
      "commodity seasonality",
      "sæsonstrategi",
      "same calendar month",
      "månedseffekt"
    ],
    "category": "Råvarer",
    "year": 2014,
    "level": "Under debat",
    "summary": "Råvarer rangeres efter, hvordan de tidligere har klaret sig i den kommende kalendermåned.",
    "mechanism": "Beregn før hver måned gennemsnittet af tidligere afkast for netop den måned. Sammenlign råvarerne ved ens tilbageblik, og mål forskellen mellem de stærkeste og svageste på nye årgange.",
    "example": "Tidligere aprilafkast for én råvare var +4 %, −2 % og +1 %. Gennemsnittet er +1 %. Tre år giver kun tre aprilobservationer, uanset hvor mange dagskurser der findes.",
    "risk": "Mange råvarer og 12 mulige måneder giver rig mulighed for tilfældige fund. Ændringer i lagring, høst eller kontrakter kan bryde et tidligere mønster.",
    "evidence": "Keloharju, Linnainmaa og Nyberg dokumenterede kalendermønstre i blandt andet råvarer og aktieindeks. Deres analyse peger på fælles faktorer bag flere af mønstrene.",
    "source": "Keloharju, Linnainmaa & Nyberg · Common Factors in Return Seasonalities",
    "url": "https://www.nber.org/papers/w20815",
    "related": [
      "overfitting",
      "out-of-sample",
      "p-vaerdi"
    ]
  },
  {
    "id": "regnskabslaesning",
    "title": "Sprogmodeller læser kvartalsrapporter",
    "aliases": [
      "regnskabsanalyse",
      "10-Q",
      "MD&A",
      "SEC filings",
      "LLM",
      "earnings forecasts",
      "AI"
    ],
    "category": "Maskinlæring",
    "level": "Eksperimentel",
    "year": 2026,
    "summary": "En sprogmodel vurderer ledelsens kommentarer til kvartalet i lyset af de forventninger, markedet allerede kender.",
    "mechanism": "Frys analytikernes seneste prognoser før indberetningen. Giv modellen ledelsesberetningen og de daværende nøgletal. Rangér selskaber efter vurderingen, og mål kursreaktionen fra det tidspunkt, hvor analysen kunne være færdig.",
    "example": "Modellen scorer en rapport til 8 ud af 10. Aktien er steget fra 100 til 104 ved analysens afslutning og lukker næste dag i 105. Den målbare bevægelse efter analysen er 0,96 %.",
    "risk": "Et historisk regnskab kan indgå i modellens træningsdata. Et positivt resultat på selve dagen kan desuden ligge før modellens svar.",
    "evidence": "Et preprint fra 2026 undersøger 13 modeller og 45.964 amerikanske kvartalsindberetninger fra 2001 til 2024. De finansspecialiserede modeller viste en fordel som gruppe på begivenhedsdagen, men fordelen var statistisk usikker dagen efter.",
    "source": "Wang m.fl. · From SEC Filings to Financial Signals · preprint",
    "url": "https://arxiv.org/abs/2610.24268",
    "related": [
      "look-ahead",
      "datalaekage",
      "nyhedssignaler"
    ]
  },
  {
    "id": "klyngeallokering",
    "title": "Porteføljevægte efter markedstilstand",
    "aliases": [
      "regimebaseret allokering",
      "nested clustered optimization",
      "NCO",
      "hidden Markov model",
      "HMM",
      "tactical asset allocation"
    ],
    "category": "Maskinlæring",
    "level": "Eksperimentel",
    "year": 2026,
    "summary": "Strategien grupperer aktiver på ny, når deres indbyrdes bevægelser ændrer sig med markedet.",
    "mechanism": "En skjult Markovmodel anslår markedets tilstand ud fra den tilgængelige historik. Beregn en kovariansmatrix for tilstanden, dan grupper af beslægtede aktiver, og fordel kapitalen både inden for og mellem grupperne.",
    "example": "En aktiegruppe får 40 % af porteføljen. Hvis en fond udgør 60 % af gruppen, får den 24 % af hele porteføljen. Falder gruppens andel til 25 %, falder fondens vægt til 15 % ved samme interne fordeling.",
    "risk": "En sjælden markedstilstand giver få observationer. Klassifikation med hele historikken kan samtidig afsløre fremtidige vendepunkter.",
    "evidence": "Et preprint fra 2026 foreslår en model med tre markedstilstande og rullende test på nye perioder. En relevant kontrol er at køre samme optimering med én fast model for samvariationen og sammenligne efter omkostninger.",
    "source": "Supriadi & Siswoyo · Market Regime-Based Multi-Asset Portfolio Optimization · preprint",
    "url": "https://arxiv.org/abs/2610.27751",
    "related": [
      "regimeskift",
      "kovarians",
      "walk-forward"
    ]
  },
  {
    "id": "intraday-udvaelgelse",
    "title": "Aktievalg ud fra intradagrisiko",
    "aliases": [
      "højfrekvente data",
      "metric dependence screening",
      "MDS",
      "intraday risk",
      "asset screening"
    ],
    "category": "Maskinlæring",
    "level": "Eksperimentel",
    "year": 2026,
    "summary": "Modellen bruger risikomønstre gennem handelsdagen til at udvælge aktier før porteføljeoptimeringen.",
    "mechanism": "Beskriv hver aktie med et forløb af intradagrisiko. Mål, hvor tæt variationen i forløbet hænger sammen med et risikojusteret mål i træningsperioden. Lad kun de bedst placerede aktier indgå i den efterfølgende optimering.",
    "example": "Udvælges 50 af 500 aktier, falder antallet af forskellige parvise kovarianser fra 124.750 til 1.225. Udvælgelsen afgør nu, hvilke risici der overhovedet kan fordeles.",
    "risk": "Dårlige prisobservationer i tynd handel kan dominere de korte intervaller. Udvælgelsen skal gentages inde i hvert træningsvindue.",
    "evidence": "Et preprint fra 2026 bruger femminuttersdata for 2.938 kinesiske A-aktier fra juli 2023 til december 2025. Forfatterne finder bedre resultater på nye data end ved flere enklere udvælgelsesmetoder. Perioden er kort for en porteføljetest.",
    "source": "Chen, He & Chen · Large-Scale Asset Selection via Metric Dependence · preprint",
    "url": "https://arxiv.org/abs/2605.02326",
    "related": [
      "kovarians",
      "likviditet",
      "out-of-sample"
    ]
  },
  {
    "id": "handelsgraense",
    "title": "Omkostningsfilter på modelprognoser",
    "aliases": [
      "handelsgrænse",
      "no-trade band",
      "XGBoost",
      "transaction costs",
      "bitcoin",
      "BTC",
      "trade threshold"
    ],
    "category": "Maskinlæring",
    "level": "Eksperimentel",
    "year": 2026,
    "summary": "Et filter frasorterer små forventede kursbevægelser, hvor omkostningerne kan opsluge gevinsten.",
    "mechanism": "Træn en model på tidligere perioder og beregn et forventet afkast for den næste. Skift kun position, når den forventede fordel ved skiftet overstiger et på forhånd fastlagt skøn for de samlede handelsomkostninger.",
    "example": "Modellen anslår en bevægelse på 0,14 %. En indgang og en udgang koster hver 0,10 %. Forskellen efter begge handler er −0,06 procentpoint, så filteret springer signalet over.",
    "risk": "En høj tærskel kan give meget få handler. Vælger man grænsen efter at have set testperioden, kan en enkelt god handel afgøre hele resultatet.",
    "evidence": "Et preprint fra 2026 tester tre modeller på cirka 70.000 timeobservationer for BTC/USDT i 27 rullende testvinduer. Simple regler baseret på fortegnet tabte efter omkostninger. Et filter reducerede omsætningen og forbedrede udvalgte varianter.",
    "source": "Bysik & Ślepaczuk · Machine Learning-Based Bitcoin Trading Under Transaction Costs · preprint",
    "url": "https://arxiv.org/abs/2606.00060",
    "related": [
      "omkostninger",
      "slippage",
      "walk-forward"
    ]
  },
  {
    "id": "stemmerisiko",
    "title": "Volatilitet fra ledelsens stemmeføring",
    "aliases": [
      "tonefald",
      "regnskabstelefonmøde",
      "earnings calls",
      "acoustic features",
      "multimodal AI",
      "voice analysis"
    ],
    "category": "Alternative data",
    "level": "Eksperimentel",
    "year": 2025,
    "summary": "En model kombinerer lyd og tekst fra regnskabspræsentationer for at anslå risikoen i den kommende måned.",
    "mechanism": "Sammenlign den forberedte præsentation med ledelsens svar på spørgsmål. En model bruger ændringer i stemmeføring og ordvalg til at forudsige udsving. En mulig anvendelse er at nedjustere eksponeringen ved høj forventet risiko.",
    "example": "Hvis den forventede volatilitet stiger fra 4 % til 6 % for samme horisont, kan en simpel risikoregel sænke en vægt på 9 % til 9 × 4/6 = 6 %.",
    "risk": "Lydkvalitet, sprog og talerskift kan påvirke målingen. En model trænet på enkelte ledere kan have svært ved at vurdere nye talere.",
    "evidence": "Et preprint fra 2025 analyserer 1.795 regnskabssamtaler. Forfatterne finder information om realiseret volatilitet over 30 dage, mens kursretningen var svær at forudsige. Vægtreglen i eksemplet er en mulig anvendelse af prognosen.",
    "source": "Chen m.fl. · The Sound of Risk · preprint",
    "url": "https://arxiv.org/abs/2508.18653",
    "related": [
      "volatilitet",
      "volatilitetsstyring",
      "feature"
    ]
  },
  {
    "id": "formelsogning",
    "title": "Automatisk søgning efter supplerende signaler",
    "aliases": [
      "formelbaseret alfa",
      "AlphaGen",
      "formulaic alpha",
      "reinforcement learning",
      "symbolic alpha mining",
      "forstærkningslæring"
    ],
    "category": "Maskinlæring",
    "level": "Eksperimentel",
    "year": 2023,
    "summary": "En algoritme leder efter nye signalformler, der tilfører information til en eksisterende model.",
    "mechanism": "En agent sammensætter formler af historiske priser, volumen og matematiske operationer. Belønningen afhænger af, hvor meget en ny formel forbedrer den samlede model på valideringsdata. Frys derefter hele samlingen før den afsluttende test.",
    "example": "En model har en rangkorrelation på 0,04 med næste periodes afkast. Et nyt signal løfter den til 0,05. Bidraget er 0,01, selv om signalet har en højere korrelation alene.",
    "risk": "Tusindvis af forsøg kan få tilfældige mønstre til at se stabile ud. Gem en testperiode, som agenten aldrig får feedback fra.",
    "evidence": "Yu og kolleger præsenterede metoden på KDD i 2023. De rapporterer bedre simuleringer end deres sammenligningsmodeller. Valg af søgeområde og data kan påvirke, hvilke formler der vinder.",
    "source": "Yu m.fl. · Generating Synergistic Formulaic Alpha Collections via Reinforcement Learning · KDD 2023",
    "url": "https://arxiv.org/abs/2306.12964",
    "related": [
      "overfitting",
      "signal",
      "out-of-sample"
    ]
  },
  {
    "id": "kursgraf-cnn",
    "title": "Billedgenkendelse af kursmønstre",
    "aliases": [
      "kursgrafer",
      "billedanalyse",
      "CNN",
      "price chart patterns",
      "chart images",
      "computer vision",
      "candlestick"
    ],
    "category": "Maskinlæring",
    "level": "Under debat",
    "year": 2023,
    "summary": "Et neuralt netværk lærer mønstre direkte fra billeder af kurser og handelsvolumen.",
    "mechanism": "Tegn et standardiseret kursbillede for hvert aktiv med samme historiske vindue. Træn et foldningsnetværk til at forudsige retningen på næste periodes afkast. Rangér aktiver efter modellens score og sammenlign med en enkel momentumregel.",
    "example": "To aktier steg begge 5 % over 20 dage. Netværket giver dem scorer på 0,62 og 0,47, fordi udsving og handelsvolumen fulgte forskellige forløb. Forskellen er 0,15 på modellens skala.",
    "risk": "Akser, billedstørrelse og valget af dage kan præge resultatet. Fremtidige priser må aldrig bestemme billedets skala.",
    "evidence": "Jiang, Kelly og Xiu finder i The Journal of Finance fra 2023, at lærte billedmønstre indeholder information om efterfølgende afkast. Den praktiske værdi afhænger blandt andet af, hvor ofte rangeringen ændres.",
    "source": "Jiang, Kelly & Xiu · (Re-)Imag(in)ing Price Trends · The Journal of Finance",
    "url": "https://economics.yale.edu/research/re-imagining-price-trends",
    "related": [
      "momentum",
      "feature",
      "datalaekage"
    ]
  },
  {
    "id": "regnskabsaendringer",
    "title": "Ændringer i årsrapportens ordlyd",
    "aliases": [
      "ændringer i risikotekst",
      "lazy prices",
      "10-K",
      "tekstlig lighed",
      "textual similarity",
      "risk factors"
    ],
    "category": "Alternative data",
    "level": "Under debat",
    "year": 2018,
    "summary": "Strategien måler, hvor meget et selskab har ændret sin årsrapport i forhold til året før.",
    "mechanism": "Sammenlign ens afsnit i to efterfølgende årsrapporter. Rangér selskaberne efter tekstlig lighed, og undersøg om store omskrivninger af risikobeskrivelsen følges af svagere afkast end næsten uændrede tekster.",
    "example": "Ligheden mellem to års risikotekster falder fra 0,96 til 0,72 på en skala fra 0 til 1. Faldet på 0,24 gør selskabet til en kandidat til nærmere gennemgang.",
    "risk": "En ny regnskabsstandard kan ændre teksten i en hel branche. Brug den faktiske offentliggørelsesdato og sammenlign med lignende virksomheder.",
    "evidence": "I NBER-arbejdspapiret Lazy Prices fra 2018 finder Cohen og kolleger, at tekstændringer i amerikanske årsrapporter hænger sammen med efterfølgende driftsresultater og aktieafkast. Årsagen til omskrivningen varierer fra sag til sag.",
    "source": "Cohen, Malloy & Nguyen · Lazy Prices · NBER-arbejdspapir",
    "url": "https://www.nber.org/papers/w25084",
    "related": [
      "look-ahead",
      "kvalitet",
      "signal"
    ]
  },
  {
    "id": "patentmomentum",
    "title": "Momentum mellem teknologiske naboer",
    "aliases": [
      "teknologisk lighed",
      "patentnetværk",
      "technology links",
      "patent similarity",
      "technology momentum"
    ],
    "category": "Alternative data",
    "level": "Under debat",
    "year": 2017,
    "summary": "Afkastet hos virksomheder med beslægtet teknologi bruges som et muligt tidligt signal for et andet selskab.",
    "mechanism": "Opbyg et netværk ud fra de patentklasser, selskaberne arbejder inden for. Vægt naboernes seneste afkast efter deres teknologiske lighed med selskabet. Sammenlign signalet med almindeligt branchemomentum.",
    "example": "To naboer vægter 70 % og 30 % og har afkast på +8 % og −2 %. Det vægtede signal bliver 0,7 × 8 − 0,3 × 2 = 5 %.",
    "risk": "Patentdata kommer med forsinkelse. Hvis en test bruger en fremtidig patentklassifikation, kan virksomheder fejlagtigt fremstå beslægtede allerede i dag.",
    "evidence": "Lee og kolleger finder i et arbejdspapir fra Stanford fra 2017 en forsinket sammenhæng mellem afkast hos teknologisk beslægtede selskaber. Sammenhængen var især tydelig, hvor det også kunne være dyrt at udnytte prisforskelle.",
    "source": "Lee, Sun, Wang & Zhang · Technological Links and Predictable Returns · Stanford-arbejdspapir",
    "url": "https://www.gsb.stanford.edu/faculty-research/working-papers/technological-links-predictable-returns",
    "related": [
      "kundemomentum",
      "momentum",
      "look-ahead"
    ]
  },
  {
    "id": "salgsspor",
    "title": "Salgsestimater før kvartalsregnskabet",
    "aliases": [
      "butiksbesøg",
      "forbrugsdata",
      "nowcasting",
      "retail sales",
      "foot traffic",
      "earnings surprise"
    ],
    "category": "Alternative data",
    "level": "Under debat",
    "year": 2016,
    "summary": "En model bruger løbende forbrugsdata til at vurdere, om detailkæders salg vil afvige fra analytikernes forventninger.",
    "mechanism": "Kombinér aggregerede oplysninger om butiksbesøg og køb i en model for salgsvækst. Korrigér for sæson, nye butikker og ændringer i dækningen. Rangér selskaberne efter forskellen mellem modellens estimat og markedets forventning.",
    "example": "Et panel viser 9 % flere besøg end sidste år, men panelet er vokset 5 %. Efter korrektion er stigningen 1,09 / 1,05 − 1 ≈ 3,8 %. Modellen skal også tage højde for beløbet pr. besøg.",
    "risk": "En kunde kan besøge en butik uden at købe noget. Et skift fra fysiske butikker til netbutikker kan ændre forholdet mellem besøg og omsætning.",
    "evidence": "Et NBER-arbejdspapir fra 2016 kombinerer flere kilder, herunder data fra cirka 50 millioner mobile enheder. Forfatterne finder, at målinger i løbet af kvartalet bidrager til at forklare salgs- og indtjeningsoverraskelser.",
    "source": "Froot m.fl. · What Do Measures of Real-time Corporate Sales Tell Us about Earnings Surprises and Post-Announcement Returns? · NBER-arbejdspapir",
    "url": "https://www.nber.org/papers/w22366",
    "related": [
      "satellitdata",
      "feature",
      "look-ahead"
    ]
  },
  {
    "id": "soegeinteresse",
    "title": "Søgeinteresse som handelssignal",
    "aliases": [
      "investoropmærksomhed",
      "Google Trends",
      "search volume index",
      "SVI",
      "investor attention",
      "søgevolumen"
    ],
    "category": "Alternative data",
    "level": "Under debat",
    "year": 2011,
    "summary": "En pludselig stigning i søgninger på en aktie kan vise, at flere investorer er blevet opmærksomme på den.",
    "mechanism": "Sammenlign ugens søgeindeks for aktiens symbol med den typiske værdi i de foregående uger på samme skala. Test kortsigtet prisstigning og en mulig senere kursvending som to særskilte hypoteser.",
    "example": "Et søgeindeks stiger fra en median på 20 til 50. Interessen er 2,5 gange det sædvanlige niveau. Tallet fortæller ikke, hvor mange søgninger der blev foretaget.",
    "risk": "Et aktiesymbol kan også være et almindeligt ord. Google skalerer søgeindekset efter det valgte tidsrum, så særskilte udtræk kan være svære at sammenligne.",
    "evidence": "Da, Engelberg og Gao fandt i amerikanske aktier højere kurser i de første to uger efter stigende søgeinteresse og en senere vending. Søgeadfærd og handelsplatforme har ændret sig siden undersøgelsen.",
    "source": "Da, Engelberg & Gao · In Search of Attention · The Journal of Finance",
    "url": "https://onlinelibrary.wiley.com/doi/10.1111/j.1540-6261.2011.01679.x",
    "related": [
      "reversal",
      "sentiment",
      "signal"
    ]
  },
  {
    "id": "medarbejdertrivsel",
    "title": "Medarbejdertrivsel som kvalitetssignal",
    "aliases": [
      "arbejdsglæde",
      "employee satisfaction",
      "human capital",
      "intangible assets",
      "best places to work"
    ],
    "category": "Alternative data",
    "level": "Under debat",
    "year": 2011,
    "summary": "Strategien undersøger, om medarbejdernes vurdering af arbejdspladsen kan afsløre langsigtet værdi i en virksomhed.",
    "mechanism": "Sammensæt en portefølje af børsnoterede selskaber fra en offentliggjort trivselsmåling. Opdatér først ved næste offentliggørelse, og sammenlign med selskaber af tilsvarende størrelse i samme branche.",
    "example": "Porteføljen stiger 12 %, mens et branchetilpasset indeks stiger 9 %. Forskellen på 3 procentpoint kan undersøges videre med en faktormodel, der også tager højde for eksempelvis lønsomhed.",
    "risk": "Selskaber med høj indtjening kan lettere tilbyde gode arbejdsvilkår. Frivillig deltagelse i målingen kan også skævvride udvalget.",
    "evidence": "Edmans undersøger amerikanske arbejdspladslister i perioden 1984–2009. Porteføljen havde et højere historisk afkast end brancheindeksene. Analysen kan ikke alene afgøre, om bedre trivsel skabte merafkastet.",
    "source": "Edmans · Does the Stock Market Fully Value Intangibles? · Journal of Financial Economics",
    "url": "https://www.sciencedirect.com/science/article/pii/S0304405X11000869",
    "related": [
      "kvalitet",
      "alpha",
      "survivorship"
    ]
  },
  {
    "id": "covered-call",
    "title": "Dækket salg af købsoptioner",
    "aliases": [
      "covered call",
      "buy-write",
      "BXM",
      "call writing",
      "dækket call"
    ],
    "category": "Derivater",
    "level": "Veletableret",
    "year": 2021,
    "summary": "En aktie kombineres med en solgt købsoption, så en del af kursgevinsten byttes til en præmie.",
    "mechanism": "En investor ejer aktien og sælger en call på samme antal aktier. Ved udløb afgør aftalekursen, hvor stor en del af stigningen investoren beholder.",
    "example": "Aktien koster 100. En call med aftalekurs 105 giver 2 i præmie. Ved udløb i kurs 112 bliver gevinsten 5 + 2 = 7 pr. aktie før omkostninger.",
    "risk": "Falder aktien til 80, bliver tabet stadig 18. Præmien dækker kun de første to kurspoint.",
    "evidence": "Cboe sammenlignede bl.a. sit hypotetiske BXM-indeks med S&P 500 over 35 år. I stærke opgangsperioder løb aktieindekset ofte fra strategier med dækket optionssalg.",
    "source": "Moran · Cboes indeks for systematisk salg af optioner",
    "url": "https://www.cboe.com/insights/posts/benchmark-indices-series-income-generation-and-smoother-returns-with-cboes-bxm-bxmd-put-and-cmbo-indices/",
    "related": [
      "volatilitet",
      "drawdown",
      "omkostninger"
    ]
  },
  {
    "id": "cash-secured-put",
    "title": "Kontantdækket salg af salgsoptioner",
    "aliases": [
      "cash-secured put",
      "put-write",
      "PUT index",
      "kontantsikret put"
    ],
    "category": "Derivater",
    "level": "Veletableret",
    "year": 2021,
    "summary": "Strategien modtager en præmie og reserverer penge til et muligt køb til aftalekursen.",
    "mechanism": "Ved salg af en put kan sælgeren blive forpligtet til at købe det underliggende aktiv. Kontantreserven svarer til købsbeløbet ved fuld udnyttelse.",
    "example": "En put med aftalekurs 100 indbringer 3. Ved udløb i kurs 90 er tabet 100 − 90 − 3 = 7 pr. enhed før renter og omkostninger.",
    "risk": "Et brat fald kan koste mange måneders præmier. Kontantreserven dækker betalingsforpligtelsen, mens kursrisikoen består.",
    "evidence": "Cboes PUT-indeks kombinerer korte indeksputs med rentebærende sikkerhed. Den historiske sammenligning omfatter derfor både optionsresultatet og afkastet af sikkerheden.",
    "source": "Moran · Cboes indeks for systematisk salg af optioner",
    "url": "https://www.cboe.com/insights/posts/benchmark-indices-series-income-generation-and-smoother-returns-with-cboes-bxm-bxmd-put-and-cmbo-indices/",
    "related": [
      "expected-shortfall",
      "likviditet",
      "gearing"
    ]
  },
  {
    "id": "protective-put",
    "title": "Beskyttende salgsoption",
    "aliases": [
      "protective put",
      "married put",
      "porteføljeforsikring",
      "PPUT",
      "tail hedge"
    ],
    "category": "Derivater",
    "level": "Veletableret",
    "year": 2021,
    "summary": "En købt put lægger et gulv under værdien af en tilsvarende aktieposition ved udløb.",
    "mechanism": "En fast regel vælger løbetid og afstand fra markedskursen til aftalekursen. Beskyttelsen fornyes med jævne mellemrum, og hver ny præmie indgår i afkastet.",
    "example": "En aktie købes til 100 og en put med aftalekurs 95 til 2. Falder aktien til 75 ved udløb, betaler putten 20. Det samlede tab er 7 pr. aktie.",
    "risk": "Et indeks som afdækning kan udvikle sig anderledes end aktierne i porteføljen. Løbende præmier kan desuden blive dyre i rolige år.",
    "evidence": "Cboes PPUT-indeks køber hver måned puts med aftalekurs cirka 5 % under indeksniveauet. Cboe rapporterede mindre alvorlige historiske drawdowns i sin analyse af de afdækkede indeks.",
    "source": "Cboe · Hedging Downside Exposure with PPUT, CLL and CLLZ Indices",
    "url": "https://www.cboe.com/insights/posts/benchmark-indices-series-hedging-downside-exposure-with-pput-cll-and-cllz-indices/",
    "related": [
      "drawdown",
      "expected-shortfall",
      "beta"
    ]
  },
  {
    "id": "collar",
    "title": "Collar med gulv og loft",
    "aliases": [
      "protective collar",
      "optionskrave",
      "afdækning",
      "CLL",
      "costless collar"
    ],
    "category": "Derivater",
    "level": "Veletableret",
    "year": 2021,
    "summary": "En solgt call betaler helt eller delvist for en put, der beskytter en aktieposition mod kursfald.",
    "mechanism": "En enkel variant bruger samme udløbsdato for de to optioner. Den købte put sætter en nedre grænse for slutværdien, mens den solgte call sætter en øvre grænse.",
    "example": "Aktien står i 100. En put ved 95 koster 2, og en call ved 108 indbringer 2. Ved udløb i 85 er værdien 95. Ved udløb i 120 er værdien 108 før gebyrer.",
    "risk": "En nettopræmie på nul kan skjule en høj pris i form af mistet kursgevinst. Forskellige udløbsdatoer ændrer også beskyttelsen.",
    "evidence": "Cboes CLL-benchmark kombinerer en kvartalsvis put med månedlige calls. Det illustrerer, hvordan fornyelsesdatoer kan ændre resultatet i forhold til eksemplet med fælles udløb.",
    "source": "Cboe · Hedging Downside Exposure with PPUT, CLL and CLLZ Indices",
    "url": "https://www.cboe.com/insights/posts/benchmark-indices-series-hedging-downside-exposure-with-pput-cll-and-cllz-indices/",
    "related": [
      "drawdown",
      "volatilitet",
      "omkostninger"
    ]
  },
  {
    "id": "put-spread-collar",
    "title": "Collar med begrænset tabsdækning",
    "aliases": [
      "put spread collar",
      "zero-cost put spread collar",
      "CLLZ",
      "putspænd"
    ],
    "category": "Derivater",
    "level": "Veletableret",
    "year": 2021,
    "summary": "Strategien afdækker et afgrænset kursfald og lader porteføljen bære tabene under det beskyttede interval.",
    "mechanism": "En investor ejer aktien, køber en put og sælger en put med lavere aftalekurs. En solgt call finansierer resten af præmien og begrænser gevinsten ved kursstigninger.",
    "example": "Fra kurs 100 kombineres en købt put ved 95, en solgt put ved 85 og en solgt call ved 110. Ved udløb i 70 betaler de to puts netto 10. Tabet er 20 før præmier og gebyrer.",
    "risk": "Det maksimale beløb fra putspændet er forskellen mellem aftalekurserne. Under den nederste kurs slår yderligere fald fuldt igennem.",
    "evidence": "Cboe følger med CLLZ en månedlig konstruktion, der beskytter intervallet fra cirka 2,5 til 5 % under indekset. En solgt call skal dække prisen på spændet.",
    "source": "Cboe · Hedging Downside Exposure with PPUT, CLL and CLLZ Indices",
    "url": "https://www.cboe.com/insights/posts/benchmark-indices-series-hedging-downside-exposure-with-pput-cll-and-cllz-indices/",
    "related": [
      "expected-shortfall",
      "drawdown",
      "risikobudget"
    ]
  },
  {
    "id": "long-straddle",
    "title": "Købt straddle omkring regnskaber",
    "aliases": [
      "long straddle",
      "earnings volatility",
      "regnskabsvolatilitet",
      "volatility crush"
    ],
    "category": "Derivater",
    "level": "Under debat",
    "year": 2024,
    "summary": "Strategien tester, om kursudsvinget ved en begivenhed er stort nok til at betale for både en call og en put.",
    "mechanism": "Begge optioner har samme aftalekurs og udløbsdato. Ved udløb er værdien den absolutte afstand mellem kursen og aftalekursen. Før udløb spiller tidsværdi og forventet volatilitet også ind.",
    "example": "Aftalekursen er 100, og de to præmier er samlet 7. Udløb i 110 giver 10 − 7 = 3 i gevinst. Udløb i 96 giver 4 − 7 = −3.",
    "risk": "Efter et regnskab kan den implicitte volatilitet falde så hurtigt, at begge optioner tilsammen taber værdi trods et mærkbart kursudsving.",
    "evidence": "Selina Han beskriver i sin analyse af amerikanske optionshandler brugen af straddles i regnskabsuger og betydningen af faldende implicit volatilitet. Den måler investoradfærd frem for et stabilt merafkast.",
    "source": "Han · Understanding Retail Investors’ Trading Behavior in the U.S. Options Market",
    "url": "https://cdn.cboe.com/resources/government_relations/Understanding-Retail-Investors-Dynamic-Trading-Behavior-in-the-US-Options-Market_2024.pdf",
    "related": [
      "volatilitet",
      "omkostninger",
      "look-ahead"
    ]
  },
  {
    "id": "dispersion",
    "title": "Handel med spredning mellem aktier",
    "aliases": [
      "dispersion trading",
      "long dispersion",
      "korrelationshandel",
      "implied correlation"
    ],
    "category": "Derivater",
    "level": "Under debat",
    "year": 2022,
    "summary": "En kombination af aktieoptioner og indeksoptioner udnytter forskellen mellem enkeltaktiers udsving og indeksets udsving.",
    "mechanism": "En klassisk variant køber straddles på enkeltaktier og sælger straddles på indekset. Vægtene bestemmer, hvor følsomt resultatet er over for ændret korrelation og volatilitet.",
    "example": "I et ligeligt vægtet indeks stiger den ene aktie 8 %, mens den anden falder 8 %. Indekset står stille. Med aftalekurser ved startkursen er den vægtede indre værdi af aktiernes straddles ved udløb 8 % før præmier, mens indeksets er nul.",
    "risk": "I en krise kan korrelationen stige brat. Mange optionspositioner giver desuden betydelige handelsomkostninger og risiko ved justering af vægtene.",
    "evidence": "Cboes metodenotat beskriver, hvordan relative optionspriser bruges til at udlede implicit korrelation. Et niveau for implicit korrelation kan først vurderes som handelssignal efter en separat afkasttest.",
    "source": "Cboe · Implied Correlation Index White Paper",
    "url": "https://cdn.cboe.com/resources/indices/documents/Implied_Correlation-WhitePaper.pdf",
    "related": [
      "korrelation",
      "kovarians",
      "volatilitet"
    ]
  },
  {
    "id": "intradag-momentum",
    "title": "Momentum fra åbning til lukning",
    "aliases": [
      "intraday momentum",
      "første halve time",
      "last half hour",
      "dagshandel"
    ],
    "category": "Handel",
    "level": "Under debat",
    "year": 2018,
    "summary": "Afkastet fra gårsdagens lukning til en halv time efter åbning bruges som signal for dagens sidste halve time.",
    "mechanism": "Strategien måler først det tidlige markedsafkast inklusive nattens kursændring. En simpel test følger fortegnet i den sidste halve time og lukker positionen ved handelsdagens slutning.",
    "example": "Fra gårsdagens 100 til dagens 101 efter en halv time er signalet positivt. Stiger markedet fra 102 til 102,51 i sidste halve time, er testafkastet 0,5 % før handelsomkostninger.",
    "risk": "En beregning fra åbningskursen alene udelader nattens bevægelse. Spænd og prisændringer omkring lukkeauktionen kan også påvirke resultatet.",
    "evidence": "Gao og medforfattere fandt sammenhængen i højfrekvente data for en S&P 500-fond fra 1993 til 2013. Test i andre markeder og perioder kræver lokal handelstid og realistiske priser.",
    "source": "Gao, Han, Li & Zhou · Market Intraday Momentum",
    "url": "https://www.sciencedirect.com/science/article/pii/S0304405X18301351",
    "related": [
      "momentum",
      "slippage",
      "out-of-sample"
    ]
  },
  {
    "id": "samme-tidsrum",
    "title": "Gentagne afkast på samme klokkeslæt",
    "aliases": [
      "intraday seasonality",
      "same time momentum",
      "halvtimemønster",
      "intraday periodicity"
    ],
    "category": "Handel",
    "level": "Under debat",
    "year": 2010,
    "summary": "Aktier rangeres efter deres historiske afkast i præcis det tidsrum, der skal undersøges i dag.",
    "mechanism": "Opdel hver handelsdag i halve timer. For hvert interval sammenlignes aktiernes afkast i samme interval på tidligere handelsdage. Derefter måles forskellen mellem de højt og lavt rangerede grupper.",
    "example": "Fra 10.00 til 10.30 har gruppe A i snit givet 0,08 % og gruppe B −0,03 %. Det historiske spænd er 11 basispoint. Dagens afkast måles separat.",
    "risk": "Mange tidsintervaller gør det let at udvælge tilfældige mønstre. Forkortede handelsdage og skift i sommertid kan forskyde sammenligningen.",
    "evidence": "Heston og medforfattere fandt gentagelser i relative afkast med en hel handelsdags mellemrum. Mønstret var særlig tydeligt i første og sidste halve time.",
    "source": "Heston, Korajczyk & Sadka · Intraday Patterns in the Cross-Section of Stock Returns",
    "url": "https://www.kellogg.northwestern.edu/academics-research/research/detail/2010/intraday-patterns-in-the-cross-section-of-stock-returns/",
    "related": [
      "autokorrelation",
      "overfitting",
      "omkostninger"
    ]
  },
  {
    "id": "koeubalance",
    "title": "Retningssignal fra ordrebogen",
    "aliases": [
      "queue imbalance",
      "order book imbalance",
      "limit order book",
      "køubalance",
      "mikrostruktur"
    ],
    "category": "Handel",
    "level": "Eksperimentel",
    "year": 2015,
    "summary": "Forskellen mellem købs- og salgskøen ved de bedste priser bruges til at estimere retningen på næste ændring i midtprisen.",
    "mechanism": "Træk salgsmængden fra købsmængden, og dividér med summen. En model omsætter forholdstallet til en sandsynlighed, som kan testes mod efterfølgende ændringer i midtprisen.",
    "example": "Der ligger 900 enheder på bedste købspris og 300 på bedste salgspris. Ubalancen er (900 − 300) / (900 + 300) = 0,5. Det er en forklarende variabel, som kræver kalibrering.",
    "risk": "Ordrer kan forsvinde, før en handel gennemføres. Selv et korrekt bud på retningen kan være for lidt til at dække spændet.",
    "evidence": "Gould og Bonart analyserede ti likvide Nasdaq-aktier i et arbejdspapir. Klassifikationen blev især bedre for aktier, hvor det mindste tilladte kurstrin fyldte relativt meget.",
    "source": "Gould & Bonart · Queue Imbalance as a One-Tick-Ahead Price Predictor",
    "url": "https://arxiv.org/abs/1512.03492",
    "related": [
      "spread",
      "likviditet",
      "feature"
    ]
  },
  {
    "id": "lagerbaseret-market-making",
    "title": "Market making med positionsstyring",
    "aliases": [
      "Avellaneda Stoikov",
      "inventory skew",
      "likviditetsstillelse",
      "market maker"
    ],
    "category": "Handel",
    "level": "Under debat",
    "year": 2008,
    "summary": "En prisstiller flytter sine købs- og salgspriser efter størrelsen på sin eksisterende position.",
    "mechanism": "Modellen beregner en intern referencepris ud fra midtpris, position, volatilitet, tid og risikoaversion. En stor positiv position sænker referenceprisen, så et salg bliver mere sandsynligt.",
    "example": "Ved midtpris 100 forskyder en positiv position referenceprisen til 99,98. Med et samlet spænd på 0,06 bliver de beregnede priser 99,95 og 100,01.",
    "risk": "Hvis modparter reagerer hurtigere på nye oplysninger, kan den næste kursbevægelse koste mere end spændet. Modellen afhænger af antagelser om ordretilgang.",
    "evidence": "Avellaneda og Stoikov sammenlignede den positionsafhængige model med faste priser omkring midtprisen i simulationer. Resultaterne gælder de valgte antagelser om prisbevægelser og handler.",
    "source": "Avellaneda & Stoikov · High-Frequency Trading in a Limit Order Book",
    "url": "https://www.tandfonline.com/doi/full/10.1080/14697680701381228",
    "related": [
      "spread",
      "likviditet",
      "volatilitet"
    ]
  },
  {
    "id": "vwap-eksekvering",
    "title": "Volumenvægtet ordreudførelse",
    "aliases": [
      "VWAP execution",
      "volume weighted average price",
      "volumenprofil",
      "VWAP-algoritme"
    ],
    "category": "Handel",
    "level": "Veletableret",
    "year": 2015,
    "summary": "En stor ordre deles efter markedets forventede handelsvolumen med den volumenvægtede gennemsnitskurs som målestok.",
    "mechanism": "Den planlagte andel i hvert tidsrum følger en estimeret volumenprofil. En dynamisk variant justerer de resterende delordrer, efterhånden som dagens faktiske omsætning bliver kendt.",
    "example": "En ordre på 10.000 aktier fordeles over tre intervaller med forventede volumenandele på 20, 50 og 30 %. Planen bliver 2.000, 5.000 og 3.000 aktier.",
    "risk": "Dagens samlede volumen kendes først bagefter. En backtest med facit som input undervurderer typisk afvigelsen fra målet.",
    "evidence": "Busseti og Boyd simulerede ordrer på historiske NYSE-data. Deres dynamiske løsning mindskede afvigelsen fra VWAP målt ved RMSE sammenlignet med en statisk plan.",
    "source": "Busseti & Boyd · Volume Weighted Average Price Optimal Execution",
    "url": "https://arxiv.org/abs/1509.08503",
    "related": [
      "slippage",
      "likviditet",
      "look-ahead"
    ]
  },
  {
    "id": "twap-eksekvering",
    "title": "Tidsvægtet ordreudførelse",
    "aliases": [
      "TWAP execution",
      "time weighted average price",
      "tidsopdelt handel",
      "TWAP-algoritme"
    ],
    "category": "Handel",
    "level": "Veletableret",
    "year": 2022,
    "summary": "En ordre planlægges i lige store portioner med faste tidsintervaller.",
    "mechanism": "Vælg en samlet tidshorisont og et antal intervaller. Mål den opnåede gennemsnitskurs mod et tidsvægtet prisgennemsnit, og medregn eventuelle rester, der stadig mangler at blive handlet.",
    "example": "En ordre på 12.000 aktier over en time kan deles i 12 portioner à 1.000 aktier med fem minutters mellemrum. Hvis to portioner udebliver, mangler 2.000 aktier.",
    "risk": "En lige stor portion kan fylde meget i et stille marked. Et fast mønster kan også gøre ordren forudsigelig.",
    "evidence": "De Meer Pardo og medforfattere anvendte en tidsopdelt plan som reference i en simulering af limitordrer. Arbejdspapiret beskriver, hvordan antagelser om udførelse ændrer sammenligningen.",
    "source": "De Meer Pardo, Auth & Dascalu · A Modular Framework for Reinforcement Learning Optimal Execution",
    "url": "https://arxiv.org/abs/2208.06244",
    "related": [
      "slippage",
      "omkostninger",
      "likviditet"
    ]
  },
  {
    "id": "almgren-chriss",
    "title": "Ordreudførelse med prisrisiko",
    "aliases": [
      "Almgren-Chriss",
      "optimal execution",
      "implementation shortfall",
      "markedspåvirkning",
      "optimal liquidation"
    ],
    "category": "Handel",
    "level": "Veletableret",
    "year": 2001,
    "summary": "Modellen afvejer omkostningen ved at handle hurtigt mod risikoen ved at vente.",
    "mechanism": "En stor ordre fordeles frem mod en slutfrist. Modellen anslår, hvordan forskellige handelsforløb påvirker både den forventede omkostning og usikkerheden på slutresultatet.",
    "example": "Ved salg af 10.000 aktier over to perioder efterlader en fordeling på 7.000 og 3.000 færre aktier udsat for næste kursændring end 5.000 og 5.000. Første handel kan til gengæld presse kursen mere.",
    "risk": "Hvis likviditeten pludselig forsvinder, kan sammenhængen mellem ordrestørrelse og prispåvirkning afvige kraftigt fra modellen.",
    "evidence": "Almgren og Chriss udledte en kurve over de laveste forventede handelsomkostninger ved forskellige risikoniveauer i en lineær model. Den konkrete plan afhænger af de estimerede parametre.",
    "source": "Almgren & Chriss · Optimal Execution of Portfolio Transactions",
    "url": "https://doi.org/10.21314/JOR.2001.041",
    "related": [
      "slippage",
      "volatilitet",
      "risikobudget"
    ]
  },
  {
    "id": "call",
    "title": "Calloption",
    "aliases": [
      "call option",
      "købsoption",
      "call",
      "strike",
      "udnyttelseskurs"
    ],
    "category": "Derivater",
    "summary": "En call giver køberen ret til at købe det underliggende aktiv til en aftalt kurs.",
    "mechanism": "Ved udløb er værdien pr. enhed den positive del af markedskursen minus udnyttelseskursen. Træk den betalte præmie fra for at finde nettoresultatet før gebyrer.",
    "example": "En call med udnyttelseskurs 100 koster 4. Ved udløb i kurs 111 er værdien 11 og resultatet 7 pr. enhed.",
    "risk": "En moderat kursstigning kan være for lille til at dække præmien.",
    "source": "Options Industry Council · Options Basics",
    "url": "https://www.optionseducation.org/optionsoverview/options-basics",
    "related": [
      "put",
      "indre-vaerdi",
      "delta"
    ]
  },
  {
    "id": "put",
    "title": "Putoption",
    "aliases": [
      "put option",
      "salgsoption",
      "put",
      "kursbeskyttelse"
    ],
    "category": "Derivater",
    "summary": "En put giver køberen ret til at sælge det underliggende aktiv til en aftalt kurs.",
    "mechanism": "Ved udløb er værdien pr. enhed den positive del af udnyttelseskursen minus markedskursen. En put kan derfor begrænse kurstabet på en tilsvarende aktiepost.",
    "example": "En put med udnyttelseskurs 95 koster 3. Ved udløb i kurs 82 er værdien 13 og resultatet 10 pr. enhed før gebyrer.",
    "risk": "Beskyttelsen udløber, og præmien kan blive en stor løbende omkostning.",
    "source": "Options Industry Council · Options Basics",
    "url": "https://www.optionseducation.org/optionsoverview/options-basics",
    "related": [
      "call",
      "tidsvaerdi",
      "delta"
    ]
  },
  {
    "id": "indre-vaerdi",
    "title": "En options indre værdi",
    "aliases": [
      "intrinsic value",
      "realværdi",
      "in the money",
      "ITM"
    ],
    "category": "Derivater",
    "summary": "Indre værdi er den positive kursforskel, som en option giver ret til ved udnyttelse.",
    "mechanism": "For en call beregnes maksimum af nul og kurs minus udnyttelseskurs. For en put vendes forskellen om.",
    "example": "Ved aktiekurs 88 og udnyttelseskurs 90 er en puts indre værdi 2. Den tilsvarende call har indre værdi 0.",
    "risk": "En option med nul i indre værdi kan stadig koste penge, fordi der er tid til kursændringer.",
    "source": "Options Industry Council · Options Pricing",
    "url": "https://www.optionseducation.org/optionsoverview/options-pricing",
    "related": [
      "tidsvaerdi",
      "call",
      "put"
    ]
  },
  {
    "id": "tidsvaerdi",
    "title": "En options tidsværdi",
    "aliases": [
      "time value",
      "extrinsic value",
      "optionspræmie"
    ],
    "category": "Derivater",
    "summary": "Tidsværdien er den del af præmien, der ligger ud over optionens indre værdi.",
    "mechanism": "Træk den indre værdi fra markedspræmien. Resten afhænger blandt andet af løbetid, forventede udsving, renter og udbytte.",
    "example": "En call koster 8, mens aktien står 5 over udnyttelseskursen. Tidsværdien er 3.",
    "risk": "Tidsværdien kan vokse trods kortere restløbetid, hvis den implicitte volatilitet stiger nok.",
    "source": "Options Industry Council · Options Pricing",
    "url": "https://www.optionseducation.org/optionsoverview/options-pricing",
    "related": [
      "indre-vaerdi",
      "theta",
      "implicit-volatilitet"
    ]
  },
  {
    "id": "implicit-volatilitet",
    "title": "Implicit volatilitet",
    "aliases": [
      "implied volatility",
      "IV",
      "optionsvolatilitet",
      "implicit vol"
    ],
    "category": "Derivater",
    "summary": "Implicit volatilitet er den volatilitet, der får en prismodel til at ramme optionens markedspris.",
    "mechanism": "Fasthold kurs, udnyttelseskurs, løbetid, rente og udbytte. Justér modellens volatilitet, indtil den beregnede præmie svarer til den observerede.",
    "example": "Modellen giver en præmie på 4 ved 20 % volatilitet og 5 ved 25 %. En markedspræmie på 5 svarer her til 25 % implicit volatilitet.",
    "risk": "Forskellige udløb og udnyttelseskurser kan give vidt forskellige tal for samme aktie.",
    "source": "Options Industry Council · Understanding Options Greeks",
    "url": "https://www.optionseducation.org/advancedconcepts/understanding-options-greeks",
    "related": [
      "vega",
      "volatilitet",
      "tidsvaerdi"
    ]
  },
  {
    "id": "delta",
    "title": "Delta",
    "aliases": [
      "option delta",
      "optionsfølsomhed",
      "deltahedging",
      "delta hedging"
    ],
    "category": "Derivater",
    "summary": "Delta angiver, hvor meget optionsprisen omtrent ændrer sig, når det underliggende aktiv stiger én kursenhed.",
    "mechanism": "Gang delta med den lille kursændring, mens de øvrige prisfaktorer holdes faste. En købt put har typisk negativt delta.",
    "example": "Med delta −0,35 og en kursstigning på 2 falder putprisen omtrent 0,70 pr. enhed.",
    "risk": "Delta flytter sig med kursen. Ved store bevægelser kan en lineær beregning ramme skævt.",
    "source": "Options Industry Council · Delta",
    "url": "https://www.optionseducation.org/advancedconcepts/delta",
    "related": [
      "gamma",
      "call",
      "put"
    ]
  },
  {
    "id": "gamma",
    "title": "Gamma",
    "aliases": [
      "option gamma",
      "deltakrumning",
      "gamma exposure"
    ],
    "category": "Derivater",
    "summary": "Gamma måler, hvor hurtigt delta ændres med kursen på det underliggende aktiv.",
    "mechanism": "For en lille kursbevægelse er ændringen i delta omtrent gamma gange kursændringen, alt andet lige.",
    "example": "Delta er 0,45 og gamma er 0,04. En kursstigning på 2 giver et anslået nyt delta på 0,53.",
    "risk": "Tæt på udløb kan gamma være høj omkring udnyttelseskursen, så en afdækning hurtigt bliver upræcis.",
    "source": "Options Industry Council · Gamma",
    "url": "https://www.optionseducation.org/advancedconcepts/gamma",
    "related": [
      "delta",
      "theta"
    ]
  },
  {
    "id": "theta",
    "title": "Theta",
    "aliases": [
      "time decay",
      "option theta",
      "tidsforfald"
    ],
    "category": "Derivater",
    "summary": "Theta måler, hvor meget tidens gang isoleret set ændrer optionsprisen.",
    "mechanism": "Daglig theta viser den lokale prisændring, når én dag går, og de andre modelinput holdes faste.",
    "example": "Med daglig theta −0,06 falder en modelpris på 2,40 til cirka 2,34 efter en dag.",
    "risk": "Tidsforfaldet skifter hastighed. Dagens theta kan derfor sjældent ganges direkte op til en måned.",
    "source": "Options Industry Council · Theta",
    "url": "https://www.optionseducation.org/advancedconcepts/theta",
    "related": [
      "tidsvaerdi",
      "gamma"
    ]
  },
  {
    "id": "vega",
    "title": "Vega",
    "aliases": [
      "option vega",
      "volatilitetsfølsomhed",
      "volatility sensitivity"
    ],
    "category": "Derivater",
    "summary": "Vega måler, hvor følsom en optionspris er over for ændringer i implicit volatilitet.",
    "mechanism": "Når vega opgives pr. procentpoint, ganges den med ændringen i implicit volatilitet målt i procentpoint.",
    "example": "Stiger volatiliteten fra 18 % til 21 %, giver vega 0,12 en anslået prisstigning på 0,36 pr. enhed, alt andet lige.",
    "risk": "Forveksling af procent og procentpoint kan give en stor regnefejl. Kontrollér enheden i datakilden.",
    "source": "Options Industry Council · Vega",
    "url": "https://www.optionseducation.org/advancedconcepts/vega",
    "related": [
      "implicit-volatilitet",
      "delta"
    ]
  },
  {
    "id": "rho",
    "title": "Rho",
    "aliases": [
      "option rho",
      "rentefølsomhed for optioner",
      "interest rate sensitivity"
    ],
    "category": "Derivater",
    "summary": "Rho viser, hvordan en ændring i den risikofrie rente påvirker en options modelpris.",
    "mechanism": "I den almindelige notation viser rho prisændringen ved en rentestigning på ét procentpoint, alt andet lige.",
    "example": "Med rho 0,20 og en rentestigning fra 3,00 % til 3,50 % stiger modelprisen omtrent 0,10.",
    "risk": "En enkelt renteændring kan beskrive risikoen dårligt, hvis korte og lange renter bevæger sig forskelligt.",
    "source": "Options Industry Council · Rho",
    "url": "https://www.optionseducation.org/advancedconcepts/rho",
    "related": [
      "delta",
      "modificeret-varighed"
    ]
  },
  {
    "id": "future",
    "title": "Futureskontrakt",
    "aliases": [
      "futures contract",
      "future",
      "standardiseret terminskontrakt",
      "kontraktstørrelse"
    ],
    "category": "Derivater",
    "summary": "En future er en standardiseret børsaftale om køb eller salg med afregning på et senere tidspunkt.",
    "mechanism": "Børsen specificerer størrelse, udløb og afregningsform. For en lineær kontrakt er eksponeringen kursen ganget med kontraktstørrelsen.",
    "example": "En kontrakt på 100 enheder til kurs 75 har en nominel værdi på 7.500. En kursændring på 1 flytter værdien med 100.",
    "risk": "Nogle kontrakter kræver fysisk levering. Udløbsdato og afregningsvilkår påvirker derfor simuleringen.",
    "source": "CME Group · Definition of a Futures Contract",
    "url": "https://www.cmegroup.com/education/courses/introduction-to-futures/definition-of-a-futures-contract",
    "related": [
      "tick",
      "futures-margin",
      "contango"
    ]
  },
  {
    "id": "tick",
    "title": "Tickstørrelse",
    "aliases": [
      "tick size",
      "tick value",
      "mindste kurstrin",
      "tickværdi"
    ],
    "category": "Derivater",
    "summary": "Et tick er det mindste tilladte kurstrin for et instrument på en bestemt handelsplads.",
    "mechanism": "For en lineær future er tickværdien lig kurstrinnet gange kontraktens multiplikator.",
    "example": "Et kurstrin på 0,25 og en multiplikator på 50 giver 12,50 pr. tick. Fire ticks svarer til 50 pr. kontrakt.",
    "risk": "Ens kurstrin kan have vidt forskellig økonomisk værdi på tværs af kontrakter.",
    "source": "CME Group · Calculating Futures Contract Profit or Loss",
    "url": "https://www.cmegroup.com/education/courses/introduction-to-futures/calculating-futures-contract-profit-or-loss",
    "related": [
      "future",
      "spread"
    ]
  },
  {
    "id": "futures-margin",
    "title": "Sikkerhedsstillelse på futures",
    "aliases": [
      "initial margin",
      "maintenance margin",
      "marginkrav",
      "margin call"
    ],
    "category": "Derivater",
    "summary": "Margin er den sikkerhed, som kræves for at åbne og opretholde en futuresposition.",
    "mechanism": "Åbningskravet gælder ved etablering. Falder kontoværdien under vedligeholdelseskravet, kan der kræves ekstra sikkerhed.",
    "example": "Ved et åbningskrav på 10.000 og et vedligeholdelseskrav på 8.000 kan en saldo på 7.500 kræve en indbetaling på 2.500 for at nå 10.000 igen.",
    "risk": "Tab kan overstige den oprindelige sikkerhed, og kravene kan stige, når markedet bliver uroligt.",
    "source": "CME Group · Performance Bonds and Margins",
    "url": "https://www.cmegroup.com/solutions/risk-management/performance-bonds-margins/faq-performance-bonds-margins.html",
    "related": [
      "future",
      "gearing",
      "likviditet"
    ]
  },
  {
    "id": "contango",
    "title": "Contango",
    "aliases": [
      "upward sloping futures curve",
      "stigende terminskurve",
      "futureskurve"
    ],
    "category": "Derivater",
    "summary": "Ved contango ligger futuresprisen over spotprisen for det samme aktiv.",
    "mechanism": "Sammenlign samme kvalitet og leveringssted. Lageromkostninger og finansiering kan løfte prisen for levering senere.",
    "example": "Spotprisen er 70, og en tremånedersfuture koster 72. Forskellen er 2 pr. enhed.",
    "risk": "Et pristillæg på 2 kan skyldes opbevaring og finansiering. Brug af dette tillæg som en ren kursprognose overser de omkostninger.",
    "source": "CME Group · Contango and Backwardation",
    "url": "https://www.cmegroup.com/education/courses/introduction-to-ferrous-metals/what-is-contango-and-backwardation",
    "related": [
      "backwardation",
      "future",
      "carry"
    ]
  },
  {
    "id": "backwardation",
    "title": "Backwardation",
    "aliases": [
      "inverted futures curve",
      "faldende terminskurve",
      "omvendt terminskurve"
    ],
    "category": "Derivater",
    "summary": "Ved backwardation ligger futuresprisen under spotprisen for det samme aktiv.",
    "mechanism": "En knap råvare kan være særlig værdifuld at have på lager i dag. Fordelen ved øjeblikkelig adgang kan overstige lager- og renteomkostninger.",
    "example": "Spotprisen er 85, og prisen for levering om to måneder er 81. Fremtidig levering handles med en rabat på 4.",
    "risk": "Kurven kan vende hurtigt, og ændringer i selve råvareprisen kan dominere effekten af kurvens form.",
    "source": "CME Group · Contango and Backwardation",
    "url": "https://www.cmegroup.com/education/courses/introduction-to-ferrous-metals/what-is-contango-and-backwardation",
    "related": [
      "contango",
      "carry",
      "future"
    ]
  },
  {
    "id": "markedsordre",
    "title": "Markedsordre",
    "aliases": [
      "market order",
      "handel til markedskurs"
    ],
    "category": "Handel",
    "summary": "En markedsordre søger omgående handel til de bedste tilgængelige priser.",
    "mechanism": "En købsordre bruger først de billigste salgsordrer og kan fortsætte gennem flere prisniveauer.",
    "example": "Der er 40 aktier til 100 og 60 til 101. En markedsordre på 100 aktier giver en gennemsnitspris på 100,60, hvis ordrebogen står stille.",
    "risk": "Sidste handlede pris kan afvige fra den pris, som hele ordren opnår.",
    "source": "SEC · Types of Orders",
    "url": "https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders",
    "related": [
      "limitordre",
      "slippage",
      "likviditet"
    ]
  },
  {
    "id": "limitordre",
    "title": "Limitordre",
    "aliases": [
      "limit order",
      "limiteret ordre",
      "prisgrænse"
    ],
    "category": "Handel",
    "summary": "En limitordre fastsætter den højeste accepterede købspris eller den laveste accepterede salgspris.",
    "mechanism": "En købsordre kan udføres til grænsen eller billigere, hvis der findes tilstrækkelige modordrer.",
    "example": "En købsgrænse på 50 giver ingen handel, så længe den billigste sælger kræver 50,10. Ved 49,95 kan ordren udføres helt eller delvist.",
    "risk": "En historisk kurs, der rammer grænsen, beviser ikke, at ordren nåede frem i køen.",
    "source": "SEC · Types of Orders",
    "url": "https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders",
    "related": [
      "markedsordre",
      "stop-limit",
      "spread"
    ]
  },
  {
    "id": "stopordre",
    "title": "Stopordre",
    "aliases": [
      "stop order",
      "stop loss",
      "stop-loss-ordre",
      "stopkurs"
    ],
    "category": "Handel",
    "summary": "En almindelig stopordre bliver til en markedsordre, når udløsningsbetingelsen er opfyldt.",
    "mechanism": "Ved et salgsstop udløser en bevægelse ned til eller under stopkursen en ordre på salg til markedspris.",
    "example": "En aktie lukker i 102 og åbner i 94. Et salgsstop på 98 kan derfor ende med en handel omkring 94.",
    "risk": "Prisgab og tynde ordrebøger kan øge tabet ud over det planlagte niveau.",
    "source": "SEC · Stop, Stop-Limit, and Trailing Stop Orders",
    "url": "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-15",
    "related": [
      "stop-limit",
      "markedsordre",
      "slippage"
    ]
  },
  {
    "id": "stop-limit",
    "title": "Stop-limitordre",
    "aliases": [
      "stop limit order",
      "stop-limit order",
      "stop med limit"
    ],
    "category": "Handel",
    "summary": "En stop-limitordre aktiverer en limitordre, når stopbetingelsen er opfyldt.",
    "mechanism": "Stopkursen styrer aktiveringen. Prisgrænsen styrer derefter, hvilke priser ordren accepterer.",
    "example": "Med salgsstop 98 og nedre prisgrænse 97 aktiveres ordren ved et fald til 94. Den kan først blive udført, når der er købere til mindst 97.",
    "risk": "Et vedvarende fald under grænsen kan efterlade hele positionen åben.",
    "source": "SEC · Stop, Stop-Limit, and Trailing Stop Orders",
    "url": "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-15",
    "related": [
      "stopordre",
      "limitordre"
    ]
  },
  {
    "id": "effektiv-rente",
    "title": "Effektiv rente til udløb",
    "aliases": [
      "yield to maturity",
      "YTM",
      "udløbsrente",
      "obligationsrente"
    ],
    "category": "Obligationer",
    "summary": "Den effektive rente er den diskonteringsrente, der får nutidsværdien af obligationens aftalte betalinger til at svare til prisen.",
    "mechanism": "Diskontér kuponer og indfrielsesbeløb til handelsdagen. Find den rente, der får summen til at matche købsprisen inklusive vedhængende renter.",
    "example": "En nulkuponobligation koster 95 og indfries til 100 om ét år. Den effektive rente er 100 / 95 − 1, cirka 5,26 %.",
    "risk": "Misligholdelse, førtidig indfrielse og geninvestering til andre renter kan ændre det realiserede afkast.",
    "source": "FINRA · Understanding Bond Yield and Return",
    "url": "https://www.finra.org/investors/insights/bond-yield-return",
    "related": [
      "direkte-rente",
      "modificeret-varighed"
    ]
  },
  {
    "id": "direkte-rente",
    "title": "Direkte rente",
    "aliases": [
      "current yield",
      "kuponafkast",
      "løbende obligationsrente"
    ],
    "category": "Obligationer",
    "summary": "Den direkte rente angiver årets kuponbetaling i forhold til obligationens aktuelle pris.",
    "mechanism": "Dividér den årlige kupon i kroner med markedsprisen i kroner, og gang med 100 for at få procent.",
    "example": "En årlig kupon på 4 kr. og en pris på 80 kr. giver en direkte rente på 5 %.",
    "risk": "Kursgevinsten eller kurstabet frem mod indfrielsen mangler i målet.",
    "source": "FINRA · Understanding Bond Yield and Return",
    "url": "https://www.finra.org/investors/insights/bond-yield-return",
    "related": [
      "effektiv-rente",
      "simpelt-afkast"
    ]
  },
  {
    "id": "modificeret-varighed",
    "title": "Modificeret varighed",
    "aliases": [
      "modified duration",
      "duration",
      "rentefølsomhed",
      "obligationsrisiko"
    ],
    "category": "Obligationer",
    "summary": "Modificeret varighed måler en obligations omtrentlige procentvise prisfølsomhed over for renteændringer.",
    "mechanism": "Gang den negative modificerede varighed med renteændringen skrevet som decimaltal for at anslå den relative prisændring.",
    "example": "En varighed på 6 og en rentestigning på 0,5 procentpoint giver cirka −6 × 0,005 = −3 % i kursændring.",
    "risk": "Ved store renteændringer får krumningen i sammenhængen mellem kurs og rente større betydning.",
    "source": "FINRA · Bond Duration and Interest Rate Changes",
    "url": "https://www.finra.org/investors/insights/bonds-interest-rate-changes-duration",
    "related": [
      "effektiv-rente",
      "rho"
    ]
  },
  {
    "id": "simpelt-afkast",
    "title": "Simpelt afkast",
    "aliases": [
      "simple return",
      "holding period return",
      "periodens afkast"
    ],
    "category": "Portefølje",
    "summary": "Simpelt afkast viser gevinst eller tab i forhold til den investerede startværdi.",
    "mechanism": "Læg periodens udlodninger til slutkursen, træk startkursen fra og dividér med startkursen.",
    "example": "En aktie købt til 100 slutter i 103 og har udbetalt 2 i udbytte. Afkastet er 5 %.",
    "risk": "Bruger du en udbyttejusteret kurs og lægger udbyttet til igen, tæller du samme betaling to gange.",
    "source": "Eric Zivot · Asset Return Calculations",
    "url": "https://bookdown.org/compfinezbook/introcompfinr/AssetReturnCalculations.html",
    "related": [
      "logafkast",
      "geometrisk-afkast"
    ]
  },
  {
    "id": "logafkast",
    "title": "Logaritmisk afkast",
    "aliases": [
      "log return",
      "logafkast",
      "continuously compounded return"
    ],
    "category": "Portefølje",
    "summary": "Logafkast er den naturlige logaritme til forholdet mellem slutværdi og startværdi.",
    "mechanism": "Brug en positiv værdimåling med geninvesterede udlodninger. Logafkast kan lægges sammen over på hinanden følgende perioder.",
    "example": "En stigning fra 100 til 110 giver ln(1,10) ≈ 0,0953. Et efterfølgende fald tilbage til 100 giver −0,0953.",
    "risk": "En vægtet sum af aktivers logafkast giver generelt et andet tal end porteføljens faktiske logafkast.",
    "source": "Eric Zivot · Asset Return Calculations",
    "url": "https://bookdown.org/compfinezbook/introcompfinr/AssetReturnCalculations.html",
    "related": [
      "simpelt-afkast",
      "differens"
    ]
  },
  {
    "id": "geometrisk-afkast",
    "title": "Geometrisk gennemsnitsafkast",
    "aliases": [
      "geometric mean return",
      "CAGR",
      "sammensat afkast",
      "årlig vækstrate"
    ],
    "category": "Portefølje",
    "summary": "Det geometriske gennemsnit er den konstante vækstrate pr. periode, som giver samme slutværdi som de faktiske afkast.",
    "mechanism": "Gang alle vækstfaktorerne 1 + afkast sammen, tag roden svarende til antallet af lige lange perioder og træk 1 fra.",
    "example": "To år med +20 % og −20 % giver en samlet vækstfaktor på 0,96. Det svarer til cirka −2,02 % om året.",
    "risk": "Gennemsnittet skjuler rækkefølgen af tab og gevinster og dermed størrelsen af fald undervejs.",
    "source": "Eric Zivot · Asset Return Calculations",
    "url": "https://bookdown.org/compfinezbook/introcompfinr/AssetReturnCalculations.html",
    "related": [
      "simpelt-afkast",
      "drawdown"
    ]
  },
  {
    "id": "aktivt-afkast",
    "title": "Aktivt afkast",
    "aliases": [
      "active return",
      "benchmark relative return",
      "relativt afkast",
      "merafkast mod benchmark"
    ],
    "category": "Portefølje",
    "summary": "Aktivt afkast er forskellen mellem porteføljens og et sammenligningsindeks’ afkast i samme periode.",
    "mechanism": "Træk indeksets afkast fra porteføljens. Brug samme valuta, tidsafgrænsning og behandling af udbytter.",
    "example": "Taber porteføljen 3 %, mens indekset taber 5 %, er det aktive afkast +2 procentpoint.",
    "risk": "Et dårligt valgt indeks kan få markedsrisiko til at ligne forvalterdygtighed.",
    "source": "CFA Institute · The Sharpe Ratio and the Information Ratio",
    "url": "https://rpc.cfainstitute.org/-/media/documents/code/gips/sharpe-ratio-and-the-information-ratio.pdf#page=2",
    "related": [
      "tracking-error",
      "informationsratio",
      "alpha"
    ]
  },
  {
    "id": "tracking-error",
    "title": "Tracking error",
    "aliases": [
      "active risk",
      "tracking risk",
      "aktiv risiko",
      "sporingsfejl"
    ],
    "category": "Portefølje",
    "summary": "Tracking error måler, hvor meget det aktive afkast svinger omkring sit gennemsnit.",
    "mechanism": "Beregn porteføljens afkast minus indeksets i hver periode og tag standardafvigelsen af forskellene.",
    "example": "Tre måneders aktive afkast på −1, 0 og +1 procentpoint giver en stikprøvestandardafvigelse på 1 procentpoint.",
    "risk": "En konstant underperformance kan give en tracking error på nul. Kontrollér derfor også niveauet af det aktive afkast.",
    "source": "CFA Institute · The Sharpe Ratio and the Information Ratio",
    "url": "https://rpc.cfainstitute.org/-/media/documents/code/gips/sharpe-ratio-and-the-information-ratio.pdf#page=2",
    "related": [
      "aktivt-afkast",
      "informationsratio",
      "volatilitet"
    ]
  },
  {
    "id": "informationsratio",
    "title": "Informationsratio",
    "aliases": [
      "information ratio",
      "IR",
      "informationsrate",
      "aktivt afkast pr. risikoenhed"
    ],
    "category": "Portefølje",
    "summary": "Informationsratioen måler gennemsnitligt aktivt afkast pr. enhed tracking error.",
    "mechanism": "Dividér det gennemsnitlige aktive afkast med standardafvigelsen af det aktive afkast. Brug samme tidsskala i begge led.",
    "example": "Et gennemsnitligt årligt aktivt afkast på 2 procentpoint og en årlig tracking error på 4 procentpoint giver 0,50.",
    "risk": "En meget lille nævner gør målet ustabilt. Ved nul tracking error er forholdet udefineret.",
    "source": "CFA Institute · The Sharpe Ratio and the Information Ratio",
    "url": "https://rpc.cfainstitute.org/-/media/documents/code/gips/sharpe-ratio-and-the-information-ratio.pdf#page=2",
    "related": [
      "tracking-error",
      "aktivt-afkast",
      "sharpe"
    ]
  },
  {
    "id": "stationaritet",
    "title": "Stationaritet",
    "aliases": [
      "stationarity",
      "weak stationarity",
      "svag stationaritet",
      "stationær tidsserie"
    ],
    "category": "Tidsserier",
    "summary": "Ved svag stationaritet er middelværdi og varians stabile, og kovariansen afhænger kun af tidsafstanden.",
    "mechanism": "Sammenlign niveau, spredning og sammenhæng på tværs af lige lange perioder. Systematiske ændringer udfordrer antagelsen om stabilitet.",
    "example": "En kurs, der vokser med 2 hver uge plus stabil støj, har et stigende forventet niveau. Ugeændringerne kan godt være stationære.",
    "risk": "En kort rolig periode kan skjule strukturelle skift i en længere serie.",
    "source": "Hyndman og Athanasopoulos · ARIMA models",
    "url": "https://otexts.com/fpp3/arima.html",
    "related": [
      "differens",
      "autokorrelation",
      "cointegration"
    ]
  },
  {
    "id": "differens",
    "title": "Differensdannelse",
    "aliases": [
      "differencing",
      "first difference",
      "første differens",
      "ændring i tidsserie"
    ],
    "category": "Tidsserier",
    "summary": "Første differens angiver ændringen fra den forrige observation til den nuværende.",
    "mechanism": "Beregn Δxₜ = xₜ − xₜ₋₁. Ved sæsondifferenser sammenlignes med observationen en hel sæson tidligere.",
    "example": "Kurserne 98, 101 og 99 giver differenserne +3 og −2. Anvendes samme regneregel på logkurser, fås logafkast.",
    "risk": "Unødvendig differensdannelse kan skabe kunstig afhængighed mellem observationer.",
    "source": "Hyndman og Athanasopoulos · ARIMA models",
    "url": "https://otexts.com/fpp3/arima.html",
    "related": [
      "stationaritet",
      "logafkast",
      "saeson"
    ]
  },
  {
    "id": "saeson",
    "title": "Sæsonvariation",
    "aliases": [
      "seasonality",
      "sæsonmønster",
      "kalendereffekt",
      "seasonal component"
    ],
    "category": "Tidsserier",
    "summary": "Sæsonvariation er et tilbagevendende mønster med en kendt kalenderrytme.",
    "mechanism": "Sammenlign tilsvarende perioder på tværs af år, uger eller handelsdage. Ved additiv opdeling kan mønsteret trækkes fra de observerede værdier.",
    "example": "En decembervolumen på 130 med et anslået sæsontillæg på 20 giver en sæsonkorrigeret volumen på 110.",
    "risk": "Skiftende helligdage, åbningstider og antal handelsdage kan forveksles med strukturelle ændringer.",
    "source": "Hyndman og Athanasopoulos · Time series decomposition",
    "url": "https://otexts.com/fpp3/decomposition.html",
    "related": [
      "differens",
      "glidende-gennemsnit"
    ]
  },
  {
    "id": "glidende-gennemsnit",
    "title": "Glidende gennemsnit",
    "aliases": [
      "moving average",
      "simple moving average",
      "SMA",
      "rullende gennemsnit"
    ],
    "category": "Tidsserier",
    "summary": "Et simpelt glidende gennemsnit udjævner en tidsserie ved at give observationerne i et fast vindue lige stor vægt.",
    "mechanism": "I et bagudrettet vindue medregnes den seneste observation og de foregående værdier. Den ældste værdi falder ud, når en ny kommer til.",
    "example": "Kurserne 98, 100 og 102 giver et tredages gennemsnit på 100. Næste kurs på 105 flytter gennemsnittet til cirka 102,33.",
    "risk": "Et centreret gennemsnit inddrager fremtidige værdier og kan gøre et historisk signal urealistisk.",
    "source": "Hyndman og Athanasopoulos · Time series decomposition",
    "url": "https://otexts.com/fpp3/decomposition.html",
    "related": [
      "eksponentiel-udjaevning",
      "trend",
      "look-ahead"
    ]
  },
  {
    "id": "eksponentiel-udjaevning",
    "title": "Eksponentiel udjævning",
    "aliases": [
      "exponential smoothing",
      "EWMA",
      "EMA",
      "eksponentielt glidende gennemsnit"
    ],
    "category": "Tidsserier",
    "summary": "Simpel eksponentiel udjævning giver nye observationer større vægt end ældre observationer.",
    "mechanism": "Det nye niveau er α gange den seneste observation plus 1 − α gange det tidligere udjævnede niveau. En høj α giver hurtigere reaktion.",
    "example": "Ved tidligere niveau 100, ny observation 110 og α = 0,2 bliver det nye niveau 0,2 × 110 + 0,8 × 100 = 102.",
    "risk": "En høj vægt på nye data gør estimatet mere følsomt over for enkeltstående prisudsving.",
    "source": "Hyndman og Athanasopoulos · Exponential smoothing",
    "url": "https://otexts.com/fpp3/exponential-smoothing.html",
    "related": [
      "glidende-gennemsnit",
      "volatilitet"
    ]
  },
  {
    "id": "autoregression",
    "title": "Autoregression",
    "aliases": [
      "autoregressive model",
      "AR model",
      "AR(1)",
      "autoregressiv model"
    ],
    "category": "Tidsserier",
    "summary": "En autoregressiv model beskriver seriens aktuelle værdi ved hjælp af dens egne tidligere værdier.",
    "mechanism": "En AR(1)-model bruger et konstantled, en koefficient gange den seneste værdi og et nyt uforudset udsving.",
    "example": "Med konstantled 2, koefficient 0,8 og seneste værdi 15 bliver prognosen for næste periode 2 + 0,8 × 15 = 14.",
    "risk": "En koefficient tæt på 1 kan gøre det svært at skelne en langsom tilbagevenden til gennemsnittet fra en tilfældig vandring.",
    "source": "Hyndman og Athanasopoulos · ARIMA models",
    "url": "https://otexts.com/fpp3/arima.html",
    "related": [
      "random-walk",
      "stationaritet",
      "autokorrelation"
    ]
  },
  {
    "id": "random-walk",
    "title": "Tilfældig vandring",
    "aliases": [
      "random walk",
      "tilfældig gang",
      "naive forecast",
      "enhedsrod"
    ],
    "category": "Tidsserier",
    "summary": "I en tilfældig vandring uden drift er næste værdi den seneste værdi plus et uforudsigeligt stød med middelværdi nul.",
    "mechanism": "Den seneste observation bruges som punktprognose for alle fremtidige tidspunkter. Med uafhængige stød af samme varians vokser usikkerheden med horisonten.",
    "example": "Er dagens kurs 120, er prognosen både i morgen og om fire dage 120. Med daglig standardafvigelse på 2 kursenheder er den efter fire dage 4.",
    "risk": "En flad punktprognose kan dække over stor usikkerhed om den faktiske kursudvikling.",
    "source": "Hyndman og Athanasopoulos · ARIMA models",
    "url": "https://otexts.com/fpp3/arima.html",
    "related": [
      "differens",
      "autoregression",
      "volatilitet"
    ]
  },
  {
    "id": "krydsvalidering",
    "title": "Krydsvalidering",
    "aliases": [
      "cross-validation",
      "k-fold",
      "CV",
      "opdeling af data"
    ],
    "category": "Modeltest",
    "summary": "Krydsvalidering måler, hvordan en model klarer sig på flere forskellige udsnit af data.",
    "mechanism": "I almindelig k-fold deler du datasættet i k dele. Hver del fungerer én gang som valideringssæt, mens modellen trænes på de øvrige.",
    "example": "Fem test giver en træfsikkerhed på 48, 51, 52, 53 og 56 %. Gennemsnittet er 52 %, og spændet viser, hvor meget resultatet varierer.",
    "risk": "Til tidsordnede markedsdata kan almindelig k-fold træne på fremtiden. Brug kronologiske opdelinger, når du simulerer fremtidige handler.",
    "source": "scikit-learn · Cross-validation",
    "url": "https://scikit-learn.org/stable/modules/cross_validation.html",
    "related": [
      "walk-forward",
      "indre-cv",
      "datalaekage"
    ]
  },
  {
    "id": "indre-cv",
    "title": "Indlejret krydsvalidering",
    "aliases": [
      "nested cross-validation",
      "nested CV",
      "modelvalg",
      "hyperparameter tuning"
    ],
    "category": "Modeltest",
    "summary": "To lag af krydsvalidering adskiller valg af model fra vurderingen af det samlede modelvalg.",
    "mechanism": "Den indre løkke vælger indstillinger på træningsdata. Den ydre måler, hvor godt den valgte model klarer sig på et separat udsnit.",
    "example": "Med fem ydre opdelinger, tre indre opdelinger og fire ridge-parametre træner du 60 kandidater og derefter fem valgte modeller til den ydre test.",
    "risk": "Hvis du bruger de ydre resultater til at ændre kandidatfeltet gentagne gange, bliver de også en del af modelvalget.",
    "source": "scikit-learn · Nested versus non-nested cross-validation",
    "url": "https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html",
    "related": [
      "krydsvalidering",
      "ridge",
      "out-of-sample"
    ]
  },
  {
    "id": "purging",
    "title": "Fjernelse af overlappende observationer",
    "aliases": [
      "purging",
      "purged cross-validation",
      "rensning af træningsdata",
      "label overlap"
    ],
    "category": "Modeltest",
    "summary": "Purging fjerner træningseksempler, hvis udfald overlapper med testperioden.",
    "mechanism": "Markér det tidsinterval, der bruges til at bestemme hvert udfald. Fjern træningsrækker, hvor intervallet griber ind i testdata.",
    "example": "En observation fra fredag får sit udfald fra mandagens lukkekurs. Starter testen mandag morgen, fjernes fredagens række fra træningen.",
    "risk": "En fast afstand i antal rækker kan være for kort, når forskellige eksempler bruger forskellige tidshorisonter.",
    "source": "skfolio · CombinatorialPurgedCV",
    "url": "https://skfolio.org/generated/skfolio.model_selection.CombinatorialPurgedCV.html",
    "related": [
      "embargo",
      "datalaekage",
      "maalvariabel"
    ]
  },
  {
    "id": "embargo",
    "title": "Embargo i modeltest",
    "aliases": [
      "embargo period",
      "sikkerhedsinterval",
      "afstand efter test",
      "embargoing"
    ],
    "category": "Modeltest",
    "summary": "En embargo holder observationerne umiddelbart efter et testinterval ude af træningen.",
    "mechanism": "Når et træningssæt også indeholder senere datoer, kan du lægge en buffer efter testen for at dæmpe afhængigheden mellem de to sæt.",
    "example": "Slutter testblokken ved række 100, udelader en embargo på fem rækker observationerne 101–105 fra træningen.",
    "risk": "En vilkårlig buffer kan kassere brugbare data og stadig tillade lækage gennem lange beregningsvinduer.",
    "source": "skfolio · CombinatorialPurgedCV",
    "url": "https://skfolio.org/generated/skfolio.model_selection.CombinatorialPurgedCV.html",
    "related": [
      "purging",
      "krydsvalidering",
      "walk-forward"
    ]
  },
  {
    "id": "nulhypotese",
    "title": "Nulhypotese",
    "aliases": [
      "null hypothesis",
      "H0",
      "hypotesetest",
      "statistisk test"
    ],
    "category": "Statistik",
    "summary": "Nulhypotesen er den præcise påstand, som en statistisk test udfordrer.",
    "mechanism": "Fastlæg nulhypotese, alternativ og signifikansniveau, før du ser resultatet. Vælg en test, der passer til observationernes afhængighed.",
    "example": "Du tester, om det gennemsnitlige daglige merafkast er nul. Ved en tosidet test med p = 0,08 og en grænse på 5 % beholder du nulhypotesen som en mulig forklaring.",
    "risk": "En lav teststyrke kan få en reel forskel til at fremstå uafklaret.",
    "source": "Penn State · STAT 415, Hypothesis Tests",
    "url": "https://online.stat.psu.edu/stat415/Lesson09",
    "related": [
      "p-vaerdi",
      "teststyrke"
    ]
  },
  {
    "id": "teststyrke",
    "title": "Statistisk teststyrke",
    "aliases": [
      "statistical power",
      "power",
      "type II error",
      "type 2-fejl",
      "styrkeberegning"
    ],
    "category": "Statistik",
    "summary": "Teststyrke er sandsynligheden for at opdage en bestemt effekt, når den faktisk findes.",
    "mechanism": "For et bestemt alternativ er styrken 1 − β, hvor β er sandsynligheden for at overse effekten. Styrken afhænger blandt andet af stikprøvens størrelse og støj.",
    "example": "Ved en styrke på 80 % over for et merafkast på 2 procentpoint vil testen i gennemsnit overse den effekt i 20 af 100 gentagelser.",
    "risk": "En styrke beregnet for en stor effekt kan overvurdere evnen til at opdage en lille handelsfordel.",
    "source": "Penn State · STAT 415, Hypothesis Tests",
    "url": "https://online.stat.psu.edu/stat415/Lesson09",
    "related": [
      "nulhypotese",
      "konfidensinterval"
    ]
  },
  {
    "id": "konfidensinterval",
    "title": "Konfidensinterval",
    "aliases": [
      "confidence interval",
      "CI",
      "usikkerhed",
      "fejlmargin"
    ],
    "category": "Statistik",
    "summary": "Et konfidensinterval beskriver usikkerheden ved et estimat ud fra en valgt statistisk model.",
    "mechanism": "Ved mange gentagelser vil cirka 95 % af intervallerne fra en gyldig 95 %-procedure indeholde den sande parameter.",
    "example": "Et estimeret gennemsnit på 0,08 % med en fejlmargin på 0,12 procentpoint giver intervallet −0,04 % til 0,20 %. Det spænder over nul.",
    "risk": "Afhængige observationer kan give for smalle intervaller, hvis beregningen antager uafhængighed.",
    "source": "NIST · What are confidence intervals?",
    "url": "https://www.itl.nist.gov/div898/handbook/prc/section1/prc14.htm",
    "related": [
      "bootstrap",
      "teststyrke",
      "autokorrelation"
    ]
  },
  {
    "id": "bootstrap",
    "title": "Bootstrap",
    "aliases": [
      "resampling",
      "genudtræk",
      "stikprøver med tilbagelægning",
      "bootstrapping"
    ],
    "category": "Statistik",
    "summary": "Bootstrap bruger gentagne udtræk fra data til at anslå usikkerheden på et mål.",
    "mechanism": "Træk observationer med tilbagelægning, typisk lige så mange som i den oprindelige stikprøve. Beregn målet på hvert udtræk, og undersøg fordelingen.",
    "example": "Du genudtrækker 200 uafhængige forsøg 5.000 gange. Ved percentilmetoden danner 2,5- og 97,5-percentilerne af gennemsnittene et omtrentligt 95 %-interval.",
    "risk": "Ved seriel afhængighed kan enkeltvise udtræk ødelægge sammenhængen. Overvej at udtrække sammenhængende blokke.",
    "source": "SciPy · Bootstrap",
    "url": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html",
    "related": [
      "konfidensinterval",
      "autokorrelation"
    ]
  },
  {
    "id": "bonferroni",
    "title": "Bonferroni-korrektion",
    "aliases": [
      "Bonferroni correction",
      "family-wise error rate",
      "FWER",
      "multiple test",
      "multipel testning"
    ],
    "category": "Statistik",
    "summary": "Bonferroni begrænser risikoen for mindst ét falsk positivt fund i en gruppe test.",
    "mechanism": "Del den samlede fejlgrænse med antallet af hypoteser, og brug den nye grænse for hver gyldig test.",
    "example": "Ved 100 strategier og en samlet grænse på 5 % bliver kravet 0,05 / 100 = 0,0005. En p-værdi på 0,003 ligger over grænsen.",
    "risk": "Hvis du kun tæller de strategier, du valgte at vise, undervurderer du antallet af forsøg.",
    "source": "Penn State · Controlling Family-wise Error Rate",
    "url": "https://online.stat.psu.edu/stat555/node/58/",
    "related": [
      "fdr",
      "p-vaerdi",
      "teststyrke"
    ]
  },
  {
    "id": "fdr",
    "title": "Andel af falske fund",
    "aliases": [
      "false discovery rate",
      "FDR",
      "Benjamini-Hochberg",
      "BH",
      "multiple testing",
      "falske positiver"
    ],
    "category": "Statistik",
    "summary": "FDR måler den forventede andel af fejlagtige forkastelser blandt alle forkastede nulhypoteser.",
    "mechanism": "Benjamini-Hochberg sorterer de m p-værdier. Find den største rang i med p ≤ i × q / m ved målniveau q, og forkast alle til og med den rang. Opfylder ingen kravet, forkastes ingen.",
    "example": "Med p-værdierne 0,01, 0,03 og 0,20 ved q = 5 % er den største godkendte rang 2. De første to fund går videre.",
    "risk": "Metoden har antagelser om afhængigheden mellem testene. En enkelt udvælgelse kan få en højere andel fejl end målniveauet.",
    "source": "SciPy · False discovery control",
    "url": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.false_discovery_control.html",
    "related": [
      "bonferroni",
      "p-vaerdi",
      "nulhypotese"
    ]
  },
  {
    "id": "praecision",
    "title": "Præcision ved klassifikation",
    "aliases": [
      "precision",
      "positive predictive value",
      "PPV",
      "præcision",
      "andelen af korrekte alarmer"
    ],
    "category": "Modeltest",
    "summary": "Præcision måler, hvor mange af modellens positive forudsigelser der rammer rigtigt.",
    "mechanism": "Dividér de sande positive med summen af sande og falske positive. Definér på forhånd, hvad en positiv hændelse er.",
    "example": "En model varsler 20 kraftige kursfald. Tolv indtræffer, så præcisionen er 12 / 20 = 60 %.",
    "risk": "En meget høj tærskel kan give få, præcise varsler og samtidig lade de fleste fald passere.",
    "source": "scikit-learn · Precision, recall and F-score",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html",
    "related": [
      "recall",
      "f1"
    ]
  },
  {
    "id": "recall",
    "title": "Sensitivitet",
    "aliases": [
      "recall",
      "sensitivity",
      "true positive rate",
      "TPR",
      "dækningsgrad"
    ],
    "category": "Modeltest",
    "summary": "Sensitivitet viser, hvor stor en del af de faktiske positive hændelser modellen opdager.",
    "mechanism": "Dividér de sande positive med summen af sande positive og oversete positive.",
    "example": "Der var 30 kraftige kursfald. Modellen varslede 12 af dem, så sensitiviteten er 12 / 30 = 40 %.",
    "risk": "En model, der altid varsler kursfald, kan opnå 100 % sensitivitet og samtidig udløse mange falske alarmer.",
    "source": "scikit-learn · Precision, recall and F-score",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html",
    "related": [
      "praecision",
      "f1",
      "roc-auc"
    ]
  },
  {
    "id": "f1",
    "title": "F1-score",
    "aliases": [
      "F1 score",
      "F-measure",
      "harmonisk gennemsnit",
      "klassifikation"
    ],
    "category": "Modeltest",
    "summary": "F1 kombinerer præcision og sensitivitet i ét tal, hvor en lav værdi i den ene trækker kraftigt ned.",
    "mechanism": "Beregn 2 × præcision × sensitivitet / (præcision + sensitivitet), når nævneren er positiv.",
    "example": "Med 60 % præcision og 40 % sensitivitet bliver F1 lig med 2 × 0,60 × 0,40 / 1,00 = 0,48.",
    "risk": "F1 ser bort fra sande negative og de økonomiske konsekvenser af forskellige fejl.",
    "source": "scikit-learn · Precision, recall and F-score",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html",
    "related": [
      "praecision",
      "recall"
    ]
  },
  {
    "id": "roc-auc",
    "title": "ROC-AUC",
    "aliases": [
      "area under the ROC curve",
      "receiver operating characteristic",
      "AUC",
      "rangeringsevne"
    ],
    "category": "Modeltest",
    "summary": "ROC-AUC måler, hvor godt en score rangerer positive hændelser over negative på tværs af tærskler.",
    "mechanism": "ROC-kurven viser sensitiviteten over for andelen af falske alarmer blandt de negative. Arealet svarer til andelen af korrekt rangerede positive og negative par med halv vægt ved lighed.",
    "example": "To positive observationer får 0,9 og 0,4. To negative får 0,6 og 0,2. Tre af fire par er rangeret korrekt, så AUC er 0,75.",
    "risk": "En god rangering kan stadig give upræcise sandsynligheder og svage resultater ved den valgte handelstærskel.",
    "source": "scikit-learn · ROC AUC",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.roc_auc_score.html",
    "related": [
      "recall",
      "kalibrering",
      "praecision"
    ]
  },
  {
    "id": "brier",
    "title": "Brier-score",
    "aliases": [
      "Brier score",
      "Brier loss",
      "sandsynlighedsfejl",
      "probability forecast"
    ],
    "category": "Modeltest",
    "summary": "Brier-scoren måler den gennemsnitlige kvadrerede fejl i sandsynlighedsprognoser.",
    "mechanism": "Ved to udfald kodes hændelsen som 1 og fravær som 0. Tag gennemsnittet af (forudsagt sandsynlighed − udfald)². Lavere er bedre.",
    "example": "To prognoser på 80 % og 60 % ender med henholdsvis 1 og 0. Fejlen bliver (0,04 + 0,36) / 2 = 0,20.",
    "risk": "Ved sjældne hændelser kan en konstant lav sandsynlighed klare sig godt. Sammenlign med en simpel prognose baseret på den historiske hyppighed.",
    "source": "scikit-learn · Brier score loss",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.brier_score_loss.html",
    "related": [
      "kalibrering",
      "roc-auc"
    ]
  },
  {
    "id": "kalibrering",
    "title": "Sandsynlighedskalibrering",
    "aliases": [
      "probability calibration",
      "calibration curve",
      "reliability diagram",
      "kalibreringskurve"
    ],
    "category": "Modeltest",
    "summary": "En kalibreret sandsynlighed passer til den observerede hyppighed i sammenlignelige tilfælde.",
    "mechanism": "Gruppér prognoser efter deres sandsynlighed, og sammenlign hver gruppes gennemsnitlige prognose med andelen af positive udfald på nye data.",
    "example": "Blandt 200 varsler med 70 % sandsynlighed rammer 110. Den observerede andel er 55 %, altså 15 procentpoint lavere.",
    "risk": "Små grupper giver støjende estimater. Brug separate data til at tilpasse og kontrollere en korrektion.",
    "source": "scikit-learn · Probability calibration",
    "url": "https://scikit-learn.org/stable/modules/calibration.html",
    "related": [
      "brier",
      "roc-auc",
      "out-of-sample"
    ]
  },
  {
    "id": "regularisering",
    "title": "Regularisering",
    "aliases": [
      "regularization",
      "strafled",
      "modelkompleksitet",
      "weight decay"
    ],
    "category": "Maskinlæring",
    "summary": "Regularisering begrænser en models fleksibilitet, så den kan blive mindre følsom over for tilfældig støj.",
    "mechanism": "Et strafled i tabsfunktionen gør store vægte dyrere. Vælg styrken på valideringsdata.",
    "example": "En kandidat har datafejl 0,12 og straf 0,08. En anden har fejl 0,15 og straf 0,02. Den anden giver det laveste samlede tab på 0,17.",
    "risk": "For kraftig regularisering kan udviske små, gentagelige sammenhænge i markedet.",
    "source": "Google · L2 regularization",
    "url": "https://developers.google.com/machine-learning/crash-course/overfitting/regularization",
    "related": [
      "ridge",
      "lasso",
      "overfitting"
    ]
  },
  {
    "id": "ridge",
    "title": "Ridge-regression",
    "aliases": [
      "ridge regression",
      "L2 regularization",
      "L2-straf",
      "shrinkage"
    ],
    "category": "Maskinlæring",
    "summary": "Ridge dæmper store regressionskoefficienter og kan stabilisere modellen ved tæt korrelerede variable.",
    "mechanism": "Minimér summen af kvadrerede fejl plus λ gange summen af de kvadrerede koefficienter. Standardisér variable på træningsdata, så skalaerne bliver sammenlignelige.",
    "example": "Koefficienterne 2 og −1 giver 2² + (−1)² = 5. Med λ = 0,1 lægges 0,5 til fejlleddet.",
    "risk": "En lav træningsfejl kan skjule ustabile prognoser. Vælg λ på separate valideringsperioder.",
    "source": "scikit-learn · Linear models",
    "url": "https://scikit-learn.org/stable/modules/linear_model.html",
    "related": [
      "regularisering",
      "lasso",
      "elastic-net"
    ]
  },
  {
    "id": "lasso",
    "title": "Lasso-regression",
    "aliases": [
      "lasso regression",
      "L1 regularization",
      "L1-straf",
      "variabeludvælgelse",
      "sparsity"
    ],
    "category": "Maskinlæring",
    "summary": "Lasso kan sætte nogle koefficienter præcist til nul og dermed udvælge variable.",
    "mechanism": "Læg et strafled proportionalt med summen af koefficienternes absolutte værdier til regressionsfejlen.",
    "example": "Tre standardiserede signaler får vægtene 0,3, 0 og −0,1. Kun første og tredje signal bidrager til modellens prognose.",
    "risk": "Blandt nært beslægtede signaler kan udvælgelsen skifte fra periode til periode. En nulvægt er derfor et svagt bevis for manglende information.",
    "source": "scikit-learn · Linear models",
    "url": "https://scikit-learn.org/stable/modules/linear_model.html",
    "related": [
      "regularisering",
      "elastic-net",
      "ridge"
    ]
  },
  {
    "id": "elastic-net",
    "title": "Elastic Net",
    "aliases": [
      "elastic net regression",
      "L1 og L2",
      "kombineret regularisering"
    ],
    "category": "Maskinlæring",
    "summary": "Elastic Net kombinerer lassos udvælgelse af variable med ridges dæmpning af store koefficienter.",
    "mechanism": "Tilpas både den samlede straf og blandingen af absolutte og kvadrerede vægte i en indre validering.",
    "example": "Ved vægtene 2 og −1 giver en straf på 0,1 × summen af absolutværdier plus 0,05 × kvadratsummen i alt 0,30 + 0,25 = 0,55.",
    "risk": "Vægtene afhænger af variablenes skala. Forskellige programmer kan også bruge forskellige konventioner for strafleddet.",
    "source": "scikit-learn · Linear models",
    "url": "https://scikit-learn.org/stable/modules/linear_model.html",
    "related": [
      "lasso",
      "ridge",
      "indre-cv"
    ]
  },
  {
    "id": "random-forest",
    "title": "Random forest",
    "aliases": [
      "random forest regression",
      "tilfældig skov",
      "beslutningstræer",
      "bagging"
    ],
    "category": "Maskinlæring",
    "summary": "En random forest kombinerer mange beslutningstræer for at gøre prognosen mindre følsom over for ét træ.",
    "mechanism": "Træn træerne på varierede stikprøver, og lad dem teste tilfældigt valgte variable ved hver opdeling. I regression tager modellen gennemsnittet af træernes prognoser.",
    "example": "Tre træer anslår afkast til 0,4 %, −0,2 % og 0,1 %. Den samlede prognose er 0,1 %.",
    "risk": "Hvis træerne lærer samme datalækage, bliver fejlen hængende, selv i en stor skov.",
    "source": "scikit-learn · RandomForestRegressor",
    "url": "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestRegressor.html",
    "related": [
      "gradient-boosting",
      "permutationsbetydning",
      "datalaekage"
    ]
  },
  {
    "id": "gradient-boosting",
    "title": "Gradient boosting",
    "aliases": [
      "gradient boosted trees",
      "GBDT",
      "boosting",
      "gradientforstærkning"
    ],
    "category": "Maskinlæring",
    "summary": "Gradient boosting bygger en model i trin, hvor hvert nyt træ forsøger at reducere den hidtidige fejl.",
    "mechanism": "Det næste træ tilpasses den negative gradient af tabet. Ved kvadratisk tab svarer det til at modellere de resterende fejl. Læringsraten skalerer bidraget.",
    "example": "Den aktuelle prognose er 0,2 %. Et træ foreslår en korrektion på 0,3 procentpoint. Med læringsrate 0,1 bliver prognosen 0,23 %.",
    "risk": "For mange trin kan tilpasse støj. Følg tabet på en separat valideringsperiode under træningen.",
    "source": "scikit-learn · Gradient boosting",
    "url": "https://scikit-learn.org/stable/modules/ensemble.html",
    "related": [
      "random-forest",
      "overfitting",
      "shap"
    ]
  },
  {
    "id": "permutationsbetydning",
    "title": "Variabelbetydning ved permutation",
    "aliases": [
      "permutation importance",
      "permutation feature importance",
      "feature importance",
      "variabelbetydning",
      "XAI"
    ],
    "category": "Maskinlæring",
    "summary": "Metoden måler, hvor meget en model mister i præstation, når værdierne i én variabel blandes.",
    "mechanism": "Beregn en basisscore på testdata. Ombyt værdierne i den valgte kolonne flere gange, og mål det gennemsnitlige fald i en score, hvor højere er bedre.",
    "example": "Modellens AUC falder fra 0,62 til 0,55, når nyhedsscoren blandes. Den målte betydning er 0,07 AUC-point.",
    "risk": "Korrelerede variable kan erstatte hinanden. Fri ombytning kan desuden skabe usandsynlige kombinationer på tværs af perioder.",
    "source": "scikit-learn · Permutation feature importance",
    "url": "https://scikit-learn.org/stable/modules/permutation_importance",
    "related": [
      "shap",
      "roc-auc",
      "korrelation"
    ]
  },
  {
    "id": "shap",
    "title": "SHAP-værdier",
    "aliases": [
      "SHAP",
      "Shapley values",
      "Shapley-værdier",
      "explainable AI",
      "XAI",
      "modelforklaring"
    ],
    "category": "Maskinlæring",
    "summary": "SHAP fordeler forskellen mellem en referenceværdi og en bestemt modelprognose på modellens input.",
    "mechanism": "Metoden bygger på de enkelte variables gennemsnitlige bidrag på tværs af kombinationer af input. Bidragene summerer til forskellen på den valgte outputskala.",
    "example": "En afkastmodel starter ved 0,1 %. Momentum bidrager med 0,3 procentpoint og høj volatilitet med −0,2 procentpoint. Prognosen ender på 0,2 %.",
    "risk": "Valg af referencegruppe og håndtering af afhængige variable påvirker forklaringen. Modellens bidrag kan afvige fra en årsagseffekt.",
    "source": "Lundberg og Lee · A Unified Approach to Interpreting Model Predictions",
    "url": "https://papers.nips.cc/paper/2017/hash/8a20a8621978632d76c43dfd28b67767-Abstract.html",
    "related": [
      "permutationsbetydning",
      "feature",
      "korrelation"
    ]
  },
  {
    "id": "tokenisering",
    "title": "Tokenisering",
    "aliases": [
      "tokenization",
      "tokenizer",
      "tokens",
      "subword",
      "orddele",
      "NLP"
    ],
    "category": "Sprogteknologi",
    "summary": "Tokenisering opdeler tekst i de enheder, en sprogmodel behandler.",
    "mechanism": "En tokenizer kan repræsentere hyppige ord samlet og bryde sjældne ord op i mindre dele. Hver enhed får et nummer i modellens ordforråd.",
    "example": "En tænkt tokenizer opdeler »rentenedsættelse« i »rente«, »ned« og »sættelse«. Det ene ord bruger dermed tre pladser i modellens input.",
    "risk": "Optæl med den konkrete models tokenizer. En afkortet børsmeddelelse kan miste en afgørende betingelse til sidst.",
    "source": "Hugging Face · Tokenization algorithms",
    "url": "https://huggingface.co/docs/transformers/tokenizer_summary",
    "related": [
      "embedding",
      "ngram",
      "attention"
    ]
  },
  {
    "id": "ngram",
    "title": "N-gram",
    "aliases": [
      "n-gram",
      "unigram",
      "bigram",
      "trigram",
      "ordfølge",
      "NLP"
    ],
    "category": "Sprogteknologi",
    "summary": "Et n-gram er en sammenhængende følge af n enheder, eksempelvis ord eller tegn.",
    "mechanism": "Flyt et vindue med fast længde gennem teksten, og tæl forekomsterne af hver sekvens. Modellen kan dermed skelne mellem lokale formuleringer.",
    "example": "»Forventer ikke vækst« giver to ordpar, »forventer ikke« og »ikke vækst«. Det sidste par bevarer negationen tæt på vækst.",
    "risk": "Lange sekvenser forekommer sjældent og kan gøre modellen følsom over for små sproglige ændringer.",
    "source": "scikit-learn · Feature extraction",
    "url": "https://scikit-learn.org/stable/modules/feature_extraction.html",
    "related": [
      "tf-idf",
      "tokenisering",
      "sentiment"
    ]
  },
  {
    "id": "tf-idf",
    "title": "TF-IDF",
    "aliases": [
      "term frequency inverse document frequency",
      "ordvægtning",
      "tekstvektor",
      "NLP"
    ],
    "category": "Sprogteknologi",
    "summary": "TF-IDF giver høj vægt til ord, som forekommer ofte i en konkret tekst og sjældent i resten af samlingen.",
    "mechanism": "Gang ordets lokale hyppighed med en vægt, som falder med antallet af dokumenter, der indeholder ordet. En enkel variant bruger ln(antal dokumenter / antal dokumenter med ordet).",
    "example": "»Nedjustering« står tre gange i en meddelelse og findes i 10 af 100 dokumenter. Før normalisering giver den enkle variant 3 × ln(10) ≈ 6,91.",
    "risk": "Bestem ordforråd og dokumenthyppigheder på træningsperioden. Senere meddelelser kan ellers påvirke tidligere signaler.",
    "source": "scikit-learn · Feature extraction",
    "url": "https://scikit-learn.org/stable/modules/feature_extraction.html",
    "related": [
      "ngram",
      "datalaekage",
      "cosinuslighed"
    ]
  },
  {
    "id": "embedding",
    "title": "Embedding",
    "aliases": [
      "embeddings",
      "text embedding",
      "LLM embeddings",
      "vektorrepræsentation",
      "tekstindlejring",
      "NLP"
    ],
    "category": "Sprogteknologi",
    "summary": "En embedding repræsenterer tekst som en talvektor, så en model kan sammenligne indhold.",
    "mechanism": "En indlært model placerer tekststykker i et fælles vektorrum. Sammenlign en ny meddelelse med tidligere dokumenter fra samme model.",
    "example": "En ny renteudmelding har cosinuslighed 0,86 med en tidligere udmelding og 0,42 med en anden. Den første bliver det nærmeste match af de to.",
    "risk": "Modsatrettede udsagn kan ligge tæt, fordi de deler emne. Kontrollér retning og negation, før lighed bruges som signal.",
    "source": "Google · Measuring similarity from embeddings",
    "url": "https://developers.google.com/machine-learning/clustering/dnn-clustering/supervised-similarity",
    "related": [
      "cosinuslighed",
      "tokenisering",
      "nyhedssignaler"
    ]
  },
  {
    "id": "cosinuslighed",
    "title": "Cosinuslighed",
    "aliases": [
      "cosine similarity",
      "cosinusafstand",
      "vektorvinkel",
      "tekstlighed",
      "NLP"
    ],
    "category": "Sprogteknologi",
    "summary": "Cosinuslighed sammenligner retningen af to vektorer uafhængigt af deres længde.",
    "mechanism": "Dividér prikproduktet med produktet af vektorernes længder. For to vektorer med positiv længde ligger resultatet mellem −1 og 1.",
    "example": "Vektorerne (1, 0) og (3, 4) giver 3 / (1 × 5) = 0,6. Fordobler du begge tal i den anden vektor, er ligheden stadig 0,6.",
    "risk": "En nulvektor giver division med nul. En høj lighed kan også skjule, at to meddelelser har forskellig betydning for markedet.",
    "source": "Google · Measuring similarity from embeddings",
    "url": "https://developers.google.com/machine-learning/clustering/dnn-clustering/supervised-similarity",
    "related": [
      "embedding",
      "tf-idf"
    ]
  },
  {
    "id": "attention",
    "title": "Attention i sprogmodeller",
    "aliases": [
      "self-attention",
      "transformer",
      "opmærksomhedsmekanisme",
      "LLM",
      "NLP",
      "attention weights"
    ],
    "category": "Sprogteknologi",
    "summary": "Attention lader en model vægte information fra forskellige dele af en tekst, når den beregner en repræsentation.",
    "mechanism": "En forespørgsel sammenlignes med nøgler for de tilgængelige tekstdele. De normaliserede vægte bruges til at kombinere de tilhørende værdivektorer.",
    "example": "Med vægtene 0,7 og 0,3 og værdierne 2 og −1 i én dimension bliver den samlede værdi 0,7 × 2 + 0,3 × (−1) = 1,1.",
    "risk": "En stor vægt i ét lag er utilstrækkelig til at afgøre, hvilket ord der bestemte modellens endelige markedssignal.",
    "source": "Vaswani m.fl. · Attention Is All You Need",
    "url": "https://arxiv.org/abs/1706.03762",
    "related": [
      "embedding",
      "tokenisering",
      "shap"
    ]
  }
]
