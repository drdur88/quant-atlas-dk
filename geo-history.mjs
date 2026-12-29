import {newsRegime} from './legacy-news-rights.mjs'
// One observation per UTC day. Frame times are when QuantAtlas had the
// information, not the dates to which individual measurements refer.
export const DAY=86400000
export const geography={Europa:[18,51],Asien:[100,34],Mellemøsten:[47,28],Amerika:[-83,16],Afrika:[21,2],Oceanien:[148,-24]}
export const categories={passages:'Skibsruter',ports:'Havneimport',oil:'Olie · USA',gas:'Naturgas · USA',euGas:'Gaslagre · EU',banks:'Centralbanker'}
export const dateKey=t=>new Date(t).toISOString().slice(0,10)
export const topic=/\b(wars?|warfare|conflict\w*|missiles?|airstrikes?|strikes? on|drones?|sanctions?|embargo\w*|blockade\w*|tariffs?|clashes|ceasefire|truce|invasion|military|troops?|attacks?|coup|tensions?|nuclear|hostages?|krig\w*|konflikt\w*|våbenhvile\w*|angreb\w*|sanktion\w*|toldkrig\w*|militær\w*)\b/i
export function coverage(news,at){
  const seen=new Set(),urls=new Set()
  const items=(news?.items||[]).filter(s=>{
    if(!s.title||!s.source||!Number.isFinite(s.time)||s.time>at||s.time<=at-DAY)return false
    const title=s.title.toLowerCase().trim()
    if(seen.has(title)||s.url&&urls.has(s.url))return false
    seen.add(title);urls.add(s.url)
    return true
  })
  const groups={}
  for(const name of Object.keys(geography)){
    const hits=items.filter(s=>s.region===name&&topic.test(s.title))
    groups[name]=[hits.length,new Set(hits.map(s=>s.source)).size]
  }
  return {total:items.length,groups,success:news?.success??null,...(news?.regime?{regime:news.regime,geoComparable:news.geoComparable===true}:{})}
}
function median(values){
  const sorted=values.slice().sort((a,b)=>a-b),mid=sorted.length>>1
  return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2
}
function robust(values,current,floor){
  const typical=median(values)
  const scale=Math.max(floor,1.4826*median(values.map(v=>Math.abs(v-typical))))
  return {current,typical,scale,z:(current-typical)/scale}
}
function eligible(f){
  return f?.news?.geoComparable!==false&&f?.news?.total>=30&&f.news.success>0&&f.news.success<=f.at+60000&&f.at-f.news.success<=6*3600000
}
// A one-sided, volume-normalised attention indicator. Neither conflict
// probability nor causal inference. No current/future frame in the baseline.
export function newsSignals(frames,at){
  const frame=frames.findLast(f=>f.at<=at)
  if(!frame)return []
  const days=new Map()
  for(const past of frames)if(past.at>=frame.at-31*DAY&&dateKey(past.at)<dateKey(frame.at)&&newsRegime(past.news)===newsRegime(frame.news)&&eligible(past))days.set(dateKey(past.at),past)
  const history=[...days.values()].slice(-30)
  return Object.entries(geography).map(([name,[lon,lat]])=>{
    const [count,sources]=frame.news.groups[name]
    const rows=history.filter(f=>f.news.groups[name])
    const total=frame.news.total,share=total?100*count/total:null
    const base={name,id:name,lon,lat,at:frame.at,total,sources,count,share,days:rows.length,score:null,flag:false,regime:newsRegime(frame.news),geoComparable:frame.news.geoComparable!==false}
    if(!eligible(frame)||rows.length<7)return base
    const volume=robust(rows.map(f=>100*f.news.groups[name][0]/f.news.total),share,Math.max(1,100/total))
    const breadth=robust(rows.map(f=>f.news.groups[name][1]),sources,1)
    const a=.8*volume.z,b=.2*breadth.z,score=a+b
    const flag=score>=2.5&&count>=3&&sources>=2
    return {...base,volume,breadth,a,b,score,flag}
  }).sort((a,b)=>Number(b.flag)-Number(a.flag)||(b.score??-Infinity)-(a.score??-Infinity)||b.count-a.count)
}
export function checkTimeline(doc){
  if(doc?.version!==1||!doc.places||!Array.isArray(doc.frames)||!doc.frames.length)throw Error('Kortarkivet mangler.')
  let previous=''
  for(const f of doc.frames){
    if(!Number.isSafeInteger(f.at)||f.at<=0||dateKey(f.at)<=previous||!Array.isArray(f.rows)||!Array.isArray(f.scores)||
       !Number.isSafeInteger(f.news?.total)||!Object.keys(geography).every(k=>Array.isArray(f.news.groups?.[k]))||
       !f.rows.every(([id,date])=>Object.hasOwn(doc.places,id)&&date<=dateKey(f.at)))throw Error('Fejl i kortarkivets tidslinje.')
    previous=dateKey(f.at)
  }
  return doc
}
