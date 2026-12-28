// Review the existing frozen research artifact. Reuse the shared protocol
// and actual methodology, independently recompute metrics, and report limits.
// No external reads, credentials, data replacement or claims of peer review.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {knowledge,checkResearchEvidence,summarizeLearning} from './knowledge.mjs'
import {availableMarkets} from './hypothesis-generator.mjs'
import {buildResearch} from './publication.mjs'

const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b))
const safeId=id=>typeof id==='string'&&/^[a-z0-9-]{1,30}$/.test(id)?id:null
const validAt=at=>Number.isSafeInteger(at)&&at>0

export function scientificReview({report,status,energy,papers}){
  const findings=[],studies=[]
  const add=(severity,code,study=null)=>findings.push({severity,code,study})
  const at=validAt(report?.at)?report.at:null
  const allowed=['Robust i historisk test','Usikkert','Ingen forbedring']
  const validReport=report?.version===1&&at!==null&&Array.isArray(report.studies)&&Array.isArray(report.ledger)&&Array.isArray(report.skipped)
  if(!validReport)add('error','artifact_invalid')
  const inputsMatch=at!==null&&status?.now===at&&energy?.now===at&&Array.isArray(status.feeds)&&papers!=null
  let universe=null,replay='not-verifiable'
  if(inputsMatch){
    try{universe=availableMarkets({status,energy})}catch{add('error','source_artifact_invalid')}
  }else add('limitation','frozen_input_missing_or_mismatched')
  const seen=new Set()
  for(const study of validReport?report.studies:[]){
    const id=safeId(study?.id)
    const start=findings.length
    if(!id||seen.has(id)){add('error','study_identity_invalid',id);continue}
    seen.add(id)
    try{
      checkResearchEvidence(study,at)
      if(!validAt(study.origin)||study.origin>at||study.origin<study.test.at(-1).time)
        add('error','latest_origin_inconsistent',id)
    }catch{add('error','temporal_or_explanation_evidence_invalid',id)}
    const test=Array.isArray(study.test)?study.test:[]
    const paired=test.length>0&&test.every(r=>r&&[r.actual,r.prediction,r.baseline].every(v=>Number.isFinite(v)&&v>=0))
    let comparison=null
    if(paired){
      const mae=test.reduce((sum,r)=>sum+Math.abs(r.actual-r.prediction),0)/test.length
      const baseline=test.reduce((sum,r)=>sum+Math.abs(r.actual-r.baseline),0)/test.length
      const gain=baseline-mae
      comparison={n:test.length,mae,baselineMAE:baseline,gain}
      if(!near(mae,study.mae)||!near(baseline,study.reference)||!near(gain,study.gain))
        add('error','paired_baseline_metrics_mismatch',id)
      if(study.review?.verdict==='Robust i historisk test'&&gain<=0)
        add('error','claim_exceeds_paired_result',id)
    }else add('error','paired_baseline_missing',id)
    if(!allowed.includes(study.review?.verdict))add('error','claim_class_invalid',id)
    if(study?.hourly===true&&test.some(r=>r?.time-r?.origin!==2*3600000))
      add('error','hourly_interval_mismatch',id)
    const source=universe?.find(m=>m.id===id)
    const sourceQuality=!universe?'unverified':source?.moves&&source.source===study.source&&source.sourceUrl===study.sourceUrl&&source.count===study.count?'matches-frozen-eligible-series':'mismatch'
    if(sourceQuality==='mismatch')add('error','source_binding_mismatch',id)
    // A replay of today's snapshot cannot establish first-availability dates,
    // a true unseen historic information set or independence of observations.
    add('limitation','feature_availability_and_revision_vintage_not_proven',id)
    add('limitation','block_test_assumptions_and_out_of_sample_generalization_unproven',id)
    if(study?.imputed||test.some(r=>r?.imputed===true))add('limitation','peer_feature_imputation',id)
    studies.push({id,sourceQuality,comparison,claim:allowed.includes(study.review?.verdict)?study.review.verdict:null,
      adjustedP:Number.isFinite(study?.review?.adjusted)?study.review.adjusted:null,
      status:findings.slice(start).some(f=>f.severity==='error')?'invalid':'historical-evidence-with-limitations'})
  }
  if(validReport&&inputsMatch){
    try{
      // The exact stored ledger is kept; replay never issues additional entries.
      const recomputed=buildResearch({status,energy,papers},{version:report.version,at,ledger:report.ledger})
      replay=isDeepStrictEqual(recomputed,report)?'matches-frozen-artifact':'mismatch'
      if(replay==='mismatch')add('error','reproducible_replay_mismatch')
    }catch{replay='failed';add('error','reproducible_replay_failed')}
  }
  if(validReport&&!report.studies.length)add('limitation','no_eligible_hypotheses')
  if(validReport&&report.ledger.length===0)add('limitation','no_forward_observations')
  const safeLedger=validReport?report.ledger.filter(row=>safeId(row?.id)):[]
  if(validReport&&safeLedger.length!==report.ledger.length)add('error','ledger_identity_invalid')
  const forward=summarizeLearning(safeLedger)
  if(forward.length&&forward.every(m=>m.scored===0))add('limitation','forward_results_pending')
  add('limitation','literature_metadata_not_independent_peer_review')
  add('limitation','forecast_error_not_causal_or_trading_evidence')
  const errors=findings.filter(f=>f.severity==='error').length
  return {version:1,protocol:knowledge.version,at,scope:'Local artifact review, not external replication, proof of no leakage or investment advice.',
    outcome:errors?'invalid':replay==='matches-frozen-artifact'?'reproduced-with-limitations':'not-verifiable',
    replay,inputsMatch,summary:{studies:studies.length,errors,limitations:findings.length-errors},
    studies,forward,findings}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url),'utf8'))
  const review=scientificReview({report:read('history/research.json'),status:read('status.json'),
    energy:read('energy.json'),papers:read('papers.json')})
  process.stdout.write(JSON.stringify(review,null,2)+'\n')
  if(review.outcome==='invalid')process.exitCode=1
}
