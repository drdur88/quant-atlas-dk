import {appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {runUsability} from './usability-agent.mjs'
import {rankBacklog} from './product-manager.mjs'

export function renderReport({usability,product}){
 const lines=['# QuantAtlas · Synthetic User Testing and Product Manager','','## Synthetic user testing','','| Scenario | Viewport | Status | Assertions passed / configured | Unhandled page errors | External requests blocked |','| --- | ---: | --- | ---: | ---: | ---: |']
 for(const result of usability.results)lines.push('| '+[result.id,result.width+' px',result.status,result.checks.filter(c=>c.passed).length+' / '+result.configuredChecks,result.pageErrors,result.externalRequestsBlocked].join(' | ')+' |')
 lines.push('','### Observed failures (if any)','')
 const failed=usability.results.filter(r=>r.status==='fail')
 if(!failed.length)lines.push('No configured scenario failed in this run.')
 for(const row of failed)lines.push('- '+row.id+': '+(row.checks.find(c=>!c.passed)?.label||'Unhandled page error recorded.'))
 lines.push('','### Limitations','',...usability.limitations.map(x=>'- '+x),'','## Product backlog','',...product.criteria.map(x=>'- '+x),'','| Priority | Candidate | Impact judgment | Effort judgment | Confidence | New cost |','| --- | --- | --- | --- | --- | --- |')
 for(const item of product.items)lines.push('| '+[item.tier,item.title,item.impact,item.effort,item.confidence,item.cost].join(' | ')+' |')
 lines.push('','### Suggested next steps','')
 for(const item of product.items)lines.push('- **'+item.title+'**: '+item.reason+' '+item.next+' Criteria: '+item.success+' Dependencies: '+item.dependencies.join('; ')+'.')
 return lines.join('\n')+'\n'
}
export async function run(){
 const usability=await runUsability()
 return {usability,product:rankBacklog(usability)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const format=process.argv.slice(2)
 if(format.some(x=>x!=='--json')){console.error('Usage: node automation/product/check.mjs [--json]');process.exitCode=2}
 else try{
  const report=await run(),markdown=renderReport(report)
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,markdown)
  console.log(format.includes('--json')?JSON.stringify(report,null,2):markdown)
  process.exitCode=report.usability.results.some(r=>r.status==='fail')?1:0
 }catch{console.error('Synthetic browser check could not complete; no usability outcome asserted.');process.exitCode=2}
}
