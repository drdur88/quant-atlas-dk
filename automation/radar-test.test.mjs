import {test} from 'node:test'
import assert from 'node:assert/strict'
import {testHypothesis,hypothesisSummary,usablePoints,posteriorBand} from '../radar-test.mjs'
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
