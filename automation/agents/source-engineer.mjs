import {marketSourceHold} from '../../market-source-holds.mjs'
import {knowledge} from './knowledge.mjs'
const policy=knowledge.sourceEngineer
import {relatedProviders} from './source-search.mjs'
import {alt} from '../feeds/alt.mjs'
import {cryptoFeeds} from '../feeds/crypto.mjs'
import {derivs} from '../feeds/derivs.mjs'
import {fund} from '../feeds/fund.mjs'
import {macro} from '../feeds/macro.mjs'
import {newMarkets} from '../feeds/new-markets.mjs'
import {newResearch} from '../feeds/new-research.mjs'
import {publicSources} from '../feeds/public-sources.mjs'

// Only use repo-controlled names and suggestions. Provider responses, request
// URLs, credentials and exception text must never enter a public report.
const readers={alt,crypto:cryptoFeeds,derivs,fund,macro,'new-markets':newMarkets,'new-research':newResearch}
const adapters=new Map()
for(const [file,group] of Object.entries(readers)){
  for(const [id,spec] of Object.entries(group))adapters.set(Number(id),{file,spec})
}
const hints={
  11:'Sammenlign EIA-tabellen RWTCD med regnearket RWTCd i USD pr. tønde.',
  13:'Sammenlign PRIS01 med OECD, alle varer og tjenester, 2025 = 100.',
  18:'Kontrollér BIS-filen WS_CBPOL og rækken M.US for månedsrenten.',
  24:'Sammenlign BLS A-1 med to på hinanden følgende ALFRED-udgivelser. Bevar første observation.',
  32:'Sammenlign årliggjort kvartalsvækst med FRED A191RL1Q225SBEA.',
  38:'Sammenlign Census med den sæsonkorrigerede FRED-serie RSAFS.',
  59:'Bekræft både active og plc i Companies House før optælling.',
  70:'Sammenlign DK1 med DayAheadPriceEUR fra Energinet pr. leveringskvarter.',
  71:'Kontrollér producentprisen i USDA ERS, tabel 9, i USD pr. bushel.',
  73:'Kontrollér månedsrækken International hos Baker Hughes. Bevar det daterede tal, indtil automatisk adgang virker.',
  79:'Sammenlign PortWatch med ArcGIS Hub for chokepoint1. Medtag dage med nul skibe.',
  88:'Kontrollér previous_day1 hos Open-Meteo med gyldighedstimer i UTC.'
}

// The HTTP client already retries idempotent reads. Allow a second pass only
// for reviewed single public GET adapters, never on a provider HTTP response
// (including Retry-After) or when a previous run reported the same outage.
const singleRead=new Set([1,6,7,15,21,25,26,28,29,30,33,36,49,50,53,83,84,85,86,88,92,93,94,98])
const transport=new Set(['Tidsgrænse nået','Forbindelsen mislykkedes'])
function eligible(feed,before,previous,now){
  return !marketSourceHold(feed.id)&&singleRead.has(feed.id)&&!adapters.get(feed.id)?.spec.secret&&!feed.secret&&!feed.publicAlternative&&
    transport.has(feed.reason)&&Number.isSafeInteger(feed.attempted)&&feed.attempted>0&&
    feed.attempted<=now&&now-feed.attempted<=policy.retryWindowMinutes*60000&&
    (!previous||(Number.isSafeInteger(previous.now)&&feed.attempted>previous.now))&&
    (!before||(before.status==='ok'&&feed.attempted>(before.attempted??0)))
}

function diagnose({reason}){
  if(reason==='HTTP 429')return ['rate_limit','Udbyderen begrænser antallet af kald (HTTP 429).','Respektér udbyderens ventetid, og kontrollér intervallet mellem kald.']
  if(reason==='HTTP 401'||reason==='HTTP 403')return ['access_denied','Udbyderen afviser adgang ('+reason+').','Afklar tilladelsen til automatisk hentning.']
  if(reason==='HTTP 404'||reason==='HTTP 410')return ['endpoint','Adresse eller datasæt mangler ('+reason+').','Bekræft udbyderens aktuelle adresse og seriespecifikation før et skift.']
  if(transport.has(reason)||(typeof reason==='string'&&/^HTTP 5\d\d$/.test(reason)))return ['transport',reason+'.','Afvent næste planlagte hentning. Kontrollér tjenestens drift ved gentagne fejl.']
  if(reason==='Filen er for stor')return ['size','Filen overstiger størrelsesgrænsen.','Afgræns udtrækket til seriens relevante perioder.']
  if(reason==='Uventet dataformat'||reason==='Ingen gyldige observationer')return ['schema',reason+'.','Test kolonner, enheder og datoer mod et eksempel fra udbyderen.']
  return ['fetch_failed','Hentningen mislykkedes.','Genskab fejlen med en test af den valgte kilde.']
}

// Model scores can change the order of eligible reads, never their eligibility
// or the two-read budget. Missing history gives a neutral score.
function rank(estimate,id){
  const score=estimate?.(id)
  return Number.isFinite(score)&&score>=0&&score<=1?score:0.5
}

export async function repairSources({snapshot,previous,now=snapshot?.now,retry,recoveryEstimate}){
  const findings=[]
  const metrics={checked:0,errors:0,gated:0,retried:0,repaired:0,recovered:0,alternatives:0}
  const prior=new Map((Array.isArray(previous?.feeds)?previous.feeds:[]).map(f=>[f?.id,f]))
  const feeds=new Map()
  for(const feed of Array.isArray(snapshot?.feeds)?snapshot.feeds:[]){
    const id=feed?.id
    if(!Number.isSafeInteger(id)||id<0)continue
    // Ambiguous feed IDs belong to the structural checks, never the retry queue.
    feeds.set(id,feeds.has(id)?null:feed)
  }
  const attempts=new Map()
  if(typeof retry==='function'){
    const queue=[]
    for(const [id,feed] of feeds){
      if(feed?.status==='error'&&eligible(feed,prior.get(id),previous,now))queue.push({id,score:rank(recoveryEstimate,id)})
    }
    for(const {id} of queue.sort((a,b)=>b.score-a.score).slice(0,policy.retryBudget)){
      let success=false
      try{success=await retry(id)===true}catch{/* Never publish callback details. */}
      attempts.set(id,success)
    }
    metrics.retried=attempts.size
  }
  for(const [id,feed] of feeds){
    if(!feed)continue
    metrics.checked++
    const before=prior.get(id)
    const reader=adapters.get(id)
    const alternative=Boolean(feed.publicAlternative&&publicSources[id])
    if(alternative)metrics.alternatives++
    const name=reader?.spec.label||'Kilde '+id
    const file=alternative?'public-sources':reader?.file||'engine'
    function report(severity,code,message,action){
      findings.push({agent:'Source Engineer',severity,code,feedId:id,message:name+'. '+message,action})
    }
    const hold=marketSourceHold(id)
    if(hold){
      if(hold.status==='key')metrics.gated++;else metrics.errors++
      report('warning','publication_hold',hold.limitation,hold.action)
      continue
    }
    if(attempts.get(id)){
      metrics.repaired++
      report('info','retry_succeeded','Ekstra hentning lykkedes.','Følg næste planlagte hentning.')
      continue
    }
    if(feed.status==='ok'){
      if(['error','key'].includes(before?.status)&&feed.success>=feed.attempted&&feed.success>previous.now){
        metrics.recovered++
        report('info','recovered','Kilden leverer data igen.','Følg næste planlagte hentning.')
      }else if(before?.status==='ok'&&alternative!==Boolean(before.publicAlternative)){
        report('info','reader_changed',alternative?'Den offentlige reservekilde er taget i brug.':'Den primære kilde er taget i brug igen.',
          hints[id]||'Sammenlign overlappende perioder efter skiftet.')
      }
      continue
    }
    if(feed.status==='key'){
      metrics.gated++
      report('warning','access_required','Automatisk adgang mangler.',
        id===52?'Afklar FINRA TRACE-adgang og ret til deling før aktivering. Bevar adgangsmarkeringen indtil da.':
        'Kontrollér den tilknyttede adgang i GitHub Actions og en eventuel offentlig reserve i automation/feeds/public-sources.mjs.')
      continue
    }
    if(feed.status!=='error')continue
    metrics.errors++
    const [code,message,action]=diagnose(feed)
    const change=attempts.has(id)?' Ekstra hentning mislykkedes.':before?.status==='ok'?' Nyt udfald.':
      before?.status==='error'&&feed.attempted>before.attempted?' Fejl ved endnu en hentning.':''
    const providers=['schema','endpoint','transport'].includes(code)?relatedProviders(id):[]
    const suggestion=providers.length?'Beslægtede kilder i kataloget til manuel kontrol af måling, periode og enhed er '+
      providers.map(hit=>hit.name).join(' og ')+'. Ingen automatisk udskiftning.':''
    const patch=code==='schema'?'Tilføj en test med det nye svarformat, og tilpas læseren for serie '+id+' i ':
      code==='endpoint'?'Opdatér adressen og test serie '+id+' i ':'Se '
    report('warning',code,message+change,[action,hints[id],patch+'automation/feeds/'+file+'.mjs.',suggestion].filter(Boolean).join(' '))
  }
  return {findings,metrics}
}
