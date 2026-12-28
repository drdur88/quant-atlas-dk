import {legacyNewsFromGlobal,validReviewedLegacyHeadline} from '../../legacy-news-rights.mjs'
import {globalNewsJobs,globalNewsPeriods,globalNewsSpecs,mergeGlobalNews} from './global-news.mjs'
import {fetchVolumes} from './world-volumes.mjs'
import {collectionStatus, refreshCollections} from './collections.mjs'
import {fetchPassages,fetchPorts} from './ports.mjs'
import {fetchBanks} from './banks.mjs'
import {fetchGas,fetchOil,fetchEuGas} from './stocks.mjs'
const hour=3600000
const periods={...globalNewsPeriods,volumes:hour,passages:6*hour,ports:6*hour,banks:hour,gas:6*hour,oil:6*hour,euGas:6*hour}
const jobs={...globalNewsJobs,volumes:fetchVolumes,passages:fetchPassages,ports:fetchPorts,banks:fetchBanks,gas:fetchGas,oil:fetchOil,euGas:fetchEuGas}
export async function worldStatus(db){
  const world=await collectionStatus(db,periods)
  return {...world,news:legacyNewsFromGlobal(world.globalNews_eia_en)}
}
function merge(key,before,now,entries){
  if(globalNewsSpecs[key])return mergeGlobalNews(globalNewsSpecs[key],before,now,entries)
  const byKey=new Map()
  if(key!=='news'&&key!=='volumes'){
    for(const a of [...before,...entries]){
      const date=Date.parse(a.date)
      if(!a.id||!a.name||!Number.isFinite(date)||date>now+12*3600000||!/^https:\/\//.test(a.url))continue
      if(!Number.isFinite(a.lon)||!Number.isFinite(a.lat)||Math.abs(a.lon)>180||Math.abs(a.lat)>90)continue
      if(key!=='banks'&&![a.value,a.previous].every(v=>Number.isFinite(v)&&v>=0))continue
      if(key==='banks'&&(!a.title||!a.detail))continue
      if(['ports','passages'].includes(key)&&(a.points?.length!==14||!a.points.every(v=>Number.isFinite(v)&&v>=0)))continue
      const prior=byKey.get(a.id)
      if(!prior||prior.date<=a.date)byKey.set(a.id,a)
    }
    return [...byKey.values()].map(row => ({...row, cached: !entries.some(a => a.id === row.id && a.date === row.date)}))
  }
  if(key==='news'){
    for(const a of [...entries,...before]){
      if(!validReviewedLegacyHeadline(a)||!a.title||!a.source||!/^https:\/\//i.test(a.url)||!Number.isFinite(a.time)||a.time>now+60000||now-a.time>14*86400000)continue
      if(!byKey.has(a.url))byKey.set(a.url,a)
    }
    const titles=new Set()
    return [...byKey.values()].sort((a,b)=>b.time-a.time).filter(a=>{
      const key=a.title.toLowerCase().trim()
      if(titles.has(key))return false
      titles.add(key);return true
    }).slice(0,130)
  }
  for(const s of [...before,...entries]){
    if(!s.id||!/^https:\/\//i.test(s.url)||!s.points?.length)continue
    const prior=byKey.get(s.id)
    const points=[...new Map([...(prior?.points||[]),...s.points].filter(([t,n])=>Number.isFinite(t)&&t<=now&&Number.isFinite(n)&&n>=0))].sort((a,b)=>a[0]-b[0]).slice(-64)
    if(points.length)byKey.set(s.id,{...(prior?.points.at(-1)[0]>s.points.at(-1)[0]?prior:s),points})
  }
  return [...byKey.values()]
}
export function worldRefresh(db, run=jobs) {
  return refreshCollections(db, run, periods, merge, globalNewsPeriods)
}
