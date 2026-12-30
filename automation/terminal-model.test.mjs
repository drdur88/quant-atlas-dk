import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chartWindow,changeFrom,inspectSeries,peersFor} from '../terminal-model.mjs'
import {seriesFor} from '../radar-sammenlign.mjs'

const hour=3600000,day=24*hour,now=Date.UTC(2026,11,29),status={now}
const sample=(id,step=day,n=12)=>({id,status:'ok',unit:'DKK',label:'Test',
  points:Array.from({length:n},(_,i)=>[now-(n-i-1)*step,100+i])})
const inspect=feed=>inspectSeries(feed,status)
const empty={rows:[],lines:[],indexed:false}

test('quality gates reject the entire series without changing history',()=>{
  const good=sample(27),points=good.points
  const broken=[{points:[]},{points:[points[0]]},{points:[null]}, {points:[7]},
    {points:[[now-day,1],[now,NaN]]},{points:[[now,2],[now,3]]},{points:points.slice().reverse()},
    {points:[...points,[now+1,2]]},{status:'error'},{status:'stale'},{status:'key'},
    {seriesType:'reference'},{insight:{state:'reference'}},{refreshHeld:true},{id:73},
    {kind:'close'},{insight:{state:'gap'}},{maxAge:1,points:points.slice(0,-2)}]
  for(const patch of broken){
    const raw={...good,...patch},copy=structuredClone(raw)
    const series=inspect(raw)
    assert.equal(series.ready,false)
    assert.ok(series.reason)
    assert.deepEqual(series.points,[])
    assert.deepEqual(chartWindow(series,null,10),empty)
    assert.deepEqual(raw,copy)
  }
  assert.equal(inspectSeries(good,{}).ready,false)
  assert.equal(inspect(undefined).ready,false)
})

test('changes preserve absolute units for rates and non-positive baselines',()=>{
  assert.deepEqual(changeFrom(80,84,'USD'),{value:5,unit:'%'})
  assert.deepEqual(changeFrom(4,3.75,'%'),{value:-.25,unit:'pct.point'})
  assert.deepEqual(changeFrom(.5,1,'pct.point'),{value:.5,unit:'pct.point'})
  assert.deepEqual(changeFrom(0,7,'DKK'),{value:7,unit:'DKK'})
  assert.deepEqual(changeFrom(-5,-2,'DKK/MWh'),{value:3,unit:'DKK/MWh'})
  assert.deepEqual(changeFrom(10,12,'°C'),{value:2,unit:'°C'})
  for(const pair of [[null,12],[1,undefined],[NaN,1],[1,Infinity],[Number.MIN_VALUE,1]])assert.equal(changeFrom(...pair,'USD'),null)
})

test('USD/DKK short history is usable. Pair by date before slicing and rebasing',()=>{
  const a={...sample(27,day,19),insight:{state:'short'}},b=sample(28,day,19)
  b.points=b.points.filter((_,i)=>![5,14,18].includes(i)).map(([t,v])=>[t,v*2+10])
  const original=structuredClone([a,b]),primary=inspect(a)
  assert.deepEqual([primary.ready,primary.reason,primary.frequency,primary.step],[true,'','Daglig',day])
  const peers=peersFor(primary,[a,b,sample(33,hour),sample(14,day,2),sample(23),sample(74),{...sample(50),refreshHeld:true}],status)
  assert.deepEqual(peers.map(p=>p.id),[28])
  const solo=chartWindow(primary,null,10)
  assert.equal(solo.indexed,false)
  assert.deepEqual(solo.rows,a.points.slice(-10))
  assert.deepEqual(solo.lines,[a.points.slice(-10).map(p=>p[1])])
  const expected=b.points.slice(-10).map(([t,y])=>[t,a.points.find(p=>p[0]===t)[1],y])
  const paired=chartWindow(primary,peers[0],10)
  assert.equal(paired.indexed,true)
  assert.deepEqual(paired.rows,expected)
  assert.deepEqual(paired.lines,[1,2].map(j=>expected.map(r=>r[j]/expected[0][j]*100)))
  assert.equal(chartWindow(primary,peers[0],0).rows.length,16)
  assert.equal(chartWindow(primary,peers[0],30).rows.length,16)
  assert.deepEqual([a,b],original)
})

test('no substitute for missing dates, incompatible cadences, or unusable bases',()=>{
  const a=inspect(sample(27)),peer=sample(28)
  const shifted=days=>({...peer,points:peer.points.map(([t,v])=>[t-days*day,v])})
  const zero=sample(53)
  zero.points[2][1]=0
  const incompatible=[a.feed,shifted(10),shifted(.5),zero,sample(28,7*day),sample(74,30*day),sample(11),sample(23),{...peer,status:'error'}]
  for(const raw of incompatible)assert.deepEqual(chartWindow(a,inspect(raw),0),empty)
  assert.deepEqual(peersFor(a,incompatible,status),[])
  assert.equal(chartWindow(a,inspect(shifted(9)),0).rows.length,3)
  assert.equal(chartWindow(inspect(zero),null,0).lines[0][2],0)
  const close=id=>({...sample(id,hour),kind:'close'})
  const gap=close(92)
  gap.points.splice(5,1)
  assert.deepEqual(peersFor(inspect(close(15)),[gap,close(93),close(94),sample(9,hour)],status).map(p=>p.id),[93,94])
  assert.deepEqual(peersFor(inspect(sample(74,30*day)),[sample(71,31*day),sample(30,30*day)],status).map(p=>p.id),[30])
})

test('published snapshot agrees with Radar groups and retains original observations',()=>{
  const live=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
  const groups=new Map(seriesFor(live).map(row=>[row.id,row.group]))
  for(const raw of live.feeds){
    const primary=inspectSeries(raw,live),solo=chartWindow(primary,null,0)
    assert.deepEqual(solo.rows,primary.ready?raw.points:[])
    for(const peer of peersFor(primary,live.feeds,live)){
      assert.ok(groups.has(String(primary.id)))
      assert.equal(groups.get(String(peer.id)),groups.get(String(primary.id)))
      const {rows,lines,indexed}=chartWindow(primary,peer,30)
      assert.ok(indexed&&rows.length>=3&&rows.length<=30)
      assert.deepEqual(lines.map(line=>line[0]),[100,100])
      const left=new Map(raw.points),right=new Map(peer.feed.points)
      for(const [t,x,y] of rows)assert.deepEqual([x,y],[left.get(t),right.get(t)])
    }
  }
})
