import {backlog} from './backlog.mjs'
import {scenarioIds} from './usability-agent.mjs'
const allowedGoals=new Set(['globe-first','detail-control','share','accessible','evidence-quality'])
const impactRank={high:0,medium:1,low:2,unknown:3}
const effortRank={small:0,medium:1,large:2,unknown:3}
const tierRank={'reproduce-first':0,'validate-next':1,'monitor-regression':2,'hold-dependency':3}
export function evidenceMap(report){
 // Only accept the known synthetic schema. Unknown results must stay unknown.
 if(report?.schema!==1||report?.method!=='synthetic-browser-journeys'||!Array.isArray(report.results))return new Map()
 const counts=new Map()
 for(const row of report.results){if(row&&scenarioIds.includes(row.id))counts.set(row.id,(counts.get(row.id)||0)+1)}
 return new Map(report.results.filter(r=>r&&counts.get(r.id)===1&&scenarioIds.includes(r.id)&&['pass','fail'].includes(r.status)).map(r=>[r.id,r]))
}
export function rankBacklog(report,items=backlog){
 const observed=evidenceMap(report)
 const ranked=items.map(item=>{
  if(!allowedGoals.has(item.goal)||!Object.hasOwn(impactRank,item.impact)||!Object.hasOwn(effortRank,item.effort)||!Array.isArray(item.evidence)||item.evidence.some(id=>!scenarioIds.includes(id))||!['existing-stack','unknown','new-cost'].includes(item.cost)||!['available','not-confirmed'].includes(item.dependencyState))throw Error('Invalid backlog entry')
  const evidence=item.evidence.map(id=>({id,status:observed.get(id)?.status||'not-tested'}))
  const failed=evidence.some(e=>e.status==='fail')
  const covered=evidence.length>0&&evidence.every(e=>e.status==='pass')
  // Confidence describes evidence for the regression claim, never customer
  // impact, adoption, revenue or a true usability metric.
  const confidence=failed||covered?'synthetic-only':'unknown'
  const blocked=item.dependencyState!=='available'||item.cost!=='existing-stack'
  const tier=blocked?'hold-dependency':failed?'reproduce-first':covered?'monitor-regression':'validate-next'
  const reason=blocked?'Dependencies or incremental cost are unresolved; verify before implementation.':failed?'A configured synthetic check failed; reproduce before changing code.':covered?'Configured assertions passed; retain tests, but no real-user outcome is established.':'No conclusive synthetic result; validate this hypothesis before prioritizing a change.'
  return {...item,evidence,confidence,tier,reason}
 })
 ranked.sort((a,b)=>tierRank[a.tier]-tierRank[b.tier]||impactRank[a.impact]-impactRank[b.impact]||effortRank[a.effort]-effortRank[b.effort]||a.id.localeCompare(b.id))
 return {schema:1,method:'qualitative-evidence-first-prioritization',criteria:['Reproduce observed synthetic failures first; then validate unknown checks, preserve passing regression coverage, hold unresolved dependencies or costs.','Within a tier: estimated impact, estimated effort, stable identifier.','Impact and effort are declared planning judgments, not measured metrics; confidence is limited to the evidence type.','Cost existing-stack means no new cost category is proposed, not a guarantee of zero hosting expense.','No automatic production changes or promises of user benefit.'],items:ranked}
}
