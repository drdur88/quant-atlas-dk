import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFrame} from './globe-history.mjs'
import {checkTimeline,coverage,newsSignals,DAY,geography} from '../geo-history.mjs'
import {timePoints} from '../geo-lens.mjs'
import {readFileSync} from 'node:fs'

const now=Date.UTC(2026,1,1,12)
const row=(title,region='Europa',time=now)=>({time,region,title,source:'A',url:'https://example.org/'+title})
const initial=()=>({version:1,places:{},frames:[]})
function frame(at,count=2,n=100,outlets=1){
  const groups=Object.fromEntries(Object.keys(geography).map(name=>[name,[0,0]]))
  groups.Europa=[count,outlets]
  return {at,news:{total:n,success:at,groups}}
}
const reference=Array.from({length:10},(_,i)=>frame(now-(10-i)*DAY))
const signal=frames=>newsSignals(frames,now).find(r=>r.id==='Europa')
test('An identical headline, duplicate URL, future item, old item or general interest story cannot inflate a region',()=>{
  const counts=coverage({items:[row('War in focus'),row('war IN focus'),row('Conflict','Europa',now-DAY),row('War ahead','Europa',now+1),row('Tourism'),{...row('Tariffs'),url:'https://example.org/War in focus'}]},now)
  assert.deepEqual(counts.groups.Europa,[1,1])
  assert.equal(counts.total,2)
})
test('Georadar normalises for news volume, excludes future frames and explains its score additively',()=>{
  const a=signal([...reference,frame(now,11,100,3)])
  assert.equal(a.flag,true)
  assert.equal(a.volume.typical,2)
  assert.equal(a.score,a.a+a.b)
  assert.deepEqual(signal([...reference,frame(now,11,100,3),frame(now+DAY,1)]),a)
  assert.equal(signal([...reference,frame(now,4,200,2)]).flag,false)
  assert.equal(signal([...reference,frame(now,11,100,1)]).flag,false)
})
test('Short, stale, duplicate-day, or thin media samples cannot trigger alerts',()=>{
  const stale=frame(now,15,100,5)
  stale.news.success=now-7*3600000
  for(const rows of [[...reference,stale],[...reference.slice(4),frame(now,12,100,2)],[...reference,frame(now,12,25,4)],[...Array(20).fill(reference[0]),frame(now,12,100,4)]]){
    assert.equal(signal(rows).score,null)
    assert.equal(signal(rows).flag,false)
  }
})
test('Same UTC day replaces the earlier snapshot. Earlier measurements and units remain distinct',()=>{
  const doc=initial()
  const save=(at,value,unit='ton')=>appendFrame(doc,{status:{now:at,feeds:[]},world:{
    ports:{items:[{id:'P',name:'Port',lat:55,lon:12,date:'2026-01-30',value,unit},{id:'missing',name:'Port',lat:55,lon:12,date:'2026-03-01',value:1}]}
  }})
  save(now,5);save(now+100,6);save(now+DAY,7,'kg')
  assert.equal(doc.frames.length,2)
  assert.equal(doc.frames[0].rows.length,1)
  assert.equal(timePoints(doc,doc.frames[0],'ports')[0].value,6)
  assert.equal(timePoints(doc,doc.frames[0],'ports')[0].unit,'ton')
  assert.equal(timePoints(doc,doc.frames[1],'ports')[0].unit,'kg')
  assert.throws(()=>save(now,9))
  assert.throws(()=>checkTimeline({...doc,frames:doc.frames.slice().reverse()}))
})
test('All seven globe layers, including each energy group, project archived observations',()=>{
  const doc=checkTimeline(JSON.parse(readFileSync(new URL('../history/globe.json',import.meta.url))))
  const f=doc.frames.find(frame=>frame.rows.length&&frame.scores.length)
  for(const layer of ['markets','passages','ports','oil','gas','euGas','banks','scores','news']){
    const points=timePoints(doc,f,layer)
    assert.ok(points.length>0,layer)
    assert.ok(points.every(p=>Number.isFinite(p.lon)&&Number.isFinite(p.lat)&&p.name&&p.date<=new Date(f.at).toISOString().slice(0,10)))
  }
})
