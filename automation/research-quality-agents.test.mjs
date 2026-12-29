import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseCatalogue,discover} from './agents/data-discovery.mjs'
import {scientificReview} from './agents/scientific-review.mjs'
import {discoveryRegistry} from './agents/discovery-registry.mjs'
import {buildResearch} from './agents/publication.mjs'

const date=Date.parse('2026-12-29T00:00:00Z')
const read=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))

test('Discovery identifies separately documented public candidates and uncertain reuse rights without downloading or ingesting',()=>{
  const catalogue=parseCatalogue(readFileSync(new URL('../data.js',import.meta.url),'utf8'))
  assert.ok(catalogue.length>0)
  const result=discover({catalogue:[],at:date})
  assert.equal(result.summary.candidates,4)
  assert.equal(result.summary.manualReview,3)
  assert.equal(result.summary.needsEvidence,1)
  assert.ok(result.candidates.every(c=>c.autoIngest===false&&c.liveAvailability==='not-tested'))
  assert.equal(result.candidates.find(c=>c.id==='bts-transtats-aggregate').rights.state,'unverified')
  const ilostat=result.candidates.find(c=>c.id==='ilo-labour-force')
  assert.equal(ilostat.access.state,'documented')
  assert.equal(ilostat.rights.state,'documented')
  assert.equal(ilostat.novelty,'provider-not-in-catalogue')
})

test('Discovery distinguishes an existing provider, exact dataset, stale or future evidence, and invalid input',()=>{
  const row=discoveryRegistry[0]
  const registry=[row]
  const existingProvider=discover({catalogue:[{name:'FAOSTAT general',provider:'FAO',url:'https://www.fao.org/faostat/'}],registry,at:date})
  assert.equal(existingProvider.candidates[0].novelty,'existing-provider-new-series-possible')
  const duplicate=discover({catalogue:[{name:'Other label',provider:'FAO',url:row.dataset}],registry,at:date})
  assert.equal(duplicate.candidates[0].status,'already-catalogued')
  const stale=discover({catalogue:[],registry,at:Date.parse('2027-07-01')})
  assert.equal(stale.candidates[0].status,'needs-evidence')
  assert.equal(stale.candidates[0].rights.state,'recheck-required')
  const future=discover({catalogue:[],registry,at:Date.parse('2026-12-27')})
  assert.equal(future.candidates[0].access.state,'unverified')
  assert.throws(()=>discover({catalogue:[],registry:[row,row],at:date}))
  assert.throws(()=>parseCatalogue("process.exit(1)"))
})

const hour=3600000, origin=Date.UTC(2026,11,28),at=origin+hour/4
function fixture(){
  const prices=(step,level)=>Array.from({length:144},(_,i)=>[
    origin+(i-143)*step,level*(1+0.01*Math.sin(i/3)+0.005*Math.cos(i/11))
  ])
  const feed={id:15,unit:'USD',label:'BTC/USD · Coinbase',kind:'close',status:'ok',
    attempted:at-1000,success:at-500,points:prices(hour,80000)}
  const wti={id:'WTI',unit:'USD/tønde',source:'EIA',cached:false,points:prices(24*hour,75)}
  return {status:{now:at,feeds:[feed]},energy:{now:at,groups:{energySpot:{attempted:at-1000,success:at-500,items:[wti]}}},papers:{items:[]}}
}

test('Scientific reviewer replays real code against a frozen synthetic fixture and reports scope limitations',()=>{
  const input=fixture(),report=buildResearch(input)
  const original=structuredClone(report)
  const review=scientificReview({...input,report})
  assert.equal(review.outcome,'reproduced-with-limitations')
  assert.equal(review.replay,'matches-frozen-artifact')
  assert.equal(review.summary.studies,2)
  assert.equal(review.summary.errors,0)
  assert.ok(review.summary.limitations>=6)
  assert.ok(review.findings.some(f=>f.code==='feature_availability_and_revision_vintage_not_proven'))
  assert.ok(review.findings.some(f=>f.code==='forecast_error_not_causal_or_trading_evidence'))
  assert.deepEqual(report,original)
})

test('Scientific reviewer independently rejects baseline tampering, temporal leakage and mistaken source binding',()=>{
  const input=fixture()
  for(const [damage,code] of [
    [r=>{r.studies[0].mae+=1},'paired_baseline_metrics_mismatch'],
    [r=>{r.studies[0].test[0].time=at+1},'temporal_or_explanation_evidence_invalid'],
    [r=>{r.studies[0].source='other'},'source_binding_mismatch'],
    [r=>{r.studies[0].review.verdict='Guaranteed profits'},'claim_class_invalid']
  ]){
    const sample=buildResearch(input);damage(sample)
    const result=scientificReview({...input,report:sample})
    assert.equal(result.outcome,'invalid')
    assert.ok(result.findings.some(f=>f.code===code),code)
    assert.notEqual(result.replay,'matches-frozen-artifact')
  }
})

test('Scientific reviewer reports unavailable snapshots as not verifiable and malformed reports as invalid',()=>{
  const input=fixture(),report=buildResearch(input)
  const result=scientificReview({report})
  assert.equal(result.outcome,'not-verifiable')
  assert.equal(result.replay,'not-verifiable')
  assert.ok(result.studies.every(s=>s.sourceQuality==='unverified'))
  assert.equal(scientificReview({report:null}).outcome,'invalid')
  const malformed=structuredClone(report)
  malformed.ledger[0].id='invalid id'
  const bad=scientificReview({report:malformed})
  assert.equal(bad.outcome,'invalid')
  assert.ok(bad.findings.some(f=>f.code==='ledger_identity_invalid'))
  assert.ok(bad.forward.every(row=>row.id!=='invalid id'))
})

test('Scientific reviewer reproduces the checked-in artifact when frozen inputs match',()=>{
  const report=read('history/research.json'),status=read('status.json'),energy=read('energy.json'),papers=read('papers.json')
  const result=scientificReview({report,status,energy,papers})
  // Data may be intentionally mismatched on a partially refreshed checkout;
  // then the guard must say not-verifiable, never manufacture reproduction.
  if(result.inputsMatch)assert.equal(result.replay,'matches-frozen-artifact')
  else assert.equal(result.outcome,'not-verifiable')
})
