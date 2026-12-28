import test from 'node:test'
import assert from 'node:assert/strict'
import {repairSources} from './agents/source-engineer.mjs'

const now=Date.UTC(2026,11,28,12)
const row=(id,fields={})=>({id,status:'error',attempted:now-60000,reason:'Tidsgrænse nået',...fields})
const frame=(...feeds)=>({now,feeds})

test('Model ranks only eligible public reads, with a neutral cold start and a hard limit of two',async()=>{
  const snapshot=frame(row(1),row(15),row(84),row(7),row(73,{reason:'HTTP 403'}))
  const copy=structuredClone(snapshot),called=[],evaluated=[]
  const result=await repairSources({snapshot,
    recoveryEstimate:id=>{evaluated.push(id);return ({1:.02,15:null,84:.19,7:.87})[id]},
    retry:async id=>{called.push(id);return true}
  })
  assert.deepEqual(evaluated,[1,15,84,7])
  assert.deepEqual(called,[7,15])
  assert.deepEqual(result.metrics,{checked:5,errors:3,gated:0,retried:2,repaired:2,recovered:0,alternatives:0})
  assert.deepEqual(result.findings.filter(f=>f.code==='retry_succeeded').map(f=>f.feedId),[15,7])
  assert.deepEqual(snapshot,copy)
})

test('Access, HTTP, stale, repeated, ambiguous and non-GET failures never trigger a read',async()=>{
  const previous={now:now-3*3600000,feeds:[row(21,{attempted:now-4*3600000})]}
  const snapshot=frame(
    row(52,{status:'key'}),row(73,{reason:'HTTP 403'}),row(17),row(100000),
    row(6,{reason:'HTTP 429'}),row(1,{reason:'HTTP 503'}),row(7,{reason:'HTTP 403'}),
    row(15,{reason:'Uventet dataformat'}),row(21),row(25,{secret:'hidden'}),
    row(26,{attempted:now-16*60000}),row(28,{attempted:now+1}),row(33,{attempted:null}),
    row(29,{status:'stale'}),row(30),row(30),row(49,{reason:'Unknown'}),row(88,{publicAlternative:true}))
  const called=[]
  const {findings,metrics}=await repairSources({snapshot,previous,retry:async id=>called.push(id)})
  assert.deepEqual(called,[])
  assert.equal(metrics.retried,0)
  assert.equal(metrics.gated,1)
  assert.match(findings.find(f=>f.feedId===52).action,/FINRA TRACE/)
  assert.match(findings.find(f=>f.feedId===73).action,/Baker Hughes.*alt\.mjs/)
  assert.equal(findings.find(f=>f.feedId===6).code,'rate_limit')
  assert.match(findings.find(f=>f.feedId===21).message,/endnu en hentning/)
  assert.match(findings.find(f=>f.feedId===15).action,/crypto\.mjs/)
})

test('Cached attempts are not replayed even on consecutive deployments',async()=>{
  const previous={now:now-45000,feeds:[row(1,{status:'ok',attempted:now-60000})]}
  const {metrics}=await repairSources({snapshot:frame(row(1)),previous,retry:async()=>true})
  assert.equal(metrics.retried,0)
})

test('Errors and callback details stay private, and only explicit success repairs a failure',async()=>{
  const privateText='simulated-provider-credential'
  const snapshot=frame(row(1,{label:privateText}),row(6,{reason:'Forbindelsen mislykkedes'}),row(13,{reason:privateText}))
  const result=await repairSources({snapshot,retry:async id=>{
    if(id===1)throw Error(privateText)
    return {success:true}
  }})
  assert.equal(result.metrics.retried,2)
  assert.equal(result.metrics.errors,3)
  assert.equal(result.metrics.repaired,0)
  assert.ok(!JSON.stringify(result).includes(privateText))
})

test('Diagnostic mode reports fresh recovery and public source transitions without extra network access',async()=>{
  const previous={now:now-120000,feeds:[row(1),row(24,{status:'ok'}),row(15)]}
  const snapshot=frame(row(1,{status:'ok',success:now}),row(24,{status:'ok',publicAlternative:true}),
    row(15,{status:'ok',success:now-3*3600000}),row(6))
  const {findings,metrics}=await repairSources({previous,snapshot})
  assert.equal(metrics.retried,0)
  assert.equal(metrics.recovered,1)
  assert.equal(metrics.alternatives,1)
  assert.deepEqual(findings.map(f=>f.code),['recovered','reader_changed','transport'])
  assert.match(findings[1].action,/ALFRED/)
})

test('Search can propose related sources for review without replacing series or acting on denials',async()=>{
  const {findings}=await repairSources({snapshot:frame(
    row(24,{reason:'Uventet dataformat'}),row(35,{reason:'HTTP 403'}))})
  assert.match(findings[0].action,/Real-Time Data Set/)
  assert.match(findings[0].action,/tilpas læseren for serie 24/)
  assert.doesNotMatch(findings[1].action,/Beslægtede/)
})
