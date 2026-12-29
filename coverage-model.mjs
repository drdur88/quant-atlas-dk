// Fixed 100 km samples, independent of any visitor's location or personal preferences.
export const sites=[
  ['sound','Øresund',55.85,12.75,10],['suez','Suez',30.005,32.55,1],['singapore','Singapore',1.295,103.854,5],
  ['nyc','New York',40.72,-74],['rotterdam','Rotterdam',51.922,4.215],['gibraltar','Gibraltar',35.942,-5.755,8],
  ['panama','Panama',9.121,-79.767,2],['la','Los Angeles',33.756,-118.244],['santos','Santos',-23.917,-46.337],
  ['cape','Cape Town',-33.918,18.43,7],['dubai','Dubai',24.999,55.078],['mumbai','Mumbai',18.917,72.94],
  ['tokyo','Tokyo',35.606,139.793],['shanghai','Shanghai',31.192,121.644],['melbourne','Melbourne',-37.828,144.918],
  ['dover','Dover',51.03,1.506,9]
].map(([id,name,lat,lon,passage])=>({id,name,lat,lon,passage}))

export const channels=['ship','plane']
export function validExposure(x){
  return x===null||Array.isArray(x)&&x.length===3&&
    Number.isSafeInteger(x[0])&&x[0]>=0&&x[0]<=1e6&&
    (x[0]===0?x[1]===null:Number.isFinite(x[1])&&x[1]>=0&&x[1]<=300)&&
    Number.isSafeInteger(x[2])&&x[2]>0
}
export function archive(doc){
  if(doc?.version!==1||(doc.retryUntil!==undefined&&(!doc.retryUntil||typeof doc.retryUntil!=='object'||Array.isArray(doc.retryUntil)||!Object.entries(doc.retryUntil).every(([k,v])=>channels.includes(k)&&Number.isSafeInteger(v)&&v>0&&v<9e15)))||!Array.isArray(doc.frames)||!doc.frames.every((f,i)=>
    Number.isSafeInteger(f.at)&&f.at>0&&f.at<9e15&&(!i||doc.frames[i-1].at<f.at)&&
    sites.every(({id})=>Array.isArray(f.rows?.[id])&&f.rows[id].length===2&&f.rows[id].every(x=>validExposure(x)&&(!x||Math.abs(x[2]-f.at)<180000)))
  ))throw Error('Ugyldige dækningsdata')
  return doc
}

// A valid empty sample is zero received fresh positions, not zero traffic.
// Null means no validated observation (not necessarily no HTTP response).
export function coverageReading(sample,previous){
 if(!validExposure(sample)||sample===null)return {state:'unavailable',count:null,age:null,delta:null}
 const count=sample[0],prior=validExposure(previous)&&previous!==null?previous[0]:null
 return {state:count===0?'no_fresh_positions':'positions_received',count,age:sample[1],delta:prior===null?null:count-prior}
}
// Open Waters' Dec 17 notice gives a calendar day, not the exact cutover
// hour. Classify by UTC date for analytical purposes only. This records the
// announced source regime, not proof of actual source composition or traffic.
export const AIS_CHANGE_AT=Date.UTC(2027,0,1)
export const AIS_CHANGE_NOTICE='https://openwaters.io/updates/ais-coverage-is-changing/'
const aisSources=new Set(['aishub','station','udp','digitraffic','kystverket','barentswatch'])
// Only explicitly allowlisted source tags; no unknown tag is considered safe.
// AISHub's announced redistribution restriction is conservatively respected
// from the analytical UTC date regardless of the observation's own age.
export function allowedAISSource(source,now=Date.now()){
 if(typeof source!=='string')return false
 const tag=source.split(':')[0]
 return aisSources.has(tag)&&(tag!=='aishub'||Number.isFinite(now)&&now<AIS_CHANGE_AT)
}
export const AIS_REGIME_BEFORE='openwaters_foer_2027-01-01'
export const AIS_REGIME_AFTER='openwaters_fra_2027-01-01_anmeldt'
export function coverageRegime(kind,sample,frameAt){
 if(kind!=='ship')return null
 const reference=validExposure(sample)&&sample!==null?sample[2]:frameAt
 if(!Number.isSafeInteger(reference)||reference<=0)return null
 return {id:reference<AIS_CHANGE_AT?AIS_REGIME_BEFORE:AIS_REGIME_AFTER,reference,
  referenceType:validExposure(sample)&&sample!==null?'lokal_hentetid':'arkivets_stikproevetid'}
}
export function coveragePair(kind,sample,previous,frameAt,previousAt){
 const reading=coverageReading(sample,previous)
 const regime=coverageRegime(kind,sample,frameAt),prior=coverageRegime(kind,previous,previousAt)
 const crossed=regime&&prior&&regime.id!==prior.id
 const comparison=crossed?'ikke_sammenlignelig_kildeskift':!Number.isSafeInteger(previousAt)?'ingen_tidligere_stikproeve':
  reading.delta===null?'ingen_valideret_maaling_i_par':'to_validerede_stikproever'
 return {...reading,delta:crossed?null:reading.delta,regime,comparison}
}
export function coverageFreshness(doc,now=Date.now()){
 const latest=archive(doc).frames.at(-1)?.at
 if(!Number.isFinite(latest)||!Number.isFinite(now)||latest>now)return {latest:null,ageMinutes:null,overdue:false}
 const ageMinutes=Math.floor((now-latest)/60000)
 return {latest,ageMinutes,overdue:ageMinutes>360}
}
