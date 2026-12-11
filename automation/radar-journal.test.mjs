import test from 'node:test'
import assert from 'node:assert/strict'
import {buildArchive} from './archive.mjs'
import {makeBrief} from './brief.mjs'
import {evaluateForecast,summarize} from '../radar-journal.mjs'
import {changes} from '../radar-brief.mjs'
import {mapScores} from '../radar-data.mjs'

const feed=(points,status='ok')=>({id:11,label:'Test',unit:'stk.',status,points})
const capture=(previous,now,rows,status)=>buildArchive(previous,{status:{now,feeds:[feed(rows,status)]}})
const entry={at:105,feedId:11,forecast:{label:'Test',unit:'stk.',prior:40,due:120,p:.75}}

test('Outcomes require an eligible observation from a later publication',()=>{
  const a=capture(null,100,[[95,40]])
  const b=capture(a,122,[[95,40],[119,50],[124,41]])
  const c=capture(b,135,[[95,40],[119,50],[124,41]])
  assert.equal(evaluateForecast(entry,c,130),null)
  assert.deepEqual(evaluateForecast(entry,c,150),{recorded:135,time:124,value:41,up:1,brier:.0625})
  const d=capture(c,160,[[95,40],[119,50],[124,20]])
  assert.equal(evaluateForecast(entry,d,180).value,41)
  assert.equal(evaluateForecast(entry,capture(null,160,[[124,20]]),180),null)
})
test('Changed units, stale reports and equal outcomes',()=>{
  const a=capture(null,100,[[99,40]])
  const b=capture(a,125,[[99,40],[123,39]],'stale')
  assert.equal(evaluateForecast(entry,b,129),null)
  const c=capture(b,130,[[99,40],[123,40]])
  assert.equal(evaluateForecast({...entry,forecast:{...entry.forecast,unit:'other'}},c,160),null)
  const result=evaluateForecast(entry,c,160)
  assert.equal(result.up,0)
  assert.deepEqual(summarize([entry,{...entry,result},{title:'Note'}]),{count:1,open:1,brier:.5625,expected:.75,actual:0})
})
test('Shared analysis remains usable without the browser or a private watchlist',()=>{
  const feeds=[feed(Array.from({length:80},(_,i)=>[i*3600000,40+Math.sin(i)]))]
  const brief=makeBrief({status:{now:300000000,feeds},papers:{items:[]}})
  assert.equal(brief.tested,4)
  assert.equal(brief.signals.length,1)
  assert.equal(brief.saved,undefined)
  assert.equal(brief.screened,0)
  const place=mapScores({feeds})[0]
  assert.equal(place.name,'Cushing')
  assert.equal(place.rows[0].id,11)
  assert.deepEqual(mapScores({feeds:[{...feeds[0],status:'error'}]}),[])
})
test('Morgenblik picks up same-timestamp corrections as well as additions',()=>{
  const seen={signals:[[5,100,10,false]]}
  const row={id:5,time:100,value:10,flag:false}
  assert.deepEqual(changes([row],seen),[])
  assert.equal(changes([{...row,value:11},{...row,id:7}],seen).length,2)
})
