import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedRows,correlation,supportsComparison,seriesFor} from '../radar-sammenlign.mjs'

const source=(id,points,period='day')=>({id,period,points:new Map(points)})

test('Only equal finite stored time keys are paired, sorted without filling gaps',()=>{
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

const day=86400000,now=Date.UTC(2026,11,28),hr=3600000
const f=(id,step,label='Fixture')=>({id,label,status:'ok',unit:'unit',points:Array.from({length:12},(_,i)=>[now-(11-i)*step,i+1])})
test('comparison validates the actual cadence, excludes future deliveries and keeps distinct provider date labels',()=>{
 const status={now,feeds:[f(33,day,'Tokyo 17 local'),f(27,day,'Nationalbanken'),f(92,day),f(15,hr)]}
 const energy={now,groups:{energyPower:{attempted:now,success:now,items:[
  {...f('DK1',hr),id:'DK1',name:'West',source:'Energinet'},
  {...f('DK2',hr/4),id:'DK2',name:'East',source:'Energinet',points:[...f('DK2',hr/4).points,[now+hr/4,7]]}
 ]}}}
 const all=seriesFor(status,energy)
 assert.deepEqual(all.map(s=>s.id),['15','27','33','DK2'])
 assert.equal(all.find(s=>s.id==='DK2').points.has(now+hr/4),false)
 const a=all.find(s=>s.id==='27'),b=all.find(s=>s.id==='33')
 assert.equal(pairedRows(a,b).length,12)
 assert.notEqual(a.label,b.label)
})
