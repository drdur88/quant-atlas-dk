import {test} from 'node:test'
import assert from 'node:assert/strict'
import {testHypothesis,hypothesisSummary,usablePoints,posteriorBand,
  fisherGreater,holm,validatedHypotheses,forwardTests} from '../radar-test.mjs'
const feed=(fn=i=>100+i,n=100)=>({id:15,kind:'close',status:'ok',label:'Test',points:Array.from({length:n},(_,i)=>[i*3600000,fn(i)])})

test('Decisions are separated from execution and holdout by observation times',()=>{
  const f=feed()
  const {dev,test}=testHypothesis(f)
  assert.ok(dev.rows.at(-1).exit<test.rows[0].time)
  assert.deepEqual(test.rows.map(r=>[r.time,r.entry,r.exit]),f.points.slice(70,-2).map(([time])=>[time,time+3600000,time+7200000]))
  assert.equal(test.hits,28)
  assert.equal(test.posterior,29/30)
  assert.equal(test.trades,2)
  assert.ok(Math.abs(test.net-(199/171*(1-.001)/(1+.001)-1))<1e-12)
  assert.ok(Math.abs(test.net-test.buyHold)<1e-12)
})
test('Signal uses only values through t, including when a shock reverses next bar',()=>{
  const f=feed(i=>i===70?50:100)
  for(const rule of ['momentum','reversion','shock','breakout']){
    const first=testHypothesis(f,{rule}).test.rows[0]
    assert.equal(first.trigger,['reversion','shock'].includes(rule))
    assert.equal(first.match,false)
    const variant=feed(i=>i<=70?f.points[i][1]:i)
    const other=testHypothesis(variant,{rule})
    assert.equal(first.trigger,other.test.rows[0].trigger)
    assert.equal(other.test.rows[0].match,true)
    assert.deepEqual(testHypothesis(f,{rule}).dev,other.dev)
  }
})
test('No signal means no rate or trades and a neutral prior',()=>{
  const s=testHypothesis(feed(()=>10)).test
  assert.equal(s.rate,null)
  assert.equal(s.lift,null)
  assert.equal(s.posterior,.5)
  assert.equal(s.net,0)
  assert.equal(s.trades,0)
})
test('Central Beta interval uses the uniform prior and exact binomial tails',()=>{
  const [a,b]=posteriorBand(0,0)
  assert.ok(Math.abs(a-.05)<1e-8&&Math.abs(b-.95)<1e-8)
  const [low,high]=posteriorBand(10,10)
  assert.ok(Math.abs(low-.05**(1/11))<1e-8&&Math.abs(high-.95**(1/11))<1e-8)
  const [left,right]=posteriorBand(75,150)
  assert.ok(Math.abs(left+right-1)<1e-8)
  assert.throws(()=>posteriorBand(5,2))
})
test('Negative series and downward calls can be scored but not traded',()=>{
  const f=feed(i=>-i)
  assert.deepEqual(usablePoints(f),[])
  f.id=85
  const s=testHypothesis(f,{direction:'down',rule:'reversion'}).test
  assert.equal(s.rate,1)
  assert.equal(s.net,null)
  assert.equal(s.buyHold,null)
  assert.equal(testHypothesis(feed(),{direction:'down'}).test.net,null)
})
test('Reruns exclude pre-registration signals, missing closes and invalid settings',()=>{
  const f=feed()
  assert.equal(testHypothesis(f,{},f.points[98][0]).follow,null)
  assert.equal(testHypothesis(f,{},f.points[96][0]).follow.rows.length,1)
  assert.equal(testHypothesis(f,{},-1).truncated,true)
  assert.throws(()=>testHypothesis(f,{fee:-1}))
  assert.throws(()=>testHypothesis(f,{rule:'constructor'}))
  f.points.splice(60,1)
  assert.equal(usablePoints(f).length,39)
  assert.throws(()=>testHypothesis(f))
})
test('Automatic suggestions ignore holdout outcomes and skipped feeds',()=>{
  const f=feed(i=>100+Math.sin(i/5))
  const changed=feed(i=>i<70?f.points[i][1]:i)
  const a=hypothesisSummary([f,{...f,status:'error'}])
  assert.equal(a.tested,4)
  assert.ok(a.candidates.length>0)
  assert.deepEqual(a.candidates,hypothesisSummary([changed]).candidates)
})
test('Fisher upper tail and Holm correction preserve ordering, ties and bounds',()=>{
  // [[6, 2], [1, 4]] is the one-sided greater example in SciPy fisher_exact.
  assert.ok(Math.abs(fisherGreater(13,7,8,6)-0.0862470862470862)<1e-12)
  assert.equal(fisherGreater(13,7,0,0),1)
  assert.equal(fisherGreater(13,7,13,7),1)
  assert.throws(()=>fisherGreater(13,7,13,6))
  assert.throws(()=>holm([1,NaN]))
  assert.deepEqual(holm([.02,.01,.5,.02,1]),[.08,.05,1,.08,1])
})
test('Each period corrects for all trials, including unselected rules',()=>{
  const f=feed(i=>100+Math.sin(i/5))
  const later=feed(i=>i<70?f.points[i][1]:i)
  const a=validatedHypotheses([f]),b=validatedHypotheses([later])
  assert.equal(a.tested,4)
  assert.equal(a.candidates.length,2)
  assert.equal(a.candidates[0].rule,'breakout')
  assert.equal(a.candidates[0].adjustedP,a.candidates[0].p*4)
  assert.equal(a.candidates[0].holdout.adjustedP,a.candidates[0].holdout.p*4)
  assert.equal(a.candidates[0].confirmed,true)
  assert.equal(a.confirmed,0)
  const pickDev=s=>s.candidates.map(({holdout,...dev})=>dev)
  assert.deepEqual(pickDev(a),pickDev(b))
  assert.deepEqual(pickDev(a),hypothesisSummary([f]).candidates)
  assert.notDeepEqual(a.candidates[0].holdout,b.candidates[0].holdout)
  assert.ok(a.candidates[0].holdout.band[0]<a.candidates[0].holdout.band[1])
})
test('Suggestions keep zero-signal holdouts visible without estimating a success rate',()=>{
  const f=feed(i=>i<70?100+Math.sin(i/5):50)
  const {holdout}=validatedHypotheses([f]).candidates[0]
  assert.equal(holdout.events,0)
  assert.equal(holdout.band,null)
  assert.equal(holdout.adjustedP,1)
  assert.equal(holdout.verdict,'Ingen testsignaler')
})

const hour=3600000
const snapshot=(i,delay=.25,fn,extra={})=>({now:(i+delay)*hour,feeds:[{...feed(fn,i+1),...extra}]})
const history=runs=>({first:runs[0].now,last:runs.at(-1).now,async *vintages(){yield* runs}})
const registration={id:15,kind:'close',label:'Test',since:19.5*hour}
test('Follow-up freezes published decisions and the first value of each outcome',async()=>{
  const runs=[snapshot(19),snapshot(20),snapshot(20,.5,i=>i===20?1:100+i),
    snapshot(21,.25,i=>i===20?1:100+i),
    snapshot(22,.25,i=>i===21?300:100+i),
    snapshot(22,.5,i=>i===22?1:100+i)]
  const [a,b]=await forwardTests([registration,{...registration,since:20.5*hour}],history(runs))
  assert.equal(b.follow,null)
  assert.equal(a.partial,false)
  assert.equal(a.follow.rows.length,1)
  const [r]=a.follow.rows
  assert.equal(r.time,20.25*hour)
  assert.equal(r.observed,20*hour)
  assert.equal(r.trigger,true)
  assert.equal(r.entryValue,121)
  assert.equal(r.exitValue,122)
  assert.equal(r.entryRecorded,21.25*hour)
  assert.equal(r.exitRecorded,22.25*hour)
  assert.equal(a.follow.hits,1)
  assert.equal(a.follow.price,false)
  assert.equal(a.pending,2)
  const [asOf]=await forwardTests([registration],history(runs),21.25*hour)
  assert.equal(asOf.follow,null)
})
test('Late data cannot backdate decisions, reuse outcome pairs or fill an earlier archive gap',async()=>{
  const runs=[snapshot(20,2.1),snapshot(21,1.2),snapshot(22,.3),snapshot(24),snapshot(25,.25,undefined,{status:'error'})]
  const [s]=await forwardTests([registration],history(runs))
  assert.equal(s.partial,true)
  assert.equal(s.skipped,2)
  assert.equal(s.follow.rows.length,1)
  assert.equal(s.pending,1)
  assert.equal(s.follow.rows[0].entry,23*hour)
  assert.equal(s.follow.rows[0].exit,24*hour)
  assert.equal(s.follow.rows[0].entryRecorded,s.follow.rows[0].exitRecorded)
})
test('Forward validation rejects missing closes and stops at a changed series definition',async()=>{
  const missing=snapshot(23)
  missing.feeds[0].points.splice(22,1)
  const [s]=await forwardTests([registration],history([snapshot(19),snapshot(20),snapshot(21),
    missing,snapshot(24,.25,undefined,{label:'Other series'}),snapshot(25)]))
  assert.equal(s.follow,null)
  assert.equal(s.changed,true)
  assert.ok(s.skipped>0)
  const [legacy]=await forwardTests([{id:15,since:registration.since}],history([
    snapshot(19,.25,undefined,{unit:'USD'}),snapshot(20,.25,undefined,{unit:'EUR'})]))
  assert.equal(legacy.changed,true)
})
test('A complete outcome before a later gap in one release still counts',async()=>{
  const batch=snapshot(24)
  batch.feeds[0].points.splice(23,1)
  const [s]=await forwardTests([registration],history([snapshot(19),snapshot(20),batch]))
  assert.equal(s.follow.rows.length,1)
  assert.equal(s.follow.rows[0].entry,21*hour)
  assert.equal(s.follow.rows[0].exit,22*hour)
  assert.equal(s.follow.rows[0].exitRecorded,batch.now)
  assert.equal(s.pending,0)
})
test('Forward results survive rollover of the entire original signal window',async()=>{
  const runs=Array.from({length:200},(_,i)=>{
    const r=snapshot(19+i)
    r.feeds[0].points=r.feeds[0].points.slice(-15)
    return r
  })
  const [s]=await forwardTests([registration],history(runs))
  assert.equal(s.follow.rows.length,197)
  assert.equal(s.follow.hits,197)
  assert.equal(s.follow.rows[0].observed,20*hour)
  assert.equal(s.follow.rows.at(-1).exit,218*hour)
  assert.equal(s.partial,false)
})
