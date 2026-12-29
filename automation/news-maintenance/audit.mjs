// Six deterministic, read-only roles; never fetch, ingest, retry or repair.
import {globalNewsSources,collectionKey,globalNewsMaxAge,globalNewsLanguages,newsArticleUrl,newsSourceCredit} from '../../global-news-sources.mjs'
import {mergeGlobalNews} from '../feeds/global-news.mjs'
import {publicSourceURL} from '../../public-source-link.mjs'
const hour=3600000,day=24*hour,reviewAge=180*day,minHours=12,maxRows=20,maxPlannedAttempts=120
const keys=['title','url','time','timeKind','author','lang','sourceId','regions','regionBasis']
const roles=['Health Monitor','Schema & Dedup Guardian','Rights Guardian','Budget Guardian','URL Scope Guardian','Coordinator']
const idOK=id=>typeof id==='string'&&/^[A-Za-z0-9_]{1,60}$/.test(id)
const timestamp=t=>Number.isSafeInteger(t)&&t>0&&t<=8640000000000000
const hostOK=h=>typeof h==='string'&&h.length<=253&&/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(h)
const present=t=>typeof t==='string'&&!!t.trim()
const reviewDate=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v))return null;const t=Date.parse(v);return timestamp(t)&&new Date(t).toISOString().slice(0,10)===v?t:null}
const actions={
 'registry-invalid':'Correct the reviewed registry contract before publication.', 'registry-duplicate':'Review duplicate source IDs or feed endpoints; keep one approved entry.',
 'rights-evidence-missing':'Obtain documented reuse/attribution evidence and a human review before enabling.', 'rights-recheck-due':'Recheck the original publisher terms before continuing; no automatic license decision.',
 'scope-invalid':'Review the fixed HTTPS publisher/feed path; do not follow the rejected URL.', 'unknown-collection':'Review the unexpected collection; do not publish unregistered news.',
 'budget-invalid':'Restore the approved 12-hour minimum interval and inspect the refresh scheduling.', 'aggregate-attempt-budget':'Reduce reviewed refresh cadence or remove additions before enabling; projected attempts including retry exceed the aggregate daily cap.', 'cache-invalid':'Inspect cached snapshot shape and timestamps before publishing.',
 'not-attempted':'Wait for the existing scheduled refresh or review the source configuration.', 'no-validated-data':'Review the cached attempt and parser/evidence; no extra automatic retry.',
 'newer-attempt-no-validation':'Previous validated data retained; inspect normal scheduled refresh.', 'overdue':'Check the existing refresh job; do not start extra polling.',
 'old-success':'Last validated retrieval is old; do not present it as live.', 'no-current-headlines':'No current retained headline; not proof that no news exists.',
 'retained-expired':'Expired retained metadata must not appear as current; inspect cache during normal refresh.', 'rows-invalid':'Inspect parser/schema; do not publish malformed rows.',
 'duplicate-url':'Inspect source merge and canonical link handling; no additional provider call.', 'row-url-invalid':'Inspect source scope; do not open or publish rejected links.',
 'row-rights-invalid':'Inspect author/credit evidence and renderer; no inferred permission.', 'row-limit':'Restore the per-edition retained headline cap.',
 'registry-unavailable':'Restore the reviewed registry or snapshot; no automated substitute.'
}
function add(list,role,code,severity,count=1){if(count>0)list.push({role,code,severity,count,next:actions[code]})}
function rowShape(row,s){
 if(!row||Object.keys(row).length!==keys.length||keys.some(k=>!Object.hasOwn(row,k))||!timestamp(row.time))return false
 try{return mergeGlobalNews(s,[],row.time,[row]).length===1}catch{return false}
}
export function auditNews({world,registry=globalNewsSources,at=Date.now(),planOnly=false}={}){
 if(!timestamp(at))throw TypeError('Invalid audit clock')
 const coordination=[],sources=[],ids=new Set(),endpoints=new Set(),known=new Set()
 if(!planOnly&&(!world||typeof world!=='object'||Array.isArray(world))||!Array.isArray(registry)||!registry.length){
  add(coordination,roles[5],'registry-unavailable','block');return finish(at,sources,coordination,planOnly)
 }
 for(const s of registry){
  const issues=[],id=idOK(s?.id)?s.id:null
  if(!id){add(coordination,roles[5],'registry-invalid','block');continue}
  if(ids.has(id)){add(coordination,roles[5],'registry-duplicate','block');continue}
  ids.add(id);const key=collectionKey(s);known.add(key)
  const periodOK=Number.isSafeInteger(s.periodHours)&&s.periodHours>=minHours
  const feed=hostOK(s.host)&&(s.feedHost===undefined||hostOK(s.feedHost))?publicSourceURL(s.url,[s.feedHost??s.host]):''
  if(!feed)add(issues,roles[4],'scope-invalid','block')
  else if(endpoints.has(feed))add(issues,roles[5],'registry-duplicate','block')
  else endpoints.add(feed)
  if(![s.publisher,s.label,s.kind].every(present)||!Object.hasOwn(globalNewsLanguages,s.lang)||typeof s.translateAllowed!=='boolean'||(s.authorRequired!==undefined&&typeof s.authorRequired!=='boolean'))add(issues,roles[5],'registry-invalid','block')
  const reviewed=reviewDate(s.reviewed)
  if(!reviewed||reviewed>at||!present(s.license)||!present(s.credit)||!publicSourceURL(s.rights)||!publicSourceURL(s.discovery)||(s.licenseUrl!==undefined&&!publicSourceURL(s.licenseUrl)))add(issues,roles[2],'rights-evidence-missing','block')
  else if(at-reviewed>=reviewAge)add(issues,roles[2],'rights-recheck-due','review')
  if(!periodOK)add(issues,roles[3],'budget-invalid','block')
  if(planOnly){sources.push({id,periodHours:periodOK?s.periodHours:null,plannedCallsPerDay:periodOK?24/s.periodHours:null,plannedHttpAttemptsPerDay:periodOK?48/s.periodHours:null,issues});continue}
  const g=world[key],rows=Array.isArray(g?.items)?g.items:[],attempted=g?.attempted,success=g?.success,due=g?.due
  const validClock=t=>t===null||t===0||timestamp(t)&&t<=at
  const validCache=!!g&&Array.isArray(g.items)&&validClock(attempted)&&validClock(success)&&(due===0||due===null||timestamp(due))&&(!success||!!attempted)&&(rows.length===0||!!success)
  if(!validCache)add(issues,roles[0],'cache-invalid','block')
  else{
   if(!attempted)add(issues,roles[0],'not-attempted','review')
   else if(!success)add(issues,roles[0],'no-validated-data','review')
   else if(attempted>success)add(issues,roles[0],'newer-attempt-no-validation','review')
   if(due&&at>due+3*hour)add(issues,roles[0],'overdue','review')
   if(success&&periodOK&&at-success>2*s.periodHours*hour)add(issues,roles[0],'old-success','review')
   if(attempted&&periodOK&&(!due||due<attempted+s.periodHours*hour))add(issues,roles[3],'budget-invalid','block')
  }
  if(rows.length>maxRows)add(issues,roles[3],'row-limit','block',rows.length-maxRows)
  let bad=0,badUrl=0,badRights=0,duplicates=0,expired=0,current=0;const urls=new Set()
  for(const row of rows){
   const time=timestamp(row?.time)?row.time:null
   const shapeOK=rowShape(row,s)&&!!time&&time<=at
   if(!shapeOK)bad++
   let canonical=null;try{canonical=newsArticleUrl(row?.url,s)}catch{}
   const urlOK=!!canonical&&!!publicSourceURL(row?.url,[s.host])
   if(!urlOK)badUrl++
   else if(urls.has(canonical))duplicates++;else urls.add(canonical)
   if(s.authorRequired&&!present(row?.author)||!present(newsSourceCredit(s,row??{})))badRights++
   if(shapeOK&&urlOK){if(at-time>globalNewsMaxAge)expired++;else current++}
  }
  add(issues,roles[1],'rows-invalid','block',bad);add(issues,roles[4],'row-url-invalid','block',badUrl);add(issues,roles[2],'row-rights-invalid','block',badRights);add(issues,roles[1],'duplicate-url','block',duplicates)
  add(issues,roles[1],'retained-expired','review',expired);if(!current)add(issues,roles[0],'no-current-headlines','review')
  sources.push({id,periodHours:periodOK?s.periodHours:null,plannedCallsPerDay:periodOK?24/s.periodHours:null,plannedHttpAttemptsPerDay:periodOK?48/s.periodHours:null,attempted:timestamp(attempted)&&attempted<=at?attempted:null,success:timestamp(success)&&success<=at?success:null,due:timestamp(due)?due:null,retained:rows.length,current,expired,issues})
 }
 const unknown=planOnly?0:Object.keys(world).filter(k=>k.startsWith('globalNews_')&&!known.has(k)).length
 add(coordination,roles[4],'unknown-collection','block',unknown)
 return finish(at,sources,coordination,planOnly)
}
function finish(at,sources,coordination,planOnly){
 const plannedAttempts=sources.length&&sources.every(s=>s.plannedHttpAttemptsPerDay!==null)?sources.reduce((n,s)=>n+s.plannedHttpAttemptsPerDay,0):null
 if(plannedAttempts!==null&&plannedAttempts>maxPlannedAttempts)add(coordination,roles[3],'aggregate-attempt-budget','block')
 const issues=[...coordination,...sources.flatMap(s=>s.issues)],block=issues.filter(x=>x.severity==='block').length,review=issues.filter(x=>x.severity==='review').length
 return {version:1,scope:planOnly?'registry-plan-only':'registry-and-cached-snapshot',at:new Date(at).toISOString(),status:block?'blocked':review?'review-required':'no-blocking-findings',roles,summary:{sources:sources.length,blockingChecks:block,reviewChecks:review,withCurrent:planOnly?null:sources.filter(s=>s.current>0).length,withoutValidatedRetrieval:planOnly?null:sources.filter(s=>!s.success).length,plannedCallsPerDay:sources.length&&sources.every(s=>s.plannedCallsPerDay!==null)?sources.reduce((n,s)=>n+s.plannedCallsPerDay,0):null,plannedHttpAttemptsPerDay:plannedAttempts,maxPlannedHttpAttemptsPerDay:maxPlannedAttempts,addedNetworkCalls:0},sources,coordination,limits:['Cached published metadata only; no live provider check, HTTP status, actual quota measurement or verification of truth.','Review date and stated license are documentary metadata, not legal certification or a guarantee of perpetual free access.','Planned calls/day counts due refreshes; planned HTTP attempts/day includes one bounded transient retry per due refresh. This is a cadence estimate, not observed traffic, a strict rolling-window guarantee or monetary cost. No new retries.','No automatic source addition, unreviewed scraping, paid service, private data, individual tracking, or deployment.']}
}
