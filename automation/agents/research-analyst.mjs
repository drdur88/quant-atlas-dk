import {knowledge} from './knowledge.mjs'
const policy=knowledge.researchAnalyst
// Abstracts are processed at ingestion. Only identifiers from this vocabulary
// can reach the stored dataset. A cue records a mention, never an effect.
const themes = [
  ['energy', 'Energi', 'energi', /\b(?:oil prices?|brent|WTI|crude oil|natural gas|energy (?:markets?|prices?|futures)|electricity (?:markets?|prices?|futures)|power prices?)\b/i],
  ['fx', 'Valuta', 'valutakurser', /\b(?:FX|forex|foreign exchange|exchange rates?|currency markets?|USD.?JPY|EUR.?USD)\b/i],
  ['crypto', 'Krypto', 'kryptoaktiver', /\b(?:bitcoin|BTC|ether|ethereum|ETH|solana|crypto(?:currenc(?:y|ies))?|digital assets?)\b/i],
  ['momentum', 'Momentum', 'momentum', /\b(?:momentum|trend[ -]following|price persistence)\b/i],
  ['volatility', 'Volatilitet', 'volatilitet', /\b(?:volatilit(?:y|ies)|VIX|GARCH|realized variance)\b/i],
  ['forecast', 'Kursprognoser', 'prognoser for priser eller afkast', /\b(?:(?:prices?|returns?|market|directional|stock|equity|exchange rate) (?:forecast\w*|predict\w*)|(?:predict\w*|forecast\w*) (?:\w+ ){0,3}(?:prices?|returns?|direction)|next.day direction)\b/i]
]
const methods = [
  ['ridge','ridge-regression',/\bridge regression\b/i],
  ['garch','GARCH-modeller',/\b(?:[et]?garch)\b/i],
  ['heston','Heston-modeller',/\bHeston\b/i],
  ['stoch','stokastisk volatilitet',/\bstochastic volatility\b/i],
  ['transition','regression med glidende regimeskift',/\bsmooth transition regression\b/i],
  ['forest','random forest',/\brandom forests?\b/i],
  ['boost','boosting',/\b(?:gradient boosting|XGBoost|LightGBM)\b/i],
  ['neural','neurale netværk',/\b(?:deep learning|neural|transformers?|LSTM|autoencoders?)\b/i],
  ['ml','maskinlæring',/\bmachine learning\b/i],
  ['regime','regimeskift',/\bregime[ -](?:aware|switching|shift)\b/i],
  ['bayes','bayesianske metoder',/\bBayesian\b/i],
  ['simulation','Monte Carlo-simulering',/\bMonte Carlo\b/i],
  ['linear','lineær regression',/\blinear regression\b/i]
]
const readingQuestions = {
  energy:'Kontrollér, hvornår leveringspriserne var kendt.',
  fx:'Kontrollér, om kurserne gælder samme tidspunkt og valutapar.',
  crypto:'Kontrollér, om data kommer fra samme børs og tidsinterval.',
  momentum:'Se efter handelsomkostninger og valg af periode.',
  volatility:'Se efter, hvordan udsving måles og over hvilken periode.',
  forecast:'Kontrollér, om testen bruger data fra en senere periode.'
}
const checks = [
  ['future','test på tilbageholdte data',/\b(?:out[ -]of[ -]sample|hold[ -]?out|walk[ -]forward|forward test)\b/i],
  ['cost','handelsomkostninger',/\b(?:transaction|trading) costs?\b/i],
  ['benchmark','en sammenligningsmodel',/\b(?:benchmark|baseline)(?:s| models?)?\b/i],
  ['bias','risiko for datalækage',/\b(?:look[ -]ahead bias|data leakage)\b/i],
  ['correct','korrektion for flere test',/\b(?:multiple testing correction|false discovery rate)\b/i]
]
const concepts = [...themes.map(([id,,name,re])=>[id,name,re]), ...methods, ...checks]
const scan = text => concepts.filter(([,,re])=>re.test(text)).map(([id])=>id)

export function abstractCues(text) {
  if(typeof text!=='string')return null
  const body=text.slice(0,policy.maxAbstractChars).replace(/<[^>]{1,400}>/g,' ').replace(/\s+/g,' ').trim()
  if(body.length<policy.minAbstractChars||/^(?:withdrawn|removed|no abstract available)\b/i.test(body))return null
  return scan(body)
}

const day=86400000
function screen(row,now){
  if(!row||typeof row.title!=='string'||typeof row.url!=='string'||typeof row.date!=='string')return null
  const title=row.title.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()
  if(!title||title.length>420||/[<>]/.test(title)||/^(?:withdrawn|correction|errata?|erratum|retraction|editorial|corrigendum)\b/i.test(title))return null
  const date=row.date,at=Date.parse(date)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==date||at>now||now-at>policy.maxPaperAgeDays*day)return null
  const preprint=/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}(?:v[1-9]\d*)?$/.test(row.url)
  if(!preprint&&!/^https:\/\/doi\.org\/10\.\d{4,9}\/[-a-zA-Z0-9._;()/:]+$/.test(row.url))return null
  if(row.url.length>512||/\s|\/\.{1,2}(?:\/|$)/.test(row.url))return null
  const venue=preprint?'arXiv':typeof row.venue==='string'&&!/[<>\n\r]/.test(row.venue)?row.venue.slice(0,100):'Tidsskrift'
  const type=preprint?'Preprint':'Tidsskrift'
  const fromTitle=new Set(scan(title))
  const cues=Array.isArray(row.cues)?row.cues:null
  const fromAbstract=new Set(concepts.filter(([id])=>cues?.includes(id)).map(([id])=>id))
  const tags=new Set([...fromTitle,...fromAbstract])
  return {title,url:row.url,date,at,venue,type,fromTitle,fromAbstract,tags,abstract:cues!==null}
}
function describe(p,theme){
  const has=(group,set)=>group.filter(([id])=>set.has(id))
  const join=list=>list.slice(0,2).map(([,name])=>name).join(' og ')
  const inTitle=p.fromTitle.has(theme[0])
  const topics=has(themes,inTitle?p.fromTitle:p.fromAbstract)
  const names=[theme,...topics.filter(([id])=>id!==theme[0])].slice(0,2).map(t=>t[2]).join(' og ')
  let summary=(inTitle?'Titlen':'Resuméet')+' omtaler '+names+'.'
  const extra=has(themes,p.fromAbstract).filter(([id])=>!p.fromTitle.has(id))
  if(inTitle&&extra.length)summary+=' Resuméet nævner også '+extra[0][2]+'.'
  const a=has(methods,p.fromAbstract),t=has(methods,p.fromTitle),c=has(checks,p.fromAbstract)
  let method=a.length?'Resuméet nævner '+join(a)+'.':t.length?'Titlen nævner '+join(t)+'.':'Metoden er ikke identificeret.'
  if(c.length)method+=' Resuméet omtaler '+join(c)+'.'
  else method+=' '+readingQuestions[theme[0]]
  const {title,url,date,venue,type}=p
  return {title,url,date,venue,type,theme:theme[1],summary,method,scope:p.abstract?'Titel og resumé':'Kun titel'}
}

// IDF over all eligible records, including non-candidates. More specific
// topics, recent dates and validation cues rank higher. Only the first pass
// enforces theme diversity. No market returns enter the selection.
export function reviewPapers(papers,now=Date.now()){
  const input=Array.isArray(papers)?papers:papers?.items
  if(!Array.isArray(input)||!Number.isFinite(now))return {screened:0,abstracts:0,items:[]}
  const seen=new Set(),pool=[]
  const rows=input.map(row=>screen(row,now)).filter(Boolean)
    .sort((a,b)=>Number(a.type==='Preprint')-Number(b.type==='Preprint')||b.at-a.at||a.url.localeCompare(b.url))
  for(const p of rows){
    const id=p.url.toLowerCase().replace(/(arxiv\.org\/abs\/\d+\.\d+)v\d+$/,'$1')
    const key=p.title.toLowerCase().replace(/[^\p{L}\d]/gu,'')
    if(!key||seen.has(id)||seen.has(key))continue
    seen.add(id)
    seen.add(key)
    pool.push(p)
  }
  const freq=new Map()
  for(const p of pool)for(const tag of p.tags)freq.set(tag,(freq.get(tag)||0)+1)
  const idf=id=>1+Math.log((1+pool.length)/(1+freq.get(id)))
  const ranked=[]
  for(const p of pool){
    const relevant=themes.filter(([id])=>p.tags.has(id))
    const primary=relevant.find(([id])=>p.fromTitle.has(id))||relevant[0]
    if(!primary)continue
    const weight=relevant.reduce((sum,[id])=>sum+idf(id)*(p.fromTitle.has(id)?1:0.4),0)
    const evidence=Number(p.abstract)+Number(methods.some(([id])=>p.tags.has(id)))+
      Number(checks.some(([id])=>p.fromAbstract.has(id)))
    const score=(weight+evidence)/(1+(now-p.at)/(policy.recencyDays*day))
    ranked.push({p,primary,score})
  }
  ranked.sort((a,b)=>b.score-a.score||b.p.at-a.p.at||a.p.url.localeCompare(b.p.url))
  const unique=new Set(),first=[],rest=[]
  for(const entry of ranked){
    const id=entry.primary[0]
    if(unique.has(id))rest.push(entry)
    else {unique.add(id);first.push(entry)}
  }
  const items=[...first,...rest].slice(0,policy.maxItems).map(({p,primary})=>describe(p,primary))
  return {screened:pool.length,abstracts:pool.filter(p=>p.abstract).length,items}
}
