import {scanFeeds} from './radar-models.mjs'

import {qualityOf,isFast} from './radar-quality.mjs'

// Explicit geographic anchors only. A country or publisher location is a
// navigation aid, not evidence that an effect originates or spreads there.
export const regions=[
  ['us','USA',-98,39,[10,18,25,30,31,35,37,64,68,69,98]],
  ['cushing','Cushing',-96.77,35.98,[11]],
  ['ny','New York',-74,40.71,[1,49,83]],
  ['chicago','Chicago',-87.63,41.88,[14,19]],
  ['dk','Danmark',9.7,56.2,[13,23]],
  ['kbh','København',12.57,55.68,[84,85,88]],
  ['eu','Euroområdet',8.68,50.11,[6,50,99]],
  ['oslo','Oslo',10.75,59.91,[28]],
  ['stockholm','Stockholm',18.07,59.33,[53]],
  ['suez','Suezkanalen',32.44,30.59,[79]],
  ['tokyo','Tokyo',139.69,35.69,[33]],
  ['rotterdam','Rotterdam',4.48,51.92,[86]]
]
export const regionFor=id=>regions.find(row=>row[4].includes(+id))
const cache=new WeakMap()
export function ranked(status){
  if(!status?.feeds)return []
  if(!cache.has(status)){
    const feeds=new Map(status.feeds.map(f=>[f.id,f]))
    cache.set(status,scanFeeds(status.feeds).map(r=>({...r,quality:qualityOf(feeds.get(r.id),status)})))
  }
  return cache.get(status)
}
export function mapScores(status,group='all'){
  const rankedRows=ranked(status).filter(row=>row.quality.ready&&(group==='all'||isFast(row)===(group==='fast')))
  return regions.flatMap(([key,name,lon,lat,ids])=>{
    const rows=rankedRows.filter(row=>ids.includes(row.id))
    if(!rows.length)return []
    const r=rows[0]
    return [{id:'rd-'+key,name,city:name,lon,lat,rows,date:r.time,detail:r.label+' · '+r.quality.frequency+' · '+Math.round(r.score)+' / 100',value:r.score,unit:'point',color:r.flag?'#ffaf89':'#81e4fa'}]
  }).sort((a,b)=>b.value-a.value)
}

// Stored by the scheduled refresh, including observation timestamps.
// The private watch list and personal notes never enter the shared dataset.
export function digest(status){
  return {version:1,now:status.now,signals:ranked(status).map(r=>[r.id,r.time,+r.score.toFixed(2),r.flag&&r.quality.ready,r.status])}
}
