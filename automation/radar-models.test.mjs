import test from 'node:test'
import assert from 'node:assert/strict'
import {scanFeeds,explainFeed,ALERT_SCORE} from '../radar-models.mjs'

const feed=(values,id=1)=>({id,label:'Testserie',unit:'%',status:'ok',
  points:values.map((v,i)=>[1000*(i+1),v])})
const sample=n=>Array.from({length:n},(_,i)=>10+Math.sin(i*.72)+Math.cos(i*.33)*.3)
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' ≠ '+b)

test('requires 25 valid dates, keeps the final revision of a date, preserves input',()=>{
  const short=feed(sample(24))
  const valid=feed(sample(25))
  short.points.push(null,[25000,null],[NaN,15],[1000,12])
  assert.deepEqual(scanFeeds([null,short]),[])
  assert.equal(explainFeed(short),null)
  valid.points.reverse()
  valid.points.push([25000,-2])
  const copy=structuredClone(valid)
  const [entry]=scanFeeds([valid,short])
  assert.deepEqual(valid,copy)
  assert.equal(entry.time,25000)
  assert.equal(entry.value,-2)
  assert.equal(entry.changeUnit,'procentpoint')
  assert.equal(entry.change,entry.value-entry.previous)
  assert.equal(entry.referenceCount,19)
  assert.equal(explainFeed(valid).comparison.rows.length,0)
})

test('the last five changes never enter the fitted history',()=>{
  const before=sample(65)
  const a=feed([...before,10,9,10,9,10])
  const b=feed([...before,20,30,40,50,60],2)
  const scored=scanFeeds([a,b])
  const [shift,normal]=scored
  assert.equal(shift.id,2)
  assert.equal(shift.referenceCount,64)
  assert.equal(shift.median,normal.median)
  assert.equal(shift.scale,normal.scale)
  assert.ok(shift.flag)
  assert.ok(!normal.flag)
  assert.equal(explainFeed(b).models[1].score,100)
  approx(shift.z,(shift.change-shift.median)/shift.scale)
  // Adding older information outside the reference cannot change the fit.
  const longer={...b,points:[[0,-50000],...b.points]}
  assert.deepEqual(scanFeeds([longer])[0],shift)
})

test('flat histories, tied neighbours and a sudden decline are well-defined',()=>{
  const flat=feed(Array(40).fill(0))
  const jump=feed([...Array(39).fill(0),-1],2)
  const [a,b]=scanFeeds([flat,jump])
  assert.ok(a.flag && !b.flag)
  assert.ok(a.z<0 && Number.isFinite(a.z))
  assert.equal(b.z,0)
  const detail=explainFeed(flat)
  assert.equal(detail.counterfactual,null)
  assert.ok(detail.models.every(m=>m.score>=0 && m.score<=100))
  assert.ok(detail.comparison.rows.every(row=>row.selected===15 && row.hits===0))
})

test('exact feature contributions sum to the ensemble, and the alternative reproduces',()=>{
  const data=feed([...sample(55),30])
  const result=explainFeed(data)
  assert.deepEqual(result,explainFeed(data))
  assert.equal(result.score,scanFeeds([data])[0].score)
  assert.equal(result.models.length,4)
  assert.equal(result.contributions.length,3)
  approx(result.models.reduce((v,m)=>v+m.score*m.weight,0),result.score)
  approx(result.contributions.reduce((v,c)=>v+c.value,result.base),result.score)
  const alternative=result.counterfactual
  assert.ok(result.score>=ALERT_SCORE)
  assert.ok(alternative.score<ALERT_SCORE)
  const changed=structuredClone(data)
  changed.points.at(-1)[1]=alternative.value
  approx(scanFeeds([changed])[0].score,alternative.score)
  assert.equal(data.points.at(-1)[1],30)
})

test('comparison ranks prefix-only scores and evaluates the following change, including ties',()=>{
  const values=sample(41)
  values[31]=15
  const result=explainFeed(feed(values)).comparison
  const trials=[]
  for(let i=25;i<values.length;i++){
    const [row]=scanFeeds([feed(values.slice(0,i))])
    trials.push({score:row.score,hit:Math.abs(values[i]-row.value-row.median)>=2*row.scale})
  }
  const cutoff=trials.map(q=>q.score).sort((a,b)=>b-a)[Math.ceil(trials.length/5)-1]
  const top=trials.filter(q=>q.score>=cutoff)
  assert.equal(result.samples,trials.length)
  assert.equal(result.events,trials.filter(q=>q.hit).length)
  assert.equal(result.rows[0].selected,top.length)
  assert.equal(result.rows[0].hits,top.filter(q=>q.hit).length)
  for(const row of result.rows)approx(row.rate,row.hits/row.selected)
})
