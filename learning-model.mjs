import {topics as core} from './learning-foundations.mjs'
import {topics as investing} from './learning-investment.mjs'
import {topics as markets} from './learning-markets.mjs'
import {topics as quant} from './learning-quant.mjs'
import {topics as banking} from './learning-banking.mjs'

export const topics=[...core,...investing,...markets,...quant,...banking]
export const byTopic=new Map(topics.map(t=>[t.id,t]))
export const levels=['Begynder','Øvet','Avanceret']
export const areas=['Quant og data','Investering','Bank og finans','Risiko og forsikring','Markeder']
const routes=[]
// Space separates stages. Parallel topics within a stage may be taken in either order.
function track(id,title,area,level,icon,intro,plan,project,brief,criteria,keywords='',kind='role'){
  const stages=plan.split(' ').map(row=>row.split('+'))
  const ids=stages.flat()
  const minutes=ids.reduce((sum,key)=>sum+byTopic.get(key).minutes,0)
  routes.push({id,title,area:areas[area],level:levels[level],icon,intro,stages,ids,minutes,project,brief,criteria,keywords,kind})
}
track('quant-researcher','Quant Researcher',0,2,'wave','Gå fra en idé om markedet til en strategi, du kan teste på nye data.',
  'afkast statistik+python data tidsserier+regression signal backtest+handel modelrisiko',
  'Holder signalet på nye data?','Skriv din regel, perioden og et sammenligningsgrundlag ned. Vælg BTC/USD fra Coinbase og retningen Stigning i Radar. Sammenlign 0 og 10 basispoint i omkostninger i den historiske test.',
  'Vis antal signaler, træf og grundrate i begge perioder. Sammenlign nettoafkastet ved de to gebyrer. Den efterfølgende fremadtest måler kun retning.','kvantitativ analytiker quant research algoritmisk trading')
track('equity-research','Equity Research Analyst',1,1,'chart','Læs en årsrapport, undersøg konkurrencefordele og vurder en akties pris.',
  'marked regnskab cashflow+ratio moat rente+kapitalstruktur dcf+multipler etik',
  'Skriv en aktieanalyse','Vælg et børsnoteret selskab. Find tre års omsætning, driftsresultat og pengestrømme. Beregn en værdi med DCF og sammenlign med en relevant multipel.',
  'Aflevér et notat på én side med kilder, to værdiansættelser og den observation, der ville ændre din vurdering.','aktieanalyse aktieanalytiker value investing')
track('risk-manager','Risk Manager',3,1,'shield','Find de største risici i en portefølje, og mål hvad et chok kan koste.',
  'marked afkast+statistik risiko portefolje+obligationer rentefoelsomhed var+stresstest modelrisiko',
  'Lav en risikorapport','Fordel en fiktiv million mellem aktier, obligationer og kontanter. Definér et rentechok og et aktiefald. Beregn tabet for hver position.',
  'Vis samlet tab i DKK og procent, angiv din største antagelse, og forklar én risiko som beregningen overser.','risikostyring risikomanager markedsrisiko FRM')
track('financial-data-scientist','Financial Data Scientist',0,1,'nodes','Undersøg finansielle modeller, og forklar deres fejl og forudsigelser.',
  'data statistik+sql python tidsserier+regression ml xai+modelrisiko etik',
  'Hvornår er en alarm falsk?','Definér alarmgrænse, udfald og tidshorisont, og kontrollér et historisk eksempel i Modelarena. Undersøg også en aktuel score under Radar → Afvigelser med en alternativ sidste observation.',
  'Vis de to scorer og forklar ændringen. Afgør, om det historiske eksempel var en falsk alarm. Skeln mellem modelbidrag og årsager i markedet.','data science kunstig intelligens AI machine learning SHAP')
track('investment-banking','Investment Banker',2,1,'bank','Værdiansæt et selskab og undersøg, om et opkøb hænger sammen.',
  'regnskab ratio+cashflow rente kapitalstruktur dcf+multipler ma etik',
  'Byg et oplæg til et opkøb','En køber tilbyder 125 mio. kr. for en virksomhed med en selvstændig værdi på 110 mio. kr. Integration koster 5 mio. kr. Beregn nødvendig nutidsværdi af synergier, og sammenlign to finansieringer.',
  'Vis, hvorfor synergier på 20 mio. kr. i nutidsværdi giver balance før andre omkostninger. Vurder, hvilken antagelse der betyder mest.','investment banking M&A investment bank fusioner')
track('portfolio-manager','Portfolio Manager',1,1,'pie','Fordel kapital mellem aktiver, og adskil markedets bidrag fra egne valg.',
  'marked afkast+risiko portefolje statistik+obligationer regression faktorer+stresstest etik',
  'Forklar porteføljens afkast','Byg en portefølje af tre aktiver med startvægte og hypotetiske afkast. Vælg et benchmark med andre vægte i de samme aktiver.',
  'Vis bidrag fra hvert aktiv, forskellen til benchmark og resultatet af at halvere den største position og flytte resten til kontanter.','asset management kapitalforvaltning porteføljeforvalter')
track('energy-trader','Energy Trader',4,1,'bolt','Undersøg elpriser, gaslagre og forskellen mellem fysisk og finansiel afdækning.',
  'marked data+makro energi+elmarked tidsserier futures+handel hedging stresstest',
  'Forklar et spænd i elpriserne','Åbn Energi, vælg DK1 og DK2 i samme periode, og find et stort prisspænd. Beregn forskellen i udgift ved 50 MWh i det pågældende interval.',
  'Angiv tidspunkt, enheder, begge priser og forskel i kroner. Foreslå en mulig forklaring og en ekstra måling, der kan afkræfte den.','elhandel energi gas power trading råvarer')
track('credit-analyst','Credit Analyst',2,1,'file','Vurdér en låntagers betalingsevne og størrelsen på et muligt tab.',
  'regnskab cashflow+ratio likviditet kapitalstruktur+obligationer kredit stresstest etik',
  'Vurdér et virksomhedslån','Et firma har 6 mio. kr. til gældsservice og skylder 4 mio. kr. i renter og afdrag i år. Regn med et fald i det tilgængelige beløb på 40 %. Supplér med dit eget skøn over forventet tab.',
  'Vis dækning på 1,5 før og 0,9 efter chokket. Angiv, hvilke oplysninger du mangler, før du vurderer lånet.','kreditanalytiker erhvervsrådgiver lån bank')
track('quant-trader','Quant Trader',4,2,'bars','Undersøg hvordan signal, likviditet og handelsomkostninger påvirker en strategi.',
  'marked afkast+python data+tidsserier signal handel+backtest risiko stresstest',
  'Find strategiens omkostningsgrænse','Afprøv samme strategi i Quant Lab med mindst tre forskellige niveauer af handelsomkostninger. Behold periode og øvrige parametre.',
  'Vis nettoafkast og maksimalt fald ved alle tre niveauer. Find et interval for, hvornår fordelen forsvinder, eller dokumentér, at den allerede mangler.','algorithmic trading execution aktiehandel market maker')
track('private-equity','Private Equity Analyst',1,2,'layers','Undersøg opkøb, gældsfinansiering og hvad der driver ejernes afkast.',
  'regnskab cashflow+ratio moat kapitalstruktur+multipler ma kredit+lbo stresstest',
  'Byg en simpel opkøbsmodel','Køb en virksomhed for 100 mio. kr. med 60 mio. i gæld. Sælg efter fem år til enten 80 eller 125 mio. kr. med restgæld på 35 mio. kr. Se bort fra udlodninger og handelsomkostninger.',
  'Beregn provenu og afkast på de 40 mio. kr. i egenkapital i begge scenarier. Adskil effekten af nedbragt gæld fra ændret salgsværdi.','kapitalfond buyout LBO')
track('treasury','Treasury Analyst',2,1,'coin','Planlæg virksomhedens likviditet, valutaeksponering og finansiering.',
  'regnskab cashflow+budget likviditet rente+valuta futures hedging+stresstest',
  'Planlæg 13 ugers betalinger','Byg et likviditetsbudget med startsaldo, ugentlige betalinger og en faktura i USD. Forsink den største indbetaling med tre uger, og hæv dollarkursen med 10 %.',
  'Angiv første uge med underskud, største finansieringsbehov og effekten af at låse dollarkursen for halvdelen af fakturaen.','cash management likviditetsstyring')
track('macro-analyst','Macro Analyst',4,1,'globe','Følg en rentebeslutning fra centralbanken til valuta og obligationer.',
  'marked rente+data makro obligationer+valuta rentefoelsomhed tidsserier+regression',
  'Skriv et centralbanknotat','Vælg en centralbank på globussen. Find en offentlig rentebeslutning og sammenlign udviklingen i en valutakurs og en obligationsrente omkring datoen.',
  'Markér, hvornår beslutningen blev kendt, angiv ændringerne i korrekte enheder, og fremlæg en konkurrerende forklaring.','økonom makroøkonomi global macro renter')
track('actuary','Actuary',3,2,'sigma','Beregn forventede skader, og undersøg usikkerheden i forsikringspriser.',
  'statistik data+python regression forsikring skade+modelrisiko stresstest etik',
  'Beregn en risikopræmie','En bestand på 10.000 policer får 400 skader til gennemsnitligt 18.000 kr. Find den gennemsnitlige skadeudgift pr. police og gentag med 20 % flere skader og 10 % højere beløb.',
  'Vis 720 kr. og 950,40 kr. pr. police. Beskriv hvilke udgifter og usikkerheder der stadig mangler i prisen.','aktuar non life skadesforsikring')
track('pension-analyst','Pension Analyst',3,1,'clock','Sammenhold langsigtede pensionsløfter med investeringer og renterisiko.',
  'rente marked+risiko obligationer+portefolje rentefoelsomhed pension stresstest+etik',
  'Test balancen i en pensionskasse','Brug aktiver på 950 mio. kr. og forpligtelser på 1 mia. kr. med modificeret varighed på hhv. 7 og 12 år. Estimér dækningsgraden ved et parallelt rentefald på ét procentpoint.',
  'Vis begge værdier før og efter rentefaldet og forklar, hvorfor dækningen kan falde, selv om aktiverne stiger. Angiv begrænsningerne ved en lineær tilnærmelse.','pensionskasse livsforsikring ALM')
track('financial-controller','Financial Controller',2,0,'grid','Udarbejd et budget, afstem tal og forklar forskellen til det faktiske resultat.',
  'regnskab cashflow+enhed budget kontrol+afvigelse likviditet etik',
  'Forklar månedens resultat','En abonnementstjeneste budgetterede med 2.000 kunder til 120 kr. og fik 1.800 til 125 kr. Beregn pris- og mængdeeffekt, og forklar hvad de betyder for likviditeten.',
  'Afstem omsætningsforskellen på −15.000 kr. Brug budgetpris ved mængdeeffekten og faktisk antal ved priseffekten. Forklar hvordan du vil kontrollere indbetalingerne.','FP&A økonomistyring regnskab business partner')
track('fintech','Fintech Analyst',0,0,'code','Følg en kortbetaling gennem systemet, og mål økonomien pr. kunde.',
  'betaling data+sql kontrol enhed+budget statistik ml+etik',
  'Afstem en betalingsdag','Lav et lille datasæt med reservation, gennemført betaling, tilbageførsel og en gentaget post. Beregn dagens nettobeløb med SQL, og estimér indtjening efter gebyrer.',
  'Vis forespørgsel og afstemning. Dokumentér, hvordan du skelner en gentagelse fra en ny betaling med samme beløb.','fintech produktanalyse payments data analyst')
track('compliance','Compliance Analyst',3,0,'checklist','Undersøg en alarm, dokumentér dit grundlag og håndtér interessekonflikter.',
  'etik betaling+data kontrol hvidvask+statistik ml modelrisiko',
  'Dokumentér et alarmtjek','Brug en fiktiv betaling med mangelfuld dokumentation. Beskriv, hvilke oplysninger der er bekræftet, hvad der mangler, og hvad der skal undersøges nærmere.',
  'Skeln mellem en alarm og en konklusion. Beskriv to mulige fejlkilder, en uafhængig kontrol og næste trin i den interne vurdering.','AML KYC finansiel kriminalitet compliance officer')
track('wealth-management','Wealth Manager',1,0,'compass','Omsæt et opsparingsmål til en tidshorisont og en vurdering af risiko.',
  'etik marked+rente afkast+risiko obligationer portefolje+stresstest pension',
  'Sammenlign to opsparingsmål','En fiktiv husstand sparer op til bolig om tre år og pension om 25 år. Opstil to scenarier med forskellige afkast og samme startbeløb. Indfør et kursfald på 20 % i år to.',
  'Vis slutbeløb, likviditetsbehov og antagelser for begge mål. Formulér tre spørgsmål til husstanden, før du vælger en risikoprofil.','privatrådgiver formuerådgivning private banking finansiel rådgiver')

function skill(...args){track(...args,'skill')}
skill('finans','Finans fra bunden',2,0,'compass','Start med aktier, renter, afkast og risiko i enkle regneeksempler.',
  'marked rente+afkast risiko portefolje','Lav din første afkastoversigt','Fordel 1.000 fiktive kroner mellem to aktiver. Vælg en kursændring og en udbetaling for hvert aktiv.','Vis forskellen mellem kursafkast og samlet afkast for porteføljen.','begynder introduktion finansiering')
skill('python-sql','Python og SQL i finans',0,0,'code','Gå fra en tabel med handler til en reproducerbar afkastserie.',
  'data sql+python afkast tidsserier','Fra handel til tidsserie','Skab otte eksempelhandler over fire dage. Find den sidste pris pr. dag med SQL, og beregn tre afkast i Python.','Vis dine data, sorteringsreglen og beregningen for én dag i hånden.','pandas kode database')
skill('valuation','Værdiansættelse',1,1,'chart','Sammenlign en DCF-model med det, andre betaler for lignende virksomheder.',
  'regnskab rente+cashflow kapitalstruktur dcf+multipler','Prisinterval for et selskab','Vælg en fiktiv stabil årlig fri pengestrøm. Beregn nutidsværdien af de næste fem års betalinger ved tre afkastkrav. Sæt restværdien til nul.','Vis et interval og forklar, hvad en positiv restværdi ville betyde.','valuation discounted cash flow multipler')
skill('financial-ml','Machine learning og XAI',0,2,'nodes','Vurdér en klassifikationsmodel, forklar output og opdag datadrift.',
  'statistik data+python regression ml xai+modelrisiko','Udarbejd et modelkort','Tag udgangspunkt i et system, der markerer usædvanlige observationer. Beskriv mål, data, tidsopdeling og to slags fejl.','Vis én forklaring med en alternativ observation og en regel for, hvornår modellen bør genvurderes.','SHAP AI maskinlæring forklarlighed')
skill('fixed-income','Obligationer og renter',4,1,'bars','Forstå pris, kreditrisiko og reaktionen på en renteændring.',
  'rente makro+obligationer kredit+rentefoelsomhed stresstest','Sammenlign to obligationer','Sammenlign to obligationer med modificeret varighed på 2 og 8 år ved en rentestigning på 0,5 procentpoint.','Vis omtrentlige prisfald på 1 % og 4 %. Forklar, hvad der sker, hvis kreditspændet også ændrer sig.','fixed income duration kredit')
skill('derivatives','Derivater og afdækning',4,1,'wave','Brug futures og optioner til at undersøge, hvor meget risiko du kan fjerne.',
  'marked risiko+valuta futures+optioner hedging','Afdæk en valutabetaling','Vælg et beløb i USD. Sammenlign udgiften i kroner med og uden en aftalt fast kurs på halvdelen af beløbet.','Brug både en stigende og en faldende dollarkurs. Vis den resterende eksponering.','hedging derivatives')
skill('strategy','Backtesting',0,1,'layers','Formulér et signal og test det på senere data med omkostninger.',
  'afkast data+tidsserier signal backtest+handel','Test et signal uden bagklogskab','Registrér en regel i Radar. Notér tidspunktet og dine forventninger, før nye udfald kommer ind.','Skeln mellem det historiske resultat og den efterfølgende fremadtest. Beskriv dit stopkriterium.','strategi systematisk handel')
skill('accounts','Regnskab og budget',2,0,'file','Forbind resultat, balance og likviditet, og find årsagen til en afvigelse.',
  'regnskab cashflow+ratio budget kontrol+afvigelse','Afstem et kreditsalg','Vis et salg på 10.000 kr. med betaling måneden efter. Se bort fra moms, skat og vareforbrug.','Afstem ændringer i resultat, tilgodehavender og kontanter i begge måneder.','accounting controlling')
skill('portfolio-risk','Porteføljerisiko',3,1,'shield','Undersøg koncentration, usikkerhed og tab i ekstreme perioder.',
  'afkast statistik+risiko portefolje var+stresstest','Lav et risikokort','Opstil tre positioner og to scenarier i Radar. Beregn en grænse for det tab, du vil undersøge nærmere.','Beskriv hvilket scenarie der overskrider grænsen og forskellen mellem scenarietab og en statistisk tabsgrænse.','risikostyring VaR expected shortfall')

export const paths=routes
export const byPath=new Map(paths.map(p=>[p.id,p]))
export const url=(p,topic='')=>'#learning-paths/'+p.id+(topic?'/'+topic:'')
export function overlap(a,b){
  return {
    shared:a.ids.filter(k=>b.ids.includes(k)),
    left:a.ids.filter(k=>!b.ids.includes(k)),
    right:b.ids.filter(k=>!a.ids.includes(k))
  }
}
export function progress(p,done,projects){
  const count=p.ids.filter(id=>done.has(id)).length
  const next=p.ids.find(id=>!done.has(id))
  const finished=!next&&projects.has(p.id)
  return {count,next:next||'projekt',finished,percent:Math.round(100*(count+Number(projects.has(p.id)))/(p.ids.length+1))}
}
export function values(raw,index){
  if(!Array.isArray(raw))return []
  return [...new Set(raw.filter(key=>typeof key==='string'&&index.has(key)))]
}
const normal=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ø','o').replaceAll('æ','ae')
const searchIndex=new Map(paths.map(p=>[p.id,normal([p.title,p.area,p.intro,p.keywords,p.project,...p.ids.map(k=>byTopic.get(k).title)].join(' '))]))
export function matches(p,query){
  const index=searchIndex.get(p.id)
  return normal(query).trim().split(/\s+/).every(word=>index.includes(word)||index.includes(word.replaceAll('oe','o').replaceAll('aa','a')))
}
