import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {maintain} from './agents/chief-maintainer.mjs'
import {record,readMemory,renderReport} from './agents/report.mjs'
import {fitRecovery} from './agents/recovery-model.mjs'
import {recoverPublicFeed,overview} from './feeds/engine.mjs'
import {energyReserve} from './agents/verified-repairs.mjs'

const hour=3600000, now=Date.now()-4000
function row(id,at=now){
  return {id,status:'ok',unit:'%',label:'Serie '+id,ttl:360,maxAge:10,attempted:at-100,
    success:at-50,points:[[now-86400000,4]],insight:{state:'short'}}
}
const previous={now:now-hour,feeds:[row(1,now-hour),row(6,now-hour)]}
const frame=f=>({now,feeds:[f,row(6)]})
const failed={...row(1),status:'error',reason:'Tidsgrænse nået',success:now-hour-50,insight:{state:'error'}}
const recover=async()=>null

test('Recovery classifier learns only prior outcomes and remains neutral on a cold start',()=>{
  const past={now,reliability:{}}
  for(let i=1;i<=16;i++){
    const ys=i<=8?[1,1,1,0,1]:[0,0,0,0,0]
    past.reliability[i]=ys.map((y,j)=>[now-10+j,y])
  }
  const input={now:now+20,feeds:[1,9].map(id=>({id,status:'error',attempted:now+1}))}
  const a=fitRecovery(past,input)
  assert.equal(a.examples,16)
  assert.ok(a.estimate(1)>a.estimate(9))
  assert.equal(fitRecovery(null,input).estimate(1),null)
  for(const rows of Object.values(past.reliability))rows.push([now+2,1])
  const b=fitRecovery(past,input)
  assert.equal(b.estimate(1),a.estimate(1))
  assert.equal(b.estimate(9),a.estimate(9))
})

test('Real public reader restores an interruption, retains both attempts and verifies the result',async()=>{
  let reads=0
  const get=async url=>{
    assert.equal(new URL(url).hostname,'fred.stlouisfed.org')
    reads++
    return 'observation_date,DFF\n'+new Date(now).toISOString().slice(0,10)+',3.75'
  }
  const result=await maintain({snapshot:frame(failed),previous,now,
    recover:f=>recoverPublicFeed(f,get)})
  const f=result.snapshot.feeds[0]
  assert.equal(reads,1)
  assert.equal(result.report.source.repaired,1)
  assert.equal(f.status,'ok')
  assert.equal(f.reason,null)
  assert.equal(f.points.at(-1)[1],3.75)
  assert.deepEqual(result.snapshot.reliability[1].slice(-2),[[failed.attempted,0],[f.attempted,1]])
  assert.equal(result.report.approved,true)
  assert.equal(failed.status,'error')
})

test('Stale, gated and malformed replacements never become successful repairs',async()=>{
  const skip=async()=>{throw Error('must not fetch')}
  assert.equal(await recoverPublicFeed({...failed,reason:'HTTP 403'},skip),null)
  assert.equal(await recoverPublicFeed({...failed,secret:'not-a-key'},skip),null)
  assert.equal(await recoverPublicFeed(failed,async()=>'DATE,DFF\n1999-01-01,3'),null)
  const {report,snapshot}=await maintain({snapshot:frame(failed),previous,now,
    recover:async()=>({...row(1),unit:'USD',attempted:now,success:now})})
  assert.equal(report.source.repaired,0)
  assert.equal(snapshot.feeds[0].status,'error')
})

test('A damaged series is quarantined without generating a signal or a fake success',async()=>{
  const snapshot=frame({...row(1),points:[[now+1,4]]})
  const blocked=await maintain({snapshot,previous,now})
  assert.equal(blocked.report.approved,false)
  const result=await maintain({snapshot,previous,now,recover})
  assert.equal(result.report.approved,true)
  assert.equal(result.report.active[0].code,'quarantine')
  const f=result.snapshot.feeds[0]
  assert.equal(f.status,'error')
  assert.equal(f.success,previous.feeds[0].success)
  assert.deepEqual(f.points,previous.feeds[0].points)
  assert.deepEqual(f.insight,{state:'error'})
  assert.equal(result.snapshot.reliability[1].at(-1)[1],0)
  assert.equal(snapshot.feeds[0].points.at(-1)[0],now+1)
})

test('Unit drift, corrupt backup, wholesale loss or inconsistent statistics fail closed',async()=>{
  const cases=[
    {snapshot:frame({...row(1),unit:'USD'})},
    {snapshot:frame({...row(1),points:[]}),previous:{...previous,feeds:[{...row(1),points:[[now+1,1]]},row(6)]}},
    {snapshot:{now,feeds:[row(1)]}},
    {snapshot:frame({...row(1),insight:{state:'normal',z:1}})},
    {snapshot:{now,feeds:[failed,{...failed,id:6}]}},
    {snapshot:null}
  ]
  for(const fixture of cases){
    const {report}=await maintain({previous,now,recover,...fixture})
    assert.equal(report.approved,false)
    assert.equal(report.active[0].priority,1)
    assert.ok(renderReport(report).includes('Udgivelse stoppet'))
  }
})

test('A parallel energy download needs ten matching points and excludes future bids',()=>{
  const points=Array.from({length:13},(_,i)=>[now-(11-i)*900000,100+i])
  const f={...failed,id:23,unit:'DKK/MWh',points:points.slice(0,10)}
  const item={id:'DK1',unit:f.unit,source:'Energinet',points,cached:false}
  const energy=changes=>({groups:{energyPower:{attempted:now-50,success:now,items:[{...item,...changes}]}}})
  const backup=energyReserve(f,energy(),now-hour,now)
  assert.deepEqual(backup.points,points.slice(0,-1))
  assert.equal(backup.status,'error')
  assert.equal(backup.success,f.success)
  assert.equal(backup.insight.state,'error')
  for(const change of [{unit:'EUR/MWh'},{cached:true},{source:'unknown'},{points:points.slice(1)},
    {points:[[points[0][0],-1],...points.slice(1)]},{points:[...points.slice(0,10),points[11]]}]){
    assert.equal(energyReserve(f,energy(change),now-hour,now),null)
  }
  assert.equal(energyReserve({...f,reason:'HTTP 403'},energy(),now-hour,now),null)
  assert.equal(energyReserve(f,energy(),now,now),null)
})

test('Persistent incident is deduplicated, escalated only once per snapshot and cleared',async()=>{
  const failure=frame({...failed,reason:'HTTP 403'})
  const one=await maintain({snapshot:failure,previous,now})
  const same=await maintain({snapshot:failure,memory:one.report,now})
  assert.equal(same.report.active[0].runs,1)
  const two=await maintain({snapshot:{...failure,now:now+100},memory:one.report,now})
  const three=await maintain({snapshot:{...failure,now:now+200},memory:two.report,now})
  assert.equal(three.report.active.length,1)
  assert.equal(three.report.active[0].priority,2)
  assert.equal(three.report.active[0].runs,3)
  const cleared=await maintain({snapshot:{...frame(row(1)),now:now+300},memory:three.report,now:now+300})
  assert.equal(cleared.report.chief.cleared,1)
  assert.equal(cleared.report.active.length,0)
})

test('Failed review reaches Actions summary but cannot replace the last approved public report',async t=>{
  const directory=mkdtempSync(join(tmpdir(),'atlas-review-'))
  t.after(()=>rmSync(directory,{recursive:true,force:true}))
  const summary=join(directory,'summary.md')
  const good=await maintain({snapshot:frame({...failed,reason:'not-for-public-report'}),previous,now})
  assert.equal(readMemory(directory),null)
  record(good.report,{directory,summary})
  const bad=await maintain({snapshot:frame({...row(1),unit:'EUR'}),previous,now})
  assert.throws(()=>record(bad.report,{directory,summary}),/unit_change/)
  assert.deepEqual(readMemory(directory),good.report)
  assert.ok(readFileSync(summary,'utf8').includes('Udgivelse stoppet'))
  assert.ok(!readFileSync(summary,'utf8').includes('not-for-public-report'))
  assert.ok(!readFileSync(join(directory,'maintenance.md'),'utf8').includes('Udgivelse stoppet'))
})

test('Loss of SEC access keeps historical readings but never emits an actionable z-score',async()=>{
  const points=Array.from({length:22},(_,i)=>[now-(22-i)*hour,i])
  const DB={prepare:()=>({all:()=>({results:[{id:4,points:JSON.stringify(points),success:now,due:now+hour}]})})}
  const s=await overview({DB})
  const feed=s.feeds.find(f=>f.id===4)
  assert.equal(feed.status,'key')
  assert.deepEqual(feed.points,points)
  assert.deepEqual(feed.insight,{state:'key'})
})
