import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedRows,correlation,supportsComparison} from '../radar-sammenlign.mjs'

const source=(id,points,period='day')=>({id,period,points:new Map(points)})

test('Only simultaneous finite observations are paired, sorted without filling gaps',()=>{
  const a=source('A',[[5,12],[4,NaN],[3,15],[2,13],[1,12]])
  const b=source('B',[[1,4],[2,Infinity],[4,8],[5,7],[6,9]])
  assert.deepEqual(pairedRows(a,b),[[1,12,4],[5,12,7]])
  assert.deepEqual(pairedRows(a,a),[])
  assert.deepEqual(pairedRows(a,{...b,period:'hour'}),[])
})

test('Ten changes are required and constants have no defined correlation',()=>{
  const rows=Array.from({length:11},(_,i)=>[i,i**2+1,2*(i**2+1)])
  assert.equal(correlation(rows.slice(1),true),null)
  assert.equal(correlation(rows.map(([i,a])=>[i,a,8]),false),null)
  assert.ok(Math.abs(correlation(rows,true)-1)<1e-10)
})

test('Zero and negative prices can be compared through differences only',()=>{
  const rows=Array.from({length:12},(_,i)=>[i,i*i-4,9-i*i])
  assert.equal(correlation(rows,true),null)
  assert.ok(Math.abs(correlation(rows,false)+1)<1e-10)
})

test('Raw correlation uses adjacent changes, not chart levels',()=>{
  const rows=Array.from({length:11},(_,i)=>[i,100+2*i+(i%2),100+2*i-(i%2)])
  assert.ok(Math.abs(correlation(rows,false)+1)<1e-10)
})

test('Links accept the dashboard aliases for energy, but reject unknown series',()=>{
  for(const id of [11,'WTI',23,'DK1',15,'92'])assert.equal(supportsComparison(id),true)
  assert.equal(supportsComparison('UNKNOWN'),false)
})
