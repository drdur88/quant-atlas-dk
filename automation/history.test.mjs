import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {appendHistory} from './history.mjs'
import {iterateArchive,openHistory,snapshotAt,validateIndex} from '../history-store.mjs'

const run=(now,...feeds)=>({status:{now,feeds}})
const feed=(points,more={})=>({id:11,label:'WTI',unit:'USD',status:'ok',success:null,kind:'price',seriesType:'level',points,...more})
const day=86400000
const start=Date.UTC(2026,11,30),year=Date.UTC(2027,0,1)
const first=run(start,feed([[start,100]]),feed([],{id:20}))
const revised=run(start+day,feed([[start,101],[start+day,105]]),feed([],{id:20}))
const checkpoint=run(year,feed([[start,102],[start+day,105],[year,117]]))
const next=run(year+day,feed([[start+day,105],[year,119],[year+day,123]]))

async function fixture(t){
  const directory=await mkdtemp(join(tmpdir(),'qa-history-'))
  t.after(()=>rm(directory,{recursive:true,force:true}))
  const path=key=>join(directory,key+'.json')
  const calls=[]
  const request=async url=>{
    const key=url.split('/').at(-1).slice(0,-5)
    calls.push(key)
    return {ok:true,json:async()=>JSON.parse(await readFile(path(key),'utf8'))}
  }
  return {path,calls,open:()=>openHistory({request}),write:input=>appendHistory(input,{directory})}
}

test('months start with independent checkpoints, older files stay unchanged and as-of lookups never jump ahead',async t=>{
  const {write,path,open,calls}=await fixture(t)
  await write(first)
  await write(revised)
  const before=await readFile(path('2026-12'),'utf8')
  await write(checkpoint)
  await write(next)
  assert.equal(await readFile(path('2026-12'),'utf8'),before)
  const h=await open()
  assert.equal(h.first,start)
  assert.equal(h.last,year+day)
  assert.equal(await h.at(start-1),null)
  assert.deepEqual(calls,['index'])
  assert.deepEqual(await h.at(year),checkpoint.status)
  assert.deepEqual(await h.at(Infinity),next.status)
  assert.deepEqual(calls,['index','2027-01'])
  assert.deepEqual(await h.at(year-1),revised.status)
  assert.deepEqual(await h.at(start),first.status)
  const archive=await h.archive()
  assert.throws(()=>snapshotAt({...archive,runs:archive.runs.slice().reverse()},Infinity),/tidslinje/)
  for(const input of [first,revised,checkpoint,next])
    assert.deepEqual(snapshotAt(archive,input.status.now),input.status)
  assert.deepEqual(calls,['index','2027-01','2026-12'])
  assert.deepEqual(await Array.fromAsync(h.vintages(year,year+day-1,[20])),[
    {now:start+day,feeds:[revised.status.feeds[1]]},{now:year,feeds:[]}
  ])
  await assert.rejects(h.at(NaN),/tidspunkt/)
  await assert.rejects(h.archive(year,start),/periode/)
})

test('streamed evaluations retain only the last preceding snapshot, unchanged feeds and the first observed value',async t=>{
  const {write,open}=await fixture(t)
  const forecast=run(start,feed([[start,100],[year,888]]))
  const unchanged=run(start+day,...forecast.status.feeds)
  const stale=run(year,feed([[year,777]],{status:'error'}))
  for(const input of [forecast,unchanged,stale,next,run(year+2*day,feed([[year,125]]))])await write(input)
  const h=await open()
  assert.deepEqual(await h.at(start),forecast.status)
  const timeline=await Array.fromAsync(h.vintages(start+day+1,year+day,[11]))
  assert.deepEqual(timeline,[run(start+day,feed([[start,100]])).status,stale.status,next.status])
  assert.deepEqual(await Array.fromAsync(h.vintages(-Infinity,start-1)),[])
  assert.deepEqual(await Array.fromAsync(h.vintages(year+3*day,Infinity,[])),[{now:h.last,feeds:[]}])
  assert.deepEqual([...iterateArchive(await h.archive(),[11])],await Array.fromAsync(h.vintages()))
  assert.deepEqual(await h.firstObservations(11,{since:year,label:'WTI',unit:'USD'}),[
    {time:year,value:119,recorded:year+day},
    {time:year+day,value:123,recorded:year+day}
  ])
  assert.deepEqual(await h.firstObservations(11,{since:year,until:year}),[])
  assert.deepEqual(await h.firstObservations(11,{unit:'EUR'}),[])
})

test('conflicting replays fail, retries are idempotent and a definition change starts a fresh series',async t=>{
  const {write,open}=await fixture(t)
  const initial=await write(first)
  assert.deepEqual(await write(first),initial)
  await assert.rejects(write(run(start,feed([[start,104]]))),/Modstridende/)
  await assert.rejects(write(run(start-1,feed([]))),/baglæns/)
  const replacement=run(start+1,feed([[start,103]],{kind:'rate'}))
  await write(replacement)
  const h=await open()
  const a=await h.loadMonth('2026-12')
  assert.equal(a.runs.length,2)
  assert.equal(a.runs[1].changes[0].kind,'rate')
  assert.deepEqual(await h.at(start),first.status)
  assert.deepEqual(await h.at(),replacement.status)
})

test('tampering, missing files and incomplete manifests cannot become a new historical baseline',async t=>{
  const {write,open,path}=await fixture(t)
  await write(first)
  const index=await write(checkpoint)
  assert.throws(()=>validateIndex({...index,months:index.months.slice(1)}),/arkivled/)
  const file=path('2027-01')
  const body=await readFile(file,'utf8')
  await writeFile(file,body.replace(',117]',',999]'))
  const h=await open()
  await assert.rejects(h.at(year),/Uoverensstemmelse/)
  await assert.rejects(write(next),/Uoverensstemmelse/)
  await writeFile(file,body)
  assert.deepEqual(await h.at(year),checkpoint.status)
  await rm(path('2026-12'))
  await assert.rejects(write(next),/historikindeks/)
  await rm(path('index'))
  await assert.rejects(write(next),/historikindeks/)
})

test('one busy month exceeds the 240-run rolling window without trimming or duplicating unchanged observations',async t=>{
  const {write,open}=await fixture(t)
  const initial=run(year,feed([[year,4]]))
  for(let i=0;i<242;i++)await write(run(year+i*3600000,...initial.status.feeds))
  const h=await open()
  const a=await h.loadMonth('2027-01')
  assert.equal(a.runs.length,242)
  assert.ok(a.runs.slice(1).every(run=>run.changes.length===0))
  assert.deepEqual(await h.at(year),initial.status)
  assert.deepEqual((await h.at()).feeds,initial.status.feeds)
})
