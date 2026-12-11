import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildArchive,archiveSnapshot} from './archive.mjs'
import {snapshotAt,diffPoints,replayCSV} from '../radar-replay.mjs'

const feed = (points,props={}) => ({
  id:11,label:'WTI',unit:'USD',status:'ok',points,success:95,...props
})
const run = (now,...feeds) => ({status:{now,feeds}})
const t1 = run(100,feed([[10,0],[20,5],[30,-1],[40,4],[60,13.2]]))
const t2 = run(200,feed([[20,5],[30,4],[40,4],[60,13.2],[80,2]],{success:199}),feed([],{id:12}))
const t3 = run(300,feed([[20,7],[30,4],[40,4],[60,13.2],[80,2]],{status:'error',success:199}))
const inputs=[t1,t2,t3]
const archive = inputs.reduce((a,r)=>buildArchive(a,r),null)

test('exports only the selected observation prefix of the selected vintage',()=>{
  const v=snapshotAt(archive,150)
  const csv=replayCSV(v.feeds[0],v.now,2)
  assert.equal(csv.trim().split('\r\n').length,4)
  assert.ok(csv.includes('1970-01-01T00:00:00.030Z;-1'))
  assert.ok(!csv.includes('1970-01-01T00:00:00.040Z'))
  assert.ok(!csv.includes('1970-01-01T00:00:00.030Z;4'))
})

test('restores a vintage including original values, statuses, timestamps and definitions',()=>{
  assert.equal(snapshotAt(archive,99),null)
  for(const input of inputs){
    assert.deepEqual(snapshotAt(archive,input.status.now),input.status)
    assert.deepEqual(snapshotAt(archive,input.status.now+99),input.status)
  }
  assert.deepEqual(snapshotAt(archive,Infinity),t3.status)
  const updated=run(400,feed([[20,4]],{label:'New',unit:'EUR',success:null}))
  const changed=buildArchive(archive,updated)
  assert.deepEqual(snapshotAt(changed,Infinity),updated.status)
  assert.deepEqual(snapshotAt(changed,399),t3.status)
})

test('distinguishes revisions from newly observed values and expired observations',()=>{
  assert.deepEqual(diffPoints(t1.status.feeds[0].points,t2.status.feeds[0].points),
    {revised:[[30,4,-1]],added:[[80,2]],removed:[[10,0]]})
  assert.deepEqual(archive.runs[1].changes[0].blocks,[[30,50,4,2]])
  const unchanged=buildArchive(archive,run(400,...t3.status.feeds))
  assert.deepEqual(unchanged.runs.at(-1),{at:400,changes:[]})
})

test('the first retained snapshot is self-contained after compaction by count or size',()=>{
  const bounded=buildArchive(archive,run(400,...t2.status.feeds),{limit:2})
  assert.equal(bounded.runs.length,2)
  assert.equal(snapshotAt(bounded,299),null)
  assert.deepEqual(snapshotAt(bounded,300),t3.status)
  assert.deepEqual(snapshotAt(bounded,400).feeds,t2.status.feeds)
  const limit=Buffer.byteLength(JSON.stringify(buildArchive(null,t3)))+1
  const sized=inputs.reduce((a,r)=>buildArchive(a,r),null)
  const clipped=buildArchive(sized,run(400,...t3.status.feeds),{maxBytes:limit})
  assert.equal(clipped.runs.length,1)
  assert.deepEqual(snapshotAt(clipped,400).feeds,t3.status.feeds)
})

test('rejects invalid snapshots, duplicate timestamps, rewrites and backward time',()=>{
  assert.equal(buildArchive(archive,t3),archive)
  assert.throws(()=>buildArchive(archive,t1))
  assert.throws(()=>buildArchive(archive,run(300,feed([[2,1]]))))
  assert.throws(()=>buildArchive(archive,run(400,feed([[2,null]]))))
  assert.throws(()=>buildArchive(archive,run(400,feed([[2,3],[2,4]]))))
  assert.throws(()=>buildArchive(archive,run(400,feed([]),feed([]))))
  assert.throws(()=>buildArchive(null,t1,{maxBytes:10}))
  assert.throws(()=>snapshotAt({version:2,runs:[]},100))
})

test('supports in-memory persistence and leaves existing files intact on failed refresh',async()=>{
  const temp=await mkdtemp(join(tmpdir(),'qa-history-')), file=join(temp,'test.json')
  try {
    const first=await archiveSnapshot(t1,file)
    const second=await archiveSnapshot(t2,{path:file})
    assert.deepEqual(second,await archiveSnapshot(t2,{previous:first,path:null}))
    await assert.rejects(archiveSnapshot(t1,file))
    assert.deepEqual(JSON.parse(await readFile(file,'utf8')),second)
    await writeFile(file,'invalid')
    await assert.rejects(archiveSnapshot(t3,file))
    assert.equal(await readFile(file,'utf8'),'invalid')
  } finally {await rm(temp,{recursive:true,force:true})}
})

test('lossless deltas round-trip irregular intervals and a sliding window across 250 runs',()=>{
  let prior = null
  for(let i=1;i<=250;i++){
    const points=Array.from({length:13},(_,j)=>[(i+j)*1234567+j%4,Math.sin(i+j)])
    points[2][1]=-i
    const input=run(1800000000000+i,feed(points))
    prior=buildArchive(prior,input,{limit:8})
    assert.deepEqual(snapshotAt(prior,Infinity),input.status)
  }
  assert.equal(prior.runs.length,8)
})
