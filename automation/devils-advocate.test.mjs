import test from 'node:test'
import assert from 'node:assert/strict'
import {challenge} from './agents/devils-advocate.mjs'

const repeat=(n,v)=>Array(n).fill(v)
const fixture=(id,deltas)=>({id,test:deltas.map((d,i)=>({
  time:(i+1)*3600000,actual:2,baseline:2+Math.max(0,d),prediction:2+Math.max(0,-d)
}))})

test('Paired MAE gains use the same outcomes and the strongest observation is removed once',()=>{
  const [a]=challenge([fixture('a',[4,4,-5,1,1])])
  assert.equal(a.first,4)
  assert.equal(a.second,-1)
  assert.equal(a.withoutLargest,0.25)
  assert.equal(a.p,1)
  assert.equal(a.adjusted,1)
  assert.equal(a.blocks,0)
  assert.equal(a.verdict,'Usikkert')
})

test('Exact sign flips keep neighboring losses paired and count all ties conservatively',()=>{
  const deltas=repeat(32,0)
  const cluster=fixture('together',deltas.map((_,i)=>Number(i<4)))
  const spread=fixture('apart',deltas.map((_,i)=>Number(i%8===0)))
  const tie=fixture('even',deltas)
  const win=fixture('every',repeat(32,1))
  const [a,b,c,d]=challenge([cluster,spread,tie,win])
  assert.equal(a.blocks,8)
  assert.equal(a.p,1/2)
  assert.equal(b.p,1/16)
  assert.equal(c.p,1)
  assert.equal(c.verdict,'Ingen forbedring')
  assert.equal(d.p,1/256)
  assert.equal(d.adjusted,4/256)
  assert.equal(d.verdict,'Robust i historisk test')
})

test('Holm preserves case order, equal p-values, monotonic correction and the complete family',()=>{
  const make=(id,n)=>fixture(id,[...repeat(n*4,1),...repeat((8-n)*4,0)])
  const family=[make('b',6),make('a',7),make('c',6),fixture('empty',[])]
  const before=structuredClone(family)
  const results=challenge(family)
  assert.deepEqual(results.map(f=>f.id),['b','a','c','empty'])
  assert.deepEqual(results.map(f=>f.p),[1/64,1/128,1/64,1])
  assert.deepEqual(results.map(f=>f.adjusted),[3/64,4/128,3/64,1])
  assert.deepEqual(family,before)
  assert.deepEqual(challenge(family),results)
  const fourth=challenge([make('edge',5),make('same',5)])
  assert.equal(fourth[0].adjusted,2/32)
  assert.equal(fourth[0].verdict,'Usikkert')
})

test('A small adjusted p is insufficient if the gain disappears in the second half',()=>{
  const [a]=challenge([fixture('regime',[...repeat(28,1),...repeat(28,0)])])
  assert.equal(a.blocks,14)
  assert.equal(a.p,1/128)
  assert.equal(a.second,0)
  assert.equal(a.verdict,'Usikkert')
  assert.ok(a.concerns.some(s=>s.includes('halvdel')))
  const [b]=challenge([fixture('outlier',[40,...repeat(31,-1)])])
  assert.equal(b.withoutLargest,-1)
  assert.ok(b.concerns.some(s=>s.includes('udelades')))
})

test('Invalid rows and short windows do not earn inferential evidence',()=>{
  assert.deepEqual(challenge([]),[])
  const data=fixture('short',repeat(31,1))
  assert.equal(challenge([data])[0].blocks,0)
  for(const changes of [{time:3600000},{actual:-1},{prediction:NaN},{baseline:Infinity}]){
    const sample=fixture('invalid',repeat(100,1))
    Object.assign(sample.test[1],changes)
    const [result]=challenge([sample])
    assert.equal(result.first,null)
    assert.equal(result.p,1)
    assert.equal(result.adjusted,1)
    assert.equal(result.verdict,'Usikkert')
  }
})

test('Decimal predictions equally far from the target are tied even after floating point rounding',()=>{
  const test=Array.from({length:56},(_,time)=>({time,actual:0.2,prediction:0.3,baseline:0.1}))
  const [a]=challenge([{id:1,test}])
  assert.equal(a.first,0)
  assert.equal(a.p,1)
  assert.equal(a.verdict,'Ingen forbedring')
})
