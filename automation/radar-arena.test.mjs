import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {retrospective,compareArena} from '../radar-arena.mjs'
import {arenaScore,scanFeeds,ALERT_SCORE} from '../radar-models.mjs'
import {advanceArena,appendArena} from './arena.mjs'

const feed=n=>({id:14,label:'Test',unit:'point',status:'ok',
  points:Array.from({length:n},(_,i)=>[i*10,10+Math.sin(i*.35)])})
const snapshot=(now,f)=>({now,feeds:[f]})

test('Each historical alarm reproduces the score from its own prefix',()=>{
  const f=feed(52)
  const rows=retrospective(f)
  assert.equal(rows.length,27)
  for(const [i,t] of rows.entries()){
    const points=f.points.slice(0,i+25)
    assert.equal(t.scores[0],scanFeeds([{...f,points}])[0].score)
    assert.deepEqual(t.scores,arenaScore(points).scores)
    assert.equal(t.nextTime,points.length*10)
  }
  const changed=feed(52)
  changed.points[42][1]+=100
  const alternate=retrospective(changed)
  assert.deepEqual(alternate.slice(0,17),rows.slice(0,17))
  assert.deepEqual(alternate[17].scores,rows[17].scores)
  assert.equal(alternate[17].event,true)
  assert.equal(retrospective(f,240).length,0)
})
test('Fixed threshold, baseline, misses, Wilson interval and zero-call case',()=>{
  const rows=[true,false,true,false].map((event,i)=>({event,scores:[i<2?ALERT_SCORE:0,0,0,0,0]}))
  const {baseline,models:[a,b]}=compareArena(rows)
  assert.equal(baseline,.5)
  assert.equal(a.rate,.5)
  assert.equal(a.miss,1)
  assert.equal(a.falseAlarms,1)
  assert.equal(a.recall,.5)
  assert.ok(Math.abs(a.band[0]-.094531)<1e-5)
  assert.ok(Math.abs(a.band[1]-.905469)<1e-5)
  assert.equal(b.rate,null)
  assert.equal(b.difference,null)
  assert.equal(b.band,null)
})
test('Period slices are fixed before filtering regimes',()=>{
  const series=Array.from({length:60},(_,i)=>({time:i,turbulent:i%2===0,event:i%3===0,scores:[0,0,0,0,0]}))
  const earlier=compareArena(series,'earlier','high'),recent=compareArena(series,'recent','low')
  assert.equal(earlier.n,12)
  assert.equal(earlier.trials[0].time,12)
  assert.equal(earlier.trials.at(-1).time,34)
  assert.equal(recent.trials[0].time,37)
  assert.equal(recent.trials.at(-1).time,59)
})
test('A later correction cannot rewrite the recorded model or its outcome',()=>{
  const base=advanceArena(null,snapshot(241,feed(25)),244)
  const revised=feed(25)
  revised.points[24][1]+=100
  const second=advanceArena(base.index,snapshot(246,revised),248)
  assert.deepEqual(second.index.pending,base.index.pending)
  const next=feed(27)
  next.points[24][1]+=100
  const scored=advanceArena(second.index,snapshot(261,next),263)
  assert.equal(scored.rows[0].nextTime,250)
  assert.equal(scored.rows[0].recorded,244)
  assert.equal(scored.rows[0].delta,next.points[25][1]-base.index.pending[0].value)
  assert.equal(scored.index.pending[0].time,260)
  next.points[25][1]+=10
  assert.equal(advanceArena(scored.index,snapshot(264,next),265).rows.length,0)
})
test('Late reports, missing anchors, stale data and future samples are excluded',()=>{
  const base=advanceArena(null,snapshot(240,feed(26)),250)
  assert.equal(base.index.pending[0].time,240)
  assert.equal(advanceArena(base.index,snapshot(268,feed(27)),269).rows.length,0)
  const stale=advanceArena(base.index,snapshot(268,{...feed(27),status:'stale'}),269)
  assert.deepEqual(stale.index.pending,base.index.pending)
  const gap=feed(65)
  gap.points.splice(0,30)
  assert.equal(advanceArena(base.index,snapshot(655,gap),670).index.skipped[14],1)
  assert.throws(()=>advanceArena(base.index,snapshot(271,feed(28)),270))
})
test('A pending call rolls over to the next monthly file and settles once',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'qa-arena-'))
  try{
    const month=Date.UTC(2026,1,1)
    const f=feed(25)
    f.points=f.points.map(([t,v])=>[month+t-250,v])
    const run=now=>appendArena(snapshot(now,f),{dir,clock:()=>now+1})
    await run(month-8)
    f.points.push([month+1,19])
    const b=await run(month+2)
    assert.deepEqual(b.months,['2026-02'])
    await run(month+3)
    const data=JSON.parse(await readFile(join(dir,'2026-02.json'),'utf8'))
    assert.equal(data.rows.length,1)
    assert.equal(data.rows[0].nextTime,month+1)
  }finally{await rm(dir,{recursive:true,force:true})}
})
