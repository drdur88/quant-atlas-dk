import {existsSync,readFileSync,writeFileSync,appendFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {reviewPapers} from './research-analyst.mjs'
import {availableMarkets,generate} from './hypothesis-generator.mjs'
import {walkForward,errors,fitStrategy} from './strategy-scientist.mjs'
import {explain} from './explainable-ai.mjs'
import {challenge} from './devils-advocate.mjs'
import {knowledge,checkResearchEvidence,summarizeLearning} from './knowledge.mjs'

const hour=3600000,version=1
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const unique=rows=>new Set(rows.map(r=>r.time)).size===rows.length
const valid=x=>Number.isFinite(x)&&x>=0
const check=(condition,message)=>{if(!condition)throw Error('Forskningsrapport · '+message)}

// A new forecast is committed by the Pages job before a later run can score it.
// A missing hour is never scored against a different interval. Repeated builds
// keep the first record for each deadline, including its initial reference.
export function follow(previous=[],markets,studies,at){
  const ledger=previous.map(item=>({...item}))
  const seen=new Set()
  for(const entry of ledger){
    const key=entry.id+'/'+entry.time
    check(!seen.has(key)&&Number.isSafeInteger(entry.issued)&&Number.isSafeInteger(entry.time)&&
      entry.issued<entry.time-hour&&entry.issued<=at&&valid(entry.baseline)&&valid(entry.prediction)&&
      (entry.actual===null||valid(entry.actual)&&Number.isSafeInteger(entry.checked)&&entry.time<=entry.checked&&entry.checked<=at),
      'Ugyldig tidligere prognose')
    seen.add(key)
    if(entry.actual!=null||entry.time>at)continue
    const asset=markets.find(m=>m.id===entry.id&&m.hourly)
    const result=asset?.moves?.find(m=>m.time===entry.time&&m.start===entry.time-hour)
    if(result&&valid(result.value)){
      entry.actual=result.value
      entry.checked=at
    }
  }
  for(const study of studies.filter(s=>s.hourly)){
    const {id,origin,explanation:{prediction},baseline,peer}=study
    const time=origin+2*hour
    check(Number.isSafeInteger(origin)&&valid(prediction)&&valid(baseline),'Ugyldig ny prognose')
    if(origin>at||time-hour-at<knowledge.ledger.minimumLeadMinutes*60000||ledger.some(r=>r.id===id&&r.time===time))continue
    ledger.push({id,issued:at,time,prediction,baseline,peer,actual:null})
  }
  const counts=new Map()
  return ledger.reverse().filter(row=>{
    counts.set(row.id,(counts.get(row.id)||0)+1)
    return counts.get(row.id)<=knowledge.ledger.maxRecordsPerMarket
  }).reverse()
}

function study(asset,universe){
  const {id,label,hourly,count,source,sourceUrl}=asset
  const {rows,cut,latest,names,question,alternatives,peer}=generate(asset,universe)
  const test=walkForward(rows,cut)
  const model=fitStrategy(rows,latest.x)
  const explanation=explain({...model,names,threshold:model.baseline})
  check(unique(test)&&test.length>=knowledge.devilsAdvocate.minTestRows&&test.every(r=>r.origin<r.time&&[r.prediction,r.actual,r.baseline].every(valid)),
    'Fejl i testperioden for '+id)
  const sum=explanation.contributions.reduce((a,b)=>a+b.effect,explanation.base)
  check(valid(model.prediction)&&Math.abs(sum-model.prediction)<knowledge.explainableAI.additivityTolerance,'SHAP-bidrag stemmer ikke for '+id)
  return {id,label,hourly,count,source,sourceUrl,question,peer,alternatives,validationEnd:rows[cut-2].time,
    origin:latest.origin,baseline:model.baseline,imputed:latest.x[2]==null,explanation,
    ...errors(test),test}
}

export function buildResearch({status,energy,papers},previous=null){
  const at=status.now
  check(Number.isSafeInteger(at)&&at>0&&energy.now===at,'Kilderne har forskellige udtrækstider')
  if(previous)check(previous.version===version&&previous.at<=at&&Array.isArray(previous.ledger),
    'Kontrollér seneste udgivelse og protokol')
  const literature=reviewPapers(papers,at)
  const universe=availableMarkets({status,energy})
  const skipped=universe.filter(s=>s.reason).map(({id,label,reason})=>({id,label,reason}))
  const studies=universe.filter(m=>m.moves).map(m=>study(m,universe))
  const reviews=challenge(studies)
  for(const [i,s] of studies.entries()){
    const review=reviews[i]
    check(review.id===s.id&&review.adjusted>=review.p&&review.adjusted<=1,'Ugyldig statistisk kontrol')
    s.review=review
    checkResearchEvidence(s,at)
  }
  const ledger=follow(previous?.ledger,universe,previous?.at===at?[]:studies,at)
  const report={version,at,studies,skipped,ledger,literature}
  // Independence from locale and fast serialization for the browser.
  return JSON.parse(JSON.stringify(report,(_,v)=>{
    if(typeof v!=='number')return v
    check(Number.isFinite(v),'Ikke-endeligt tal')
    return Number.isInteger(v)?v:Number(v.toPrecision(11))
  }))
}

export function publishResearch(data,{directory='history',summary=process.env.GITHUB_STEP_SUMMARY}={}){
  const file=join(directory,'research.json')
  const report=buildResearch(data,existsSync(file)?read(file):null)
  const {studies,literature,ledger}=report
  const n=studies.reduce((sum,s)=>sum+s.test.length,0)
  const robust=studies.filter(s=>s.review.verdict==='Robust i historisk test').length
  const output='Research Analyst · '+literature.screened+' artikler, '+literature.abstracts+' med resumé.\n\n'+
    'Hypothesis Generator · '+studies.length+' hypoteser. Strategy Scientist · '+n+' historiske prognoser.\n\n'+
    'Explainable AI · '+studies.length+' SHAP-forklaringer. Devil’s Advocate · '+robust+' bestod alle kontroller.\n\n'+
    'Registrerede prognoser med senere observation · '+ledger.filter(s=>s.actual!=null).length+' af '+ledger.length+'.'
  writeFileSync(file+'.tmp',JSON.stringify(report)+'\n')
  renameSync(file+'.tmp',file)
  const learning=summarizeLearning(ledger)
  const feedback='\n\nFælles agentprotokol: '+knowledge.version+'. Fejlmåling pr. marked (ikke handelsafkast):\n'+
    (learning.length?learning.map(row=>'  '+row.id+': '+row.scored+' afgjorte, '+row.unscored+
      ' uden observeret udfald'+(row.scored?'; MAE '+row.modelMAE.toFixed(5)+' mod '+row.baselineMAE.toFixed(5):'')).join('\n'):'  Intet afgjort prognosegrundlag endnu.')
  console.log(output+feedback)
  if(summary)appendFileSync(summary,'\n## [Forskningsrapport](https://drdur88.github.io/quant-atlas-dk/#radar/analyser)\n\n'+output+feedback+'\n')
  return report
}

// Offline, read-only replay on exactly the repository's versioned input.
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const file='history/research.json'
  const status=read('status.json')
  const previous=existsSync(file)?read(file):null
  const result=buildResearch({status,energy:read('energy.json'),papers:read('papers.json')},
    {version,at:status.now,ledger:previous?.ledger??[]})
  process.stdout.write(JSON.stringify(result)+'\n')
}
