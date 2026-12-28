import {legacyNewsFromGlobal} from '../../legacy-news-rights.mjs'
import pinkSheet from './energy-monthly-2026-11.json' with {type:'json'}
import {fetchMonthly} from './energy-monthly.mjs'
import {collectionStatus,refreshCollections} from './collections.mjs'
import {fetchPrices} from './energy-prices.mjs'
import {fetchPower} from './power.mjs'
import {fetchGrid} from './power-grid.mjs'
import {fetchEnergyFutures} from './energy-futures.mjs'
const hour=3600000,day=24*hour
const periods={energySpot:6*hour,energyFutures:4*hour,energyPower:hour,energyGrid:hour,energyMonthly:day}
const jobs={energySpot:fetchPrices,energyFutures:fetchEnergyFutures,energyPower:fetchPower,energyGrid:fetchGrid,energyMonthly:fetchMonthly}
export function mergeSeries(key,before,now,rows){
 const monthly=key==='energyMonthly',daily=key==='energySpot'||key==='energyFutures'
 const saved=new Map(before.map(a=>[a.id,{...a,cached:true}]))
 for(const row of rows){
  if(!row?.id||!row.name||!row.unit||!row.source||!/^https:\/\//.test(row.url)||!Array.isArray(row.points))continue
  const old=saved.get(row.id)
  const future=key==='energyPower'?2*day:60000
  const good=row.points.filter(p=>Array.isArray(p)&&Number.isSafeInteger(p[0])&&p[0]>=now-(monthly?3900:daily?760:14)*day&&p[0]<=now+future&&Number.isFinite(p[1]))
  if(!good.length)continue
  const recent=Math.max(...good.map(p=>p[0]))
  const same=old?.unit===row.unit&&old?.intervalMs===row.intervalMs
  if(old&&old.points.at(-1)[0]>recent&&!same)continue
  const points=[...new Map([...(same?old.points:[]),...good])].sort((a,b)=>a[0]-b[0]).slice(monthly?-126:daily?-750:-1400)
  saved.set(row.id,{...row,points,cached:!!old&&old.points.at(-1)[0]>recent})
 }
 return [...saved.values()]
}
export const energyRefresh=(db,run=jobs)=>refreshCollections(db,run,periods,mergeSeries)
export async function energyStatus(db){
 const [groups,world,existing]=await Promise.all([
  collectionStatus(db,periods),collectionStatus(db,{oil:0,gas:0,euGas:0,globalNews_eia_en:0,passages:0,volumes:0}),
  db.prepare('SELECT id,points,success,error FROM feeds WHERE id IN (11,23,72,73)').all()
 ])
 const fallback=Object.fromEntries(existing.results.map(r=>[r.id,{...r,points:JSON.parse(r.points||'[]')}]))
 world.news=legacyNewsFromGlobal(world.globalNews_eia_en)
 delete world.globalNews_eia_en
 world.news.items=world.news.items.filter(s=>!/(?:tear[ -]gas|laughing gas|nerve gas|pepper spray|tåregas)/i.test(s.title)&&(s.topic==='Energi'||/\b(opec|hormuz|lng|nuclear power|oil|refinery|natural gas|wind power|vindkraft|solenergi|energi\w*)\b/i.test(s.title)))
 world.volumes.items=world.volumes.items.filter(v=>v.group==='Energi')
 world.passages.items=world.passages.items.filter(v=>['chokepoint1','chokepoint2','chokepoint4','chokepoint5','chokepoint6','chokepoint7','chokepoint10'].includes(v.id))
 // Verified November 2026 Pink Sheet observations for the first load if the workbook is unavailable.
 // Keep these out of the scheduler's success timestamps and mark them as historical.
 const monthly=groups.energyMonthly
 const ids=new Set(monthly.items.map(r=>r.id))
 monthly.items.push(...pinkSheet.filter(a=>!ids.has(a.id)).map(a=>({...a,cached:true})))
 return {groups,world,fallback}
}

// A failed grid request may be recovered once with the official Energinet
// response. Reparse raw measurements here, never accept precomputed metrics.
export async function recoverGrid(db,attempted,snapshot){
 const key='energyGrid',now=Date.now()
 if(!Number.isSafeInteger(attempted)||attempted>now||now-attempted>hour||snapshot?.dataset!=='ElectricityProdex5MinRealtime'||!Array.isArray(snapshot.records)||snapshot.records.length>4050)return null
 const old=(await collectionStatus(db,periods))[key]
 if(old.attempted!==attempted||old.success>=attempted||old.due<attempted+hour)return null
 const parsed=await fetchGrid(async()=>JSON.stringify(snapshot),now)
 const valid=mergeSeries(key,[],now,parsed).filter(a=>a.points.at(-1)[0]>=now-3*hour&&a.points.every(([,v])=>Math.abs(v)<100000))
 if(!valid.length)return null
 const items=mergeSeries(key,old.items,now,valid)
 const saved=await db.prepare('UPDATE world_cache SET success=?,due=?,payload=? WHERE key=? AND attempted=? AND COALESCE(success,0)<attempted AND due=?')
 .bind(now,now+hour,JSON.stringify(items),key,attempted,old.due).run()
 return saved.meta.changes?{key,attempted,received:valid.length,stored:items.length}:null
}
