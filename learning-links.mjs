// Each lesson has a direct open resource in addition to its original reference.
// Longer resources are linked to the subjects they teach, not to role names.
export const courses=[
  {
    topics:["marked","risiko","portefolje","forsikring","ma"],
    title:"Financial Markets",
    provider:"Yale · Robert Shiller",
    url:"https://oyc.yale.edu/economics/econ-252",
    hint:"Start med forelæsning 2 om finanskriser eller 4 om spredning af risiko.",
    type:"Kursus",
    lang:"EN"
  },
  {
    topics:["rente","obligationer","optioner","futures","portefolje","risiko"],
    title:"Finance Theory I",
    provider:"MIT OpenCourseWare",
    url:"https://ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/pages/video-lectures-and-slides/",
    hint:"Vælg en video om nutidsværdi, obligationer eller porteføljeteori, og følg beregningerne på slides.",
    type:"Kursus",
    lang:"EN"
  },
  {
    topics:["dcf","cashflow","multipler","kapitalstruktur","ma","moat"],
    title:"Valuation Online",
    provider:"NYU Stern · Aswath Damodaran",
    url:"https://pages.stern.nyu.edu/~adamodar/New_Home_Page/webcastvalonline.htm",
    hint:"Værdiansæt et selskab trin for trin med 25 korte videoer, slides og opgaver.",
    type:"Kursus",
    lang:"EN"
  },
  {
    topics:["makro","valuta","rente","kredit"],
    title:"Pengepolitik og bankernes rolle",
    provider:"Danmarks Nationalbank",
    url:"https://undervisning.nationalbanken.dk/",
    hint:"Brug videoer, spil og opgaver til at undersøge inflation og den danske fastkurspolitik.",
    type:"Kursus",
    lang:"DA"
  },
  {
    topics:["statistik","regression","tidsserier","obligationer","rentefoelsomhed","optioner"],
    title:"Matematik i finans",
    provider:"MIT OpenCourseWare",
    url:"https://ocw.mit.edu/courses/18-642-topics-in-mathematics-with-applications-in-finance-fall-2024/resources/lecture-videos/",
    hint:"Se forelæsning 1, del 3 om obligationer, eller gå til forelæsning 6 og 8 om regression.",
    type:"Video",
    lang:"EN"
  },
  {
    topics:["regnskab","kontrol","ratio","budget"],
    title:"Bogføring og regnskab",
    provider:"The Open University",
    url:"https://www.open.edu/openlearn/money-business/introduction-bookkeeping-and-accounting/content-section-overview",
    hint:"Bogfør en handel to steder, og følg den videre til balancen og resultatopgørelsen.",
    type:"Kursus",
    lang:"EN"
  },
  {
    topics:["python"],
    title:"CS50’s Introduction to Programming with Python",
    provider:"Harvard",
    url:"https://cs50.harvard.edu/python/",
    hint:"Lær funktioner og løkker. Brug afsnittet om filer til at læse kurser fra en CSV-fil.",
    type:"Kursus",
    lang:"EN",
    note:"Aflevering til bedømmelse kræver en edX-konto."
  },
  {
    topics:["sql"],
    title:"CS50’s Introduction to Databases with SQL",
    provider:"Harvard",
    url:"https://cs50.harvard.edu/sql/",
    hint:"Start med at filtrere rækker, og lær derefter at kombinere oplysninger fra flere tabeller.",
    type:"Kursus",
    lang:"EN",
    note:"Aflevering til bedømmelse kræver en edX-konto."
  },
  {
    topics:["ml","regression","modelrisiko"],
    title:"Machine Learning Crash Course",
    provider:"Google",
    url:"https://developers.google.com/machine-learning/crash-course",
    hint:"Gå til klassifikation, og undersøg, hvordan en ændret tærskel påvirker antallet af falske alarmer.",
    type:"Kursus",
    lang:"EN",
    note:"Nogle kodeøvelser i Colab kan kræve login."
  }
]

export const lessons=[
  {
    id:"marked",
    title:"Sammenlign aktier og obligationer",
    provider:"Finans Danmark",
    url:"https://finansdanmark.dk/gode-raad/investering-om-at-investere/naar-jeg-investerer-selv/investering-i-aktier-og-obligationer/",
    type:"Guide",
    lang:"DA",
    hint:"Find ud af, hvornår du er medejer, og hvornår du låner penge til udstederen."
  },
  {
    id:"afkast",
    title:"Beregn dit samlede aktieafkast",
    provider:"Discebo",
    url:"https://discebo.dk/uddannelser/finansuddannelsen/beregnere/effektivt-aktieafkast",
    type:"Værktøj",
    lang:"DA",
    hint:"Indtast købskurs 80, salgskurs 85 og udbytte 3. Sæt så udbyttet til nul, og sammenlign."
  },
  {
    id:"rente",
    title:"Regn med rentes rente",
    provider:"Webmatematik",
    url:"https://www.webmatematik.dk/lektioner/matematik-c/funktioner/renteformlen",
    type:"Guide",
    lang:"DA",
    hint:"Følg 2.000 kr. over fem år ved 5 % i rente. Regn efter med renteformlen."
  },
  {
    id:"risiko",
    title:"Find skjult koncentration",
    provider:"Aktieakademiet",
    url:"https://www.aktieakademiet.dk/portefoelje-og-risiko.html",
    type:"Guide",
    lang:"DA",
    hint:"Vælg tre selskaber, og beskriv én hændelse, der kan ramme dem alle på samme tid."
  },
  {
    id:"regnskab",
    title:"Placér poster i balancen",
    provider:"e-conomic",
    url:"https://www.e-conomic.dk/regnskabsprogram/ordbog/balance",
    type:"Guide",
    lang:"DA",
    hint:"Find ud af, hvor varelager, tilgodehavender og gæld hører til i balancen."
  },
  {
    id:"cashflow",
    title:"Beregn pengestrømmen fra driften",
    provider:"OpenStax",
    url:"https://openstax.org/books/principles-financial-accounting/pages/16-3-prepare-the-statement-of-cash-flows-using-the-indirect-method",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Følg den indirekte metode, og forklar, hvorfor afskrivninger lægges tilbage til resultatet."
  },
  {
    id:"statistik",
    title:"Find gennemsnit og median",
    provider:"Webmatematik",
    url:"https://www.webmatematik.dk/lektioner/7-9-klasse/statistik-og-sandsynlighed/statistik",
    type:"Guide",
    lang:"DA",
    hint:"Regn med karaktererne i eksemplet. Skift den højeste værdi ud, og sammenlign de to mål."
  },
  {
    id:"data",
    title:"Sammenlign to versioner af inflationen",
    provider:"St. Louis Fed",
    url:"https://fred.stlouisfed.org/blog/2022/04/revisions-and-updates-to-cpi-data/",
    type:"Guide",
    lang:"EN",
    hint:"Sammenlign de røde og blå søjler for 2018 til 2021, og forklar, hvorfor tallene blev revideret."
  },
  {
    id:"python",
    title:"Beregn daglige aktieafkast i pandas",
    provider:"Duke University",
    url:"https://fintechpython.pages.oit.duke.edu/jupyternotebooks/6-Data%20Science/3-pandas-1-intro.html",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Find eksemplet med pct_change(), og forklar, hvorfor første række mangler et afkast."
  },
  {
    id:"sql",
    title:"Gruppér og filtrér med SQL",
    provider:"SQLZoo",
    url:"https://sqlzoo.net/wiki/SUM_and_COUNT",
    type:"Øvelse",
    lang:"EN",
    hint:"Tæl lande pr. verdensdel med GROUP BY, og filtrér grupperne med HAVING."
  },
  {
    id:"ratio",
    title:"Beregn driftsmarginen",
    provider:"Regnskabsordbog",
    url:"https://www.regnskabsordbog.dk/beregner/overskudsgrad/",
    type:"Værktøj",
    lang:"DA",
    hint:"Indtast driftsresultat og omsætning for to år i træk, og sammenlign overskudsgraderne."
  },
  {
    id:"dcf",
    title:"Følg en DCF-beregning i seks trin",
    provider:"Skatteforvaltningen",
    url:"https://info.skat.dk/data.aspx?oid=1813207",
    type:"Øvelse",
    lang:"DA",
    hint:"Find tallene i fase 5, og beregn, hvor stor en del af virksomhedsværdien der kommer fra terminalperioden."
  },
  {
    id:"multipler",
    title:"Sammenlign EV/EBITDA på tværs af brancher",
    provider:"NYU Stern",
    url:"https://pages.stern.nyu.edu/adamodar/New_Home_Page/datafile/vebitda.html",
    type:"Øvelse",
    lang:"EN",
    hint:"Vælg to brancher, og sammenlign deres multipler før og efter fravalg af selskaber med negativ EBITDA."
  },
  {
    id:"moat",
    title:"Undersøg, hvad der fastholder kunderne",
    provider:"Morningstar",
    url:"https://www.morningstar.com/business/insights/blog/understand-switching-costs-economic-moats",
    type:"Guide",
    lang:"EN",
    hint:"Vælg et selskab i artiklen, og forklar, hvad en kunde skal bruge tid eller penge på for at skifte."
  },
  {
    id:"kapitalstruktur",
    title:"Beregn en branches WACC",
    provider:"NYU Stern",
    url:"https://pages.stern.nyu.edu/adamodar/New_Home_Page/datafile/wacc.html",
    type:"Øvelse",
    lang:"EN",
    hint:"Vælg en branche. Gang hver kapitalandel med dens afkastkrav, brug gældens pris efter skat, og læg sammen."
  },
  {
    id:"ma",
    title:"Skeln mellem to typer synergi",
    provider:"CFI",
    url:"https://corporatefinanceinstitute.com/resources/valuation/types-of-synergies/",
    type:"Guide",
    lang:"EN",
    hint:"Find én besparelse og én mulig merindtægt ved et opkøb. Hvilken er sværest at dokumentere?"
  },
  {
    id:"lbo",
    title:"Løs et gældsfinansieret opkøb på papir",
    provider:"Wall Street Prep",
    url:"https://www.wallstreetprep.com/knowledge/paper-lbo/",
    type:"Øvelse",
    lang:"EN",
    hint:"Regn selv på restgæld og salgsprovenu, og sammenlign din afkastmultipel med eksemplets MOIC."
  },
  {
    id:"kredit",
    title:"Skeln mellem forventede og uventede tab",
    provider:"Danmarks Nationalbank",
    url:"https://www.nationalbanken.dk/media/rucl0rd0/fs-2-2013.pdf#page=49",
    type:"PDF",
    lang:"DA",
    hint:"Læs side 49–50. Find PD, LGD og EAD, og forklar, hvad der ændrer sig i bankens stressscenarie."
  },
  {
    id:"obligationer",
    title:"Find værdien af en obligation",
    provider:"OpenStax",
    url:"https://openstax.org/books/principles-finance/pages/10-2-bond-valuation",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Følg eksemplet med 3M, og beregn den årlige kupon ud fra den pålydende værdi og kuponrenten."
  },
  {
    id:"rentefoelsomhed",
    title:"Beregn den modificerede varighed",
    provider:"CFI",
    url:"https://corporatefinanceinstitute.com/resources/fixed-income/modified-duration/",
    type:"Guide",
    lang:"EN",
    hint:"Brug eksemplets femårige obligation, og anslå kursændringen ved en rentestigning på 0,5 procentpoint."
  },
  {
    id:"makro",
    title:"Kobl renteudgifter og forbrug",
    provider:"Danmarks Nationalbank",
    url:"https://www.nationalbanken.dk/da/viden-og-nyheder/publikationer-og-taler/analyse/2024/effekter-af-pengepolitiske-renteforhoejelser",
    type:"Guide",
    lang:"DA",
    hint:"Læs figuren om danske kommuner. Hvordan ændrede forbruget sig der, hvor renterne steg mest?"
  },
  {
    id:"valuta",
    title:"Følg valutaen fra import til pris",
    provider:"ECB",
    url:"https://www.ecb.europa.eu/ecb-and-you/explainers/tell-me-more/html/role_of_exchange_rates.da.html",
    type:"Guide",
    lang:"DA",
    hint:"Forklar, hvad en stærkere euro betyder for en virksomhed, der betaler sine leverandører i dollar."
  },
  {
    id:"futures",
    title:"Beregn værdien af ét tick",
    provider:"CME Group",
    url:"https://www.cmegroup.com/education/courses/introduction-to-futures/tick-movements-understanding-how-they-work",
    type:"Øvelse",
    lang:"EN",
    hint:"Regn på mindste kursændring for WTI og E-mini S&P 500. Sammenlign værdien i dollar pr. kontrakt."
  },
  {
    id:"optioner",
    title:"Find nulpunktet for en call",
    provider:"Options Industry Council",
    url:"https://www.optionseducation.org/strategies/all-strategies/long-call",
    type:"Guide",
    lang:"EN",
    hint:"Brug grafen ved udløb til at finde det maksimale tab og kursen, hvor køberen går i nul."
  },
  {
    id:"hedging",
    title:"Afdæk en majsleverance",
    provider:"CME Group",
    url:"https://www.cmegroup.com/education/lessons/buying-futures-for-protection-against-rising-prices",
    type:"Øvelse",
    lang:"EN",
    hint:"Regn køberens nettopris ud ved to forskellige prisforløb. Undersøg derefter, hvad en ændret basis gør."
  },
  {
    id:"energi",
    title:"Sammenlign EU’s gaslagre",
    provider:"EU-Rådet",
    url:"https://www.consilium.europa.eu/da/infographics/gas-storage-capacity/",
    type:"Guide",
    lang:"DA",
    hint:"Vælg to lande i diagrammet. Har landet med den højeste fyldningsgrad også mest gas på lager?"
  },
  {
    id:"elmarked",
    title:"Forklar prisgabet over Storebælt",
    provider:"Altid Energi",
    url:"https://altidenergi.dk/blog/dk1-dk2-prisomraader-oest-vest-nord-pool/",
    type:"Guide",
    lang:"DA",
    hint:"Find dit eget elprisområde. Forklar, hvordan flaskehalse kan give forskellige priser i DK1 og DK2."
  },
  {
    id:"likviditet",
    title:"Byg et likviditetsbudget",
    provider:"OpenStax",
    url:"https://openstax.org/books/principles-managerial-accounting/pages/7-3-prepare-financial-budgets",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Følg eksemplet fra salg til indbetalinger. Beregn, hvad en forsinket kundeindbetaling gør ved saldoen."
  },
  {
    id:"stresstest",
    title:"Læs en dansk bankstresstest",
    provider:"Danmarks Nationalbank",
    url:"https://www.nationalbanken.dk/da/viden-og-nyheder/publikationer-og-taler/arkiv-publikationer/2022/turbulente-tider-kraever-fokus-paa-risikostyring",
    type:"Guide",
    lang:"DA",
    hint:"Åbn bilag 2 og sammenlign huspriser og ledighed i grundforløbet og scenariet med hård recession."
  },
  {
    id:"var",
    title:"Beregn VaR og ES i R",
    provider:"Financial Risk Forecasting",
    url:"https://www.financialriskforecasting.com/notebook/Risk/VaR.html",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Brug R-koden i afsnit 23.5 til at sammenligne tabsgrænsen med gennemsnittet af de største tab."
  },
  {
    id:"tidsserier",
    title:"Beregn månedsafkast for Starbucks",
    provider:"Eric Zivot",
    url:"https://bookdown.org/compfinezbook/introcompfinr/problems-return-calculations.html",
    type:"Øvelse",
    lang:"EN",
    hint:"Brug kurstabellen i opgave 1.1 til at beregne både simpelt afkast og logafkast for januar 2005."
  },
  {
    id:"regression",
    title:"Estimér en akties beta i Python",
    provider:"James Nordlund",
    url:"https://learning-fintech.github.io/book/ch5/6_capm.html",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Sammenlign den simulerede beta på 1,2 med estimaterne fra regressionerne med og uden konstantled."
  },
  {
    id:"signal",
    title:"Find fremtidsdata i et signal",
    provider:"Freqtrade",
    url:"https://www.freqtrade.io/en/stable/lookahead-analysis/",
    type:"Guide",
    lang:"EN",
    hint:"Find eksemplet med shift(-10), og forklar, hvilke oplysninger modellen får ti perioder for tidligt."
  },
  {
    id:"backtest",
    title:"Test i den rigtige tidsrækkefølge",
    provider:"scikit-learn",
    url:"https://scikit-learn.org/stable/auto_examples/applications/plot_time_series_lagged_features.html",
    type:"Øvelse",
    lang:"EN",
    hint:"Sammenlign testfejlen ved en tilfældig opdeling med fejlen ved en tidsopdelt test af cykeludlejning."
  },
  {
    id:"handel",
    title:"Beregn prisen på en stor ordre",
    provider:"CME Group",
    url:"https://www.cmegroup.com/education/articles-and-reports/understanding-the-cme-liquidity-tool-methodology",
    type:"Guide",
    lang:"EN",
    hint:"Følg en købsordre gennem flere prisniveauer, og se, hvordan ordredybden påvirker gennemsnitsprisen."
  },
  {
    id:"ml",
    title:"Afvej præcision og recall",
    provider:"scikit-learn",
    url:"https://scikit-learn.org/stable/auto_examples/model_selection/plot_precision_recall.html",
    type:"Øvelse",
    lang:"EN",
    hint:"Find to punkter på kurven, hvor en lille gevinst i recall koster et stort fald i præcision."
  },
  {
    id:"xai",
    title:"Læs et SHAP-vandfaldsdiagram",
    provider:"SHAP",
    url:"https://shap.readthedocs.io/en/latest/example_notebooks/api_examples/plots/waterfall.html",
    type:"Guide",
    lang:"EN",
    hint:"Start nederst ved referenceværdien, og følg de positive og negative bidrag frem til modellens resultat."
  },
  {
    id:"modelrisiko",
    title:"Opdag fejl i modellens input",
    provider:"Google",
    url:"https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring",
    type:"Guide",
    lang:"EN",
    hint:"Vælg en finansiel tidsserie, og skriv tre kontroller for manglende værdier, uventede tal og ændret fordeling."
  },
  {
    id:"portefolje",
    title:"Genskab porteføljens vægte",
    provider:"Investor.gov",
    url:"https://www.investor.gov/additional-resources/general-resources/publications-research/info-sheets/beginners-guide-asset",
    type:"Guide",
    lang:"EN",
    hint:"Find eksemplet, hvor aktieandelen stiger fra 60 % til 80 %, og skitsér to veje tilbage til 60 %."
  },
  {
    id:"faktorer",
    title:"Forstå Fama–French-faktorerne",
    provider:"Tidy Finance",
    url:"https://www.tidy-finance.org/chapters/replicating-fama-and-french-factors.html",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Følg kapitlets seks porteføljer, og identificér dem, der indgår på hver side af SMB og HML.",
    note:"Kapitlet er åbent. De oprindelige data kræver særskilt adgang."
  },
  {
    id:"budget",
    title:"Læg et driftsbudget",
    provider:"Virksomhedsguiden",
    url:"https://virksomhedsguiden.dk/content/ydelser/laeg-driftsbudget-og-se-om-din-virksomhed-er-rentabel/cb44189e-dae6-465e-aaf1-e3d9917a8a13/",
    type:"Guide",
    lang:"DA",
    hint:"Find de faste og variable omkostninger, og brug tallene fra lektionen til at lægge et månedsbudget."
  },
  {
    id:"afvigelse",
    title:"Justér budgettet ved nyt salg",
    provider:"OpenStax",
    url:"https://openstax.org/books/principles-managerial-accounting/pages/7-4-prepare-flexible-budgets",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Sammenlign de tre salgsbudgetter for Big Bad Bikes, og find de udgifter, der er ens i alle tre."
  },
  {
    id:"enhed",
    title:"Beregn dit nulpunkt",
    provider:"Omni Calculator",
    url:"https://www.omnicalculator.com/finance/break-even",
    type:"Værktøj",
    lang:"EN",
    hint:"Indtast 120, 35 og 68.000 som pris, enhedsomkostning og faste udgifter. Sænk prisen til 100 og sammenlign."
  },
  {
    id:"betaling",
    title:"Følg en dankortbetaling",
    provider:"Danmarks Nationalbank",
    url:"https://www.nationalbanken.dk/media/fm3akxfi/vurdering-af-dankort.pdf#page=3",
    type:"PDF",
    lang:"DA",
    hint:"Følg trinnene i boks 1 på side 3, og skeln mellem godkendelsen og butikkens modtagelse af pengene."
  },
  {
    id:"kontrol",
    title:"Find fejl i bankafstemningen",
    provider:"Dinero",
    url:"https://dinero.dk/support/hvad-goer-jeg-hvis-min-bank-ikke-stemmer/",
    type:"Guide",
    lang:"DA",
    hint:"Læs scenarie 2, og forklar, hvordan du opdager et bilag, der er bogført to gange."
  },
  {
    id:"etik",
    title:"Vurdér en betalt aktieanalyse",
    provider:"CFA Institute",
    url:"https://blogs.cfainstitute.org/blog/2018/09/13/ethics-in-practice-issuer-paid-research-case-for-week-of-10-september/",
    type:"Øvelse",
    lang:"EN",
    hint:"Vælg et svar i sagen om Estevez, og begrund dit valg, før du læser analysen."
  },
  {
    id:"hvidvask",
    title:"Begrund en underretning",
    provider:"Hvidvasksekretariatet",
    url:"https://hvidvask.dk/-/media/mediefiler/hvidvask/hvidvask-da/dokumenter/underret-om-hvidvask/den-gode-underretning/den-gode-underretning-2023.pdf#page=8",
    type:"PDF",
    lang:"DA",
    hint:"Brug afsnit 3 til at tjekke, om din fiktive sagsnote forklarer, hvad der vækker mistanke og hvorfor."
  },
  {
    id:"forsikring",
    title:"Modellér skader med Python",
    provider:"scikit-learn",
    url:"https://scikit-learn.org/stable/auto_examples/linear_model/plot_tweedie_regression_insurance_claims.html",
    type:"Øvelse",
    lang:"EN",
    hint:"Følg kodeeksemplet, og find det trin, hvor skadehyppighed og gennemsnitlig skadestørrelse ganges sammen."
  },
  {
    id:"pension",
    title:"Efterprøv en finansieringsgrad",
    provider:"Milliman",
    url:"https://www.milliman.com/en-GB/insight/pension-funding-index-july-2026",
    type:"Øvelse",
    lang:"EN",
    hint:"Del aktiverne ved udgangen af juni med pensionsforpligtelserne, og tjek rapportens procenttal."
  },
  {
    id:"skade",
    title:"Læs en skadetrekant",
    provider:"Loss Data Analytics",
    url:"https://openacttexts.github.io/Loss-Data-Analytics/ChapLossReserves.html",
    type:"Bogkapitel",
    lang:"EN",
    hint:"Følg ét skadeår i figur 11.6, og forklar, hvorfor der stadig kan komme udbetalinger flere år efter skaden."
  }
]
