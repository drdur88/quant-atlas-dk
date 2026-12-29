import {publishResearch} from './agents/publication.mjs'
import {publishCoverage} from './coverage4.mjs'
import {publishImpact} from './impact4-data.mjs'
import {publishGlobe} from './globe-history.mjs'
import {refreshTrade} from '../geo-flows-data.mjs'
import {appendHistory} from './history.mjs'
import {appendArena} from './arena.mjs'
import {refreshMonitor} from './monitor.mjs'
import {maintain} from './agents/chief-maintainer.mjs'
import {readMemory,record} from './agents/report.mjs'
import {archiveSnapshot} from './archive.mjs'
import {refreshFilings} from './filings.mjs'
import {makeBrief} from './brief.mjs'
import {openRefreshCache} from './refresh-cache.mjs'
import {readFileSync, writeFileSync} from 'node:fs'
import {overview, refresh, all, recoverPublicFeed} from './feeds/engine.mjs'
import {marketSourceHold} from '../market-source-holds.mjs'
import {worldRefresh, worldStatus} from './feeds/world.mjs'
import {energyRefresh, energyStatus} from './feeds/energy.mjs'
import {refreshPapers, paperStatus} from './feeds/papers.mjs'
import {createFetchMeter} from './request-meter.mjs'

// Measure actual transport attempts in this process without any extra requests.
const meter=createFetchMeter(globalThis.fetch)
globalThis.fetch=meter.fetch
process.on('exit',()=>console.log('Public data request summary:',JSON.stringify(meter.summary())))

const read = name => JSON.parse(readFileSync(name+'.json','utf8'))
const previousStatus=read('status')
const {db}=openRefreshCache({previousStatus,world:read('world'),energy:read('energy'),papers:read('papers')})
const env={DB:db}
for (const {id,secret} of all) {
  if (!marketSourceHold(id)&&secret && process.env[secret]?.trim()) env[secret]=process.env[secret].trim()
}
const tasks=[publishCoverage(),refreshFilings(),worldRefresh(db),energyRefresh(db),refreshPapers(db)]
async function market() {
  for(let i=0;i<Math.ceil(all.length/4);i++){
    const batch=await refresh(env)
    if(!batch.remaining) break
  }
}
await Promise.all([...tasks,market()])
const results={status:await overview(env),world:await worldStatus(db),energy:await energyStatus(db),papers:await paperStatus(db)}
// Only the checked snapshot may enter the archive, signals and public site.
const {snapshot,report}=await maintain({snapshot:results.status,previous:previousStatus,
  energy:results.energy,memory:readMemory(),recover:recoverPublicFeed})
record(report)
console.log('Chief Maintainer:',report.ok,'of',report.total,'OK,',report.active.length,'open findings')
results.status=snapshot
results.energy.now=snapshot.now
for(const f of snapshot.feeds){
  if(results.energy.fallback[f.id])results.energy.fallback[f.id]={id:f.id,points:f.points,
    success:f.success,error:f.status==='error'?f.reason:null}
}
results.status.radar=makeBrief(results)
publishResearch(results)
await appendHistory(results)
await archiveSnapshot(results)
await appendArena(results.status)
await refreshMonitor(results)
await publishGlobe(results)
await publishImpact(results)
results.world.trade=await refreshTrade(read('world').trade)
for(const [name,value] of Object.entries(results)) writeFileSync(name+'.json',JSON.stringify(value)+'\n')
console.log('Market series:',results.status.feeds.length,'with observations:',results.status.feeds.filter(f=>f.points.length).length)

