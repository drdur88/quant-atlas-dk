import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {buildArchive} from './archive.mjs'
import {makeBrief} from './brief.mjs'
import {evaluateForecast,summarize,reviewJournal,journalImport} from '../radar-journal.mjs'
import {openHistory} from '../history-store.mjs'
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
  assert.deepEqual(summarize([entry,{...entry,result},{title:'Note'}]),{count:1,open:1,missing:0,brier:.5625,expected:.75,actual:0})
})
test('Reviewing on day 32 resolves the first publication even if the price was revised',async()=>{
  const day=86400000,t0=Date.UTC(2026,0,1)
  const n={...entry,id:'F1',at:t0,forecast:{...entry.forecast,due:t0+day}}
  let archive,first
  for(let i=0;i<=256;i++){
    const points=[[t0,40]]
    if(i>=8)points.push([t0+day,i===8?41:35])
    archive=capture(archive,t0+day*i/8,points)
    if(i===8)first=archive
  }
  const now=t0+day*32
  assert.equal(archive.runs.length,240)
  assert.equal(evaluateForecast(n,archive,now),null)
  const second=capture(null,now,[[t0+day,35]])
  const month=(key,a,previous)=>({key,previous,count:a.runs.length,first:a.runs[0].at,last:a.runs.at(-1).at,
    sha256:createHash('sha256').update(JSON.stringify(a)).digest('hex')})
  const files={
    './history/index.json':{version:1,months:[month('2026-01',first,null),month('2026-02',second,t0+day)]},
    './history/2026-01.json':first,'./history/2026-02.json':second
  }
  const reads=[]
  const historyLoader=()=>openHistory({request:async url=>{
    reads.push(url)
    return Response.json(files[url])
  }})
  const review=await reviewJournal({entries:[n,{...n,id:'F2'}],archive,now,historyLoader})
  assert.deepEqual(reads,['./history/index.json','./history/2026-01.json'])
  assert.equal(review.stats.brier,.0625)
  assert.equal(review.stats.count,2)
  assert.equal(review.entries[0].result.value,41)
  assert.equal(review.entries[0].result.recorded,t0+day)
  assert.equal(n.result,undefined)
  await reviewJournal({entries:review.entries,archive,now,historyLoader})
  assert.equal(reads.length,2)
})
test('Uncovered forecasts stay distinct from open forecasts until data are available',async()=>{
  const past={...entry,id:'past'},future={...entry,id:'future',forecast:{...entry.forecast,due:300}}
  const archive=capture(null,180,[[135,41]])
  const entries=[past,future]
  for(const historyLoader of [async()=>({first:180}),async()=>{throw Error('offline')}]){
    const {stats,missing}=await reviewJournal({entries,now:200,archive,historyLoader})
    assert.equal(stats.open,1)
    assert.equal(stats.count,0)
    assert.equal(stats.missing,1)
    assert.equal(missing.has('past'),true)
  }
  let fetched=false
  const hot=await reviewJournal({entries,now:200,archive:capture(capture(null,100,[[95,40]]),170,[[135,41]]),
    historyLoader:async()=>{fetched=true}})
  assert.equal(fetched,false)
  assert.equal(hot.stats.count,1)
  assert.equal(hot.stats.open,1)
})
test('Journal restore is additive and rejects invalid or altered data before saving',()=>{
  const full={...entry,id:'x1',kind:'forecast',title:'Test',body:'Note',
    reading:{time:95,value:40,unit:'stk.',label:'Test',asOf:100},source:'#radar/test/11',
    result:{time:124,value:41,up:1,recorded:135,brier:.0625},
    review:{text:'Aftale',at:138}}
  const existing={kind:'note',title:'A',body:'B',id:'x2',at:105}
  const raw=entries=>JSON.stringify({version:1,entries})
  const {additions,skipped}=journalImport(raw([full,full,{...existing,title:'Ny'}]),[existing],200)
  assert.equal(skipped,2)
  assert.deepEqual(additions,[{...full,restoredResult:true}])
  assert.equal(existing.title,'A')
  assert.equal(journalImport(raw([full]),additions,200).additions.length,0)
  for(const fields of [{id:[]},{body:' '},{source:'https://example.com'},{forecast:{...full.forecast,p:1.5}},
    {result:{...full.result,brier:0}},{result:{...full.result,recorded:118}},{at:202},{feedId:'11'}]){
    assert.throws(()=>journalImport(raw([existing,{...full,...fields}]),[],200))
  }
  assert.throws(()=>journalImport('not JSON',[]))
  assert.throws(()=>journalImport('{"version":123,"entries":[]}',[]))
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
