import {retrievalState} from './energy-presentation.mjs?v=743'
import {sampleSignal} from './signal-statistics.mjs'
export const day=86400000

// Keep the primary timeline intact, including timestamps without a peer.
// The two columns always have the same unit, cadence and market basis.
export function alignSeries(a,points,b){
 if(!b||a.id===b.id||a.parts||b.parts||a.group!==b.group||
   a.unit!==b.unit||a.intervalMs!==b.intervalMs)return null
 const peer=new Map(b.points)
 const rows=points.map(([t,v])=>[t,v,peer.get(t)??null])
 return rows.some(row=>Number.isFinite(row[2]))?rows:null
}

export function spread(a,b,id,name){
 if(!a||!b||a.unit!==b.unit||a.intervalMs!==b.intervalMs)return
 const right=new Map(b.points)
 const points=a.points.filter(([t])=>right.has(t)).map(([t,v])=>[t,+(v-right.get(t)).toFixed(6)])
 if(points.length)return {id,name,unit:a.unit,source:'Beregnet',points,parts:[a,b],intervalMs:a.intervalMs,cached:a.cached||b.cached}
}
export function asOf(a,now){
 const i=a.points.findLastIndex(p=>p[0]<=now)
 if(i<0)return {}
 const [time,value]=a.points[i],prev=a.points[i-1]?.[1]
 const delta=Number.isFinite(prev)?value-prev:null
 return {time,value,delta,pct:prev>0&&delta!=null?100*delta/prev:null}
}
export function score(points,now){
 return sampleSignal(points.filter(([t])=>t<=now))?.z??null
}
export function buildModel({groups,fallback,world}){
 const all={}
 for(const [group,g] of Object.entries(groups))for(const a of g.items){
  if(a.points.length)all[a.id]={...a,group,cached:a.cached||g.attempted>g.success,retrieval:retrievalState(g,a.cached)}
 }
 for(const [idx,id,name,unit,source,url] of [
  [11,'WTI','WTI · Cushing','USD/tønde','EIA','https://www.eia.gov/dnav/pet/hist/RWTCD.htm'],
  [23,'DK1','Vestdanmark','DKK/MWh','Energinet','https://www.energidataservice.dk/dataset/DayAheadPrices'],
  [72,'SA','Saudi-Arabien · råolieproduktion','1.000 tønder/dag','JODI','https://www.jodidata.org/'],
  [73,'RIG','Borerigge uden for USA og Canada','rigge','Baker Hughes','https://rigcount.bakerhughes.com/']
 ]){
  const r=fallback?.[idx]
  if(!all[id]&&r?.points?.length)all[id]={id,name,unit,source,url,points:r.points,cached:!!r.error,retrieval:retrievalState(r,!!r.error,'serie'),group:idx===23?'energyPower':idx===11?'energySpot':'supply'}
 }
 all.BW=spread(all.Brent,all.WTI,'BW','Brent − WTI')
 all.DK=spread(all.DK2,all.DK1,'DK','DK2 − DK1')
 for(const v of world.volumes.items)if(v.points.length)all[v.id]={...v,group:'vol',cached:v.cached||world.volumes.attempted>world.volumes.success,retrieval:retrievalState(world.volumes,v.cached)}
 return all
}
