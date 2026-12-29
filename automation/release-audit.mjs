// One read-only handoff for the existing agents. No procurement, repair,
// deployment, network fetching or new model training. Public aggregate only.
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {maintain} from './agents/chief-maintainer.mjs'
import {readMemory} from './agents/report.mjs'
import {inventory,scan} from './security/check.mjs'
import {scientificReview} from './agents/scientific-review.mjs'
import {discover,parseCatalogue} from './agents/data-discovery.mjs'

const ROOT=fileURLToPath(new URL('../',import.meta.url))
const finiteCount=n=>Number.isSafeInteger(n)&&n>=0
const numberOrNull=n=>finiteCount(n)?n:null
const sum=(values,fn)=>values.reduce((a,v)=>a+fn(v),0)
export function summarizeRelease({maintenance,security,research,discovery,product=null,runBrowser=false,at=null}){
 const checks=[]
 const add=(id,status,metrics)=>checks.push({id,status,metrics})
 const validMaintenance=typeof maintenance?.approved==='boolean'&&finiteCount(maintenance.total)&&finiteCount(maintenance.ok)&&maintenance.ok<=maintenance.total
 if(!validMaintenance)add('maintenance','incomplete',{})
 else add('maintenance',maintenance.approved?'pass':'block',{
  sourceTotal:maintenance.total,sourceOK:maintenance.ok,sourceNotOK:maintenance.total-maintenance.ok,
  sourceHeld:finiteCount(maintenance.held)&&maintenance.held<=maintenance.total-maintenance.ok?maintenance.held:null,
  snapshot:typeof maintenance.at==='number'&&Number.isFinite(maintenance.at)?new Date(maintenance.at).toISOString():null,
  observations:numberOrNull(maintenance.guard?.points),stale:numberOrNull(maintenance.guard?.stale),hourlyGaps:numberOrNull(maintenance.guard?.gaps)})
 if(!security||!Array.isArray(security.findings)||!['no-blocking-findings','review-required','incomplete'].includes(security.status))
  add('security','incomplete',{})
 else add('security',security.status==='no-blocking-findings'?'pass':security.status==='review-required'?'block':'incomplete',
  {tracked:numberOrNull(security.files),blocking:security.findings.filter(f=>f.severity==='high').length,
   reviewLeads:security.findings.filter(f=>f.severity==='medium'||f.severity==='low').length,
   advisoryCheck:security.audit?.status==='checked'?'checked':'not-run'})
 if(!research||!['invalid','reproduced-with-limitations','not-verifiable'].includes(research.outcome)||!finiteCount(research.summary?.errors))
  add('scientific-review','incomplete',{})
 else add('scientific-review',research.outcome==='invalid'||research.summary.errors?'block':research.outcome==='reproduced-with-limitations'?'pass':'incomplete',
  {studies:numberOrNull(research.summary.studies),errors:research.summary.errors,limitations:numberOrNull(research.summary.limitations),replay:research.outcome==='reproduced-with-limitations'?'matched-frozen-artifact':'not-matched'})
 if(!discovery||!Array.isArray(discovery.candidates)||!finiteCount(discovery.summary?.candidates))
  add('data-discovery','incomplete',{})
 else add('data-discovery',discovery.candidates.some(c=>c.autoIngest!==false)?'block':'pass',
  {candidates:discovery.summary.candidates,manualReview:numberOrNull(discovery.summary.manualReview),needsEvidence:numberOrNull(discovery.summary.needsEvidence),autoIngest:false})
 if(!runBrowser)add('synthetic-usability','not-run',{})
 else if(!Array.isArray(product?.usability?.results)||!product.usability.results.length)
  add('synthetic-usability','incomplete',{})
 else{
  const rows=product.usability.results
  const valid=rows.every(r=>['pass','fail'].includes(r.status)&&finiteCount(r.configuredChecks)&&Array.isArray(r.checks))
  const failed=valid&&rows.some(r=>r.status==='fail'||r.checks.some(c=>!c.passed)||r.pageErrors>0||r.checks.length!==r.configuredChecks)
  const metrics=valid?{scenarios:rows.length,passedScenarios:rows.filter(r=>r.status==='pass').length,
    configuredChecks:sum(rows,r=>r.configuredChecks),passedChecks:sum(rows,r=>r.checks.filter(c=>c.passed).length)}:{}
  add('synthetic-usability',!valid?'incomplete':failed?'block':'pass',metrics)
 }
 const status=checks.some(c=>c.status==='block')?'blocked':checks.some(c=>c.status==='incomplete')?'incomplete':'ready-for-human-review'
 return {schema:1,at:typeof at==='string'?at:null,status,checks,limits:[
  'Review only: no deployment, automatic source ingestion, repairs or investments.',
  'Source status is not proof every observation is true or global coverage is complete.',
  'Offline security scans do not replace runtime or registry audits. Reproduction is not peer review.',
  'Synthetic browser checks are not real user research; omitted checks are explicitly not run.'
 ]}
}
const tryRead=async fn=>{try{return await fn()}catch{return null}}
export async function auditRelease({root=ROOT,browser=false}={}){
 const read=name=>JSON.parse(readFileSync(resolve(root,name),'utf8'))
 const snapshot=await tryRead(()=>read('status.json')),energy=await tryRead(()=>read('energy.json')),papers=await tryRead(()=>read('papers.json'))
 const [maintenance,security,research,discovery]=await Promise.all([
  tryRead(async()=>{if(!snapshot||!energy)return null;return (await maintain({snapshot,previous:snapshot,energy,memory:readMemory(resolve(root,'history'))})).report}),
  tryRead(()=>scan(inventory(root))),
  tryRead(()=>scientificReview({report:read('history/research.json'),status:snapshot,energy,papers})),
  tryRead(()=>discover({catalogue:parseCatalogue(readFileSync(resolve(root,'data.js'),'utf8'))}))
 ])
 // Existing product agent starts only an isolated loopback preview and blocks
 // all external requests. No user browser or live data-provider tests.
 const product=browser?await tryRead(async()=>{const {run}=await import('./product/check.mjs');return run()}):null
 return summarizeRelease({maintenance,security,research,discovery,product,runBrowser:browser,at:new Date().toISOString()})
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2)
 if(args.some(s=>s!=='--browser')){console.error('Usage: node automation/release-audit.mjs [--browser]');process.exitCode=2}
 else{
  const report=await auditRelease({browser:args.includes('--browser')})
  console.log(JSON.stringify(report,null,2))
  process.exitCode=report.status==='blocked'?1:report.status==='incomplete'?2:0
 }
}
