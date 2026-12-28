import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {buildMonitor,refreshMonitor} from './monitor.mjs'
import {monitorEvents} from '../radar-monitor.mjs'

const feed=(value,time,status='ok',points=[])=>({id:11,label:'Test',unit:'stk.',status,reason:'PRIVATE',points:[...points,[time,value]]})
const frame=(now,f,score=45)=>({now,feeds:[f],radar:{now,signals:[[11,f.points.at(-1)[0],score,score>=65,f.status]]}})
const rule={id:11,label:'Test',unit:'stk.',mode:'above',cut:20,at:1}
function logOf(...frames){
  return frames.reduce((prev,frame,i)=>buildMonitor(prev,frame,frames[i-1]),null)
}

test('First successful load keeps history, clears old badges and counts later updates across visits',async t=>{
  const key='qa-radar-monitor-1',values=new Map()
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  const a=frame(5,feed(10,4)),b=frame(6,feed(11,5),75),c=frame(7,feed(12,6),49)
  let log=null
  const req=t.mock.method(globalThis,'fetch',async()=>({ok:!!log,json:async()=>log}))
  const {monitorSummary}=await import('../radar-monitor.mjs?first')
  assert.equal((await monitorSummary()).available,false)
  assert.equal(values.has(key),false)
  log=logOf(a,b)
  const summaries=await Promise.all([monitorSummary(),monitorSummary()])
  assert.equal(req.mock.callCount(),2)
  assert.deepEqual(summaries.map(s=>[s.total,s.unread]),[[1,0],[1,0]])
  assert.equal(JSON.parse(values.get(key)).seen,6)
  log=logOf(a,b,c)
  const next=await import('../radar-monitor.mjs?returning')
  const summary=await next.monitorSummary()
  assert.equal(summary.total,2)
  assert.equal(summary.unread,1)
  assert.equal(summary.latest.at,7)
  // An existing profile can arrive from another tab during the initial fetch.
  values.clear()
  const other=await import('../radar-monitor.mjs?another')
  const pending=other.monitorSummary()
  const profile={seen:0,read:[summary.latest.uid],rules:[rule],scope:'watch',notify:true,notified:6}
  values.set(key,JSON.stringify(profile))
  const restored=await pending
  assert.equal(restored.unread,1)
  assert.equal(restored.latest.at,6)
  assert.deepEqual(JSON.parse(values.get(key)),profile)
})

test('Baseline never raises a synthetic event. Repeated high scores only generate edges',()=>{
  const a=frame(5,feed(10,4),66)
  const b=frame(6,feed(11,5),75)
  const c=frame(7,feed(12,6),49)
  const d=frame(8,feed(13,7),65)
  const seed=logOf(a)
  assert.equal(monitorEvents(seed).length,0)
  assert.equal(buildMonitor(seed,a),seed)
  const log=logOf(a,b,c,d)
  const out=monitorEvents(log)
  assert.deepEqual(out.map(e=>e.at),[8,7])
  assert.equal(out[0].kind,'flag')
  assert.equal(JSON.stringify(log).includes('PRIVATE'),false)
  assert.equal(monitorEvents(log,{scope:'watch'},[]).length,0)
  assert.equal(monitorEvents(log,{scope:'watch'},[11]).length,2)
  assert.equal(monitorEvents(log,{scope:'custom',rules:[{...rule,mode:'score',cut:65}]}).length,1)
  assert.equal(monitorEvents(log,{seen:7,read:[out[0].uid]}).some(e=>e.unread),false)
})

test('Private rules recover crossings after a closed tab, never before activation or across definitions',()=>{
  const frames=[10,20,21,19,21].map((v,i)=>frame(i+2,feed(v,i+1)))
  const log=logOf(...frames)
  const alerts=r=>monitorEvents(log,{rules:[r]})
  assert.deepEqual(alerts(rule).map(e=>e.at),[6,3])
  assert.deepEqual(alerts({...rule,at:3}).map(e=>e.at),[6])
  assert.deepEqual(alerts({...rule,mode:'below'}).map(e=>e.at),[5])
  assert.deepEqual(alerts({...rule,unit:'kg'}),[])
  assert.deepEqual(alerts({...rule,at:6}),[])
  assert.deepEqual(alerts({...rule,cut:NaN}),[])
  assert.deepEqual(monitorEvents(logOf(frames[0],frame(8,{...feed(25,7),unit:'kg'})),{rules:[rule]}),[])
})

test('A source outage and restoration are recorded once each even during repeated errors',()=>{
  const log=logOf(...['ok','stale','error','error','ok'].map((state,i)=>frame(i+2,feed(9,1,state))))
  const out=monitorEvents(log)
  assert.deepEqual(out.map(e=>[e.at,e.kind]),[[6,'source'],[3,'source']])
  const removed={now:7,feeds:[{...feed(1,6),id:70}]}
  const missing=buildMonitor(log,removed)
  assert.equal(monitorEvents(missing)[0].feedId,11)
  assert.equal(monitorEvents(buildMonitor(missing,{...removed,now:8})).length,3)
})

test('An empty outage retains the last value for rules and suppresses repeated high scores',()=>{
  const first=frame(5,feed(10,4),70)
  const empty={now:6,feeds:[{...feed(10,4,'error'),points:[]}],radar:{now:6,signals:[]}}
  const restored=frame(7,feed(22,7),69)
  const out=monitorEvents(logOf(first,empty,restored),{rules:[rule]})
  assert.deepEqual(out.map(e=>[e.at,e.kind]),[[7,'rule'],[7,'source'],[6,'source']])
})

test('Expired rows are not revisions. Corrections of older or latest values retain timestamps',()=>{
  const a=frame(5,feed(4,4,'ok',[[1,1],[2,2],[3,3]]))
  const b=frame(6,feed(6,5,'ok',[[2,2],[3,3],[4,4]]))
  const c=frame(7,feed(6,5,'ok',[[2,12],[3,13],[4,4]]))
  const d=frame(8,feed(7,5,'ok',[[2,12],[3,13],[4,4]]))
  const log=logOf(a,b,c,d)
  assert.deepEqual(log.changes.map(c=>c.edit?.count),[undefined,2,1])
  assert.deepEqual(log.changes[1].edit,{count:2,time:3,from:3,to:13})
  assert.deepEqual(monitorEvents(log).map(e=>e.at),[8,7])
  assert.equal(buildMonitor(logOf(a,b,c),d,c,2).since,6)
})

test('Failed updates and replays cannot rewrite a confirmed monitor log',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'qa-edge-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const options={file:join(dir,'monitor.json'),statusFile:join(dir,'status.json')}
  const a=frame(5,feed(1,4))
  const initial=await refreshMonitor({status:a},options)
  await writeFile(options.statusFile,JSON.stringify(a))
  for(const s of [frame(3,feed(1,2)),frame(5,feed(9,4)),frame(6,feed(NaN,4)),{now:7,feeds:[]}]){
    await assert.rejects(refreshMonitor({status:s},options))
    assert.deepEqual(JSON.parse(await readFile(options.file,'utf8')),initial)
  }
  assert.equal((await refreshMonitor({status:frame(6,feed(2,4))},options)).changes[0].edit.count,1)
})
