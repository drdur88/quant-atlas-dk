import test from 'node:test'
import assert from 'node:assert/strict'
import {discover} from '../radar-links.mjs'

function noise(seed){
  return Array.from({length:150},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5)
}
function feed(id,changes){
  let level=0
  return {id,label:'Serie '+id,points:changes.map((step,i)=>[1000*(i+1),level+=step])}
}
const x=noise(91), error=noise(779), other=noise(121)
const target=feed(1,error.map((e,i)=>(x[i-2]||0)+.1*e))
const source=feed(2,x)

test('correct lag recovered without using the later validation period',()=>{
  const results=discover([target,source,feed(3,other)],1)
  assert.equal(results.length,2)
  const a=results[0]
  assert.equal(a.feedId,2)
  assert.equal(a.lag,2)
  assert.equal(a.all.length,3)
  assert.ok(a.score>.98 && a.holdout>.98 && a.gain>.8)
  assert.equal(a.n,101)
  assert.equal(a.testN,41)
  assert.ok(a.points.every(p=>p.from===p.time-2000))
  assert.ok(a.points[a.n].time-a.points[a.n-1].time===5000)
  const changed=structuredClone(target)
  for(const p of changed.points.slice(105))p[1]=-p[1]
  const [b]=discover([changed,source],1)
  assert.equal(b.score,a.score)
  assert.equal(b.raw,a.raw)
  assert.equal(b.lag,a.lag)
  // The fit remains fixed. Collinearity with the target's lagged values
  // makes the sign of a validation residual correlation unconstrained.
  assert.notEqual(b.holdout,a.holdout)
  assert.notEqual(b.gain,a.gain)
})

test('a later reversed effect can worsen the frozen forecast',()=>{
  const y=feed(1,error.map((e,i)=>(i>=105?-1:1)*(x[i-3]||0)+.1*e))
  const [r]=discover([y,source],1)
  assert.equal(r.lag,3)
  assert.ok(r.score>.9)
  assert.ok(r.holdout<0 && r.gain<0)
})

test('filters missing timestamps without imputation or compressing gaps',()=>{
  const shifted=structuredClone(source)
  shifted.points.forEach(p=>p[0]++)
  assert.deepEqual(discover([target,shifted],1),[])
  const sparse=structuredClone(source)
  sparse.points.splice(50,1)
  const [r]=discover([target,sparse],1)
  assert.equal(r.n,97)
  assert.ok(r.points.every(p=>p.from===p.time-2000))
  sparse.points.reverse()
  assert.deepEqual(discover([target,sparse],1)[0],r)
})

test('a measured common driver can attenuate the apparent lag',()=>{
  const driver=feed(3,other)
  const a=feed(2,other.map((v,i)=>v+.15*x[i]))
  const b=feed(1,other.map((_,i)=>(other[i-1]||0)+.15*error[i]))
  const baseline=discover([a,b,driver],1).find(r=>r.feedId===2)
  const [adjusted]=discover([a,b,driver],1,3)
  assert.ok(baseline.score>.9)
  assert.equal(adjusted.feedId,2)
  assert.ok(Math.abs(adjusted.all[0].score)<.30)
})

test('constant columns, short histories and impossible controls produce no links',()=>{
  assert.deepEqual(discover([feed(2,Array(150).fill(0)),target],1),[])
  assert.deepEqual(discover([feed(2,x.slice(0,100)),target],1),[])
  assert.deepEqual(discover([target,source],1,2),[])
  assert.deepEqual(discover([target,source],1,77),[])
  assert.deepEqual(discover([target,source],1,1),[])
  assert.deepEqual(discover([],1),[])
})
