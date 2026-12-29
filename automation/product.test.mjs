import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {executeScenario,servePublic,scenarioIds} from './product/usability-agent.mjs'
import {rankBacklog,evidenceMap} from './product/product-manager.mjs'
import {renderReport} from './product/check.mjs'
const report=rows=>({schema:1,method:'synthetic-browser-journeys',results:rows})
const result=(id,status)=>({id,status,configuredChecks:1,checks:[{label:'Configured check',passed:status==='pass'}],width:1440,pageErrors:0,externalRequestsBlocked:0})

test('Synthetic journeys stop on the first failed configured check, with no exception contents',async()=>{
 let last=false
 const row=await executeScenario('example',[['First',()=>{}],['Second',()=>{throw Error('not-for-report')}],['Third',()=>{last=true}]])
 assert.equal(row.status,'fail');assert.equal(row.configuredChecks,3);assert.equal(last,false)
 assert.deepEqual(row.checks,[{label:'First',passed:true},{label:'Second',passed:false}]);assert.equal(JSON.stringify(row).includes('not-for-report'),false)
})
test('Synthetic scenario success means all configured assertions passed',async()=>{
 const row=await executeScenario('x',[['A',()=>{}],['B',async()=>{}]])
 assert.equal(row.status,'pass');assert.equal(row.checks.length,row.configuredChecks)
})
test('Static preview serves only public tracked assets, not local or automation files',async()=>{
 const root=mkdtempSync(join(tmpdir(),'qa-ux-agent-'))
 let server
 try{
  execFileSync('git',['init','-q'],{cwd:root})
  writeFileSync(join(root,'index.html'),'public');writeFileSync(join(root,'private.json'),'not tracked');mkdirSync(join(root,'automation'));writeFileSync(join(root,'automation','internal.js'),'internal')
  execFileSync('git',['add','index.html','automation/internal.js'],{cwd:root})
  server=await servePublic(root)
  assert.equal(await (await fetch(server.base)).text(),'public')
  assert.equal((await fetch(server.base+'private.json')).status,404)
  assert.equal((await fetch(server.base+'automation/internal.js')).status,404)
 }finally{if(server)await server.close();rmSync(root,{recursive:true,force:true})}
})
test('Product manager ranks observed regression first, does not claim user feedback',()=>{
 const input=report([result('mobile','fail'),result('first-visit','pass')])
 const value=rankBacklog(input),first=value.items[0]
 assert.equal(first.id,'mobile-panels');assert.equal(first.tier,'reproduce-first');assert.equal(first.confidence,'synthetic-only')
 assert.equal(value.items.find(i=>i.id==='globe-entry').tier,'monitor-regression')
 assert.equal(value.items.find(i=>i.id==='detail-preferences').tier,'validate-next')
 assert.equal(value.items.find(i=>i.id==='human-task-study').tier,'hold-dependency')
 assert.equal(value.items.find(i=>i.id==='human-task-study').confidence,'unknown')
 assert.ok(value.criteria.some(c=>c.includes('not measured metrics')))
})
test('Missing, duplicate or wrong evidence remains unknown',()=>{
 assert.equal(evidenceMap({schema:1,method:'real-users',results:[result('mobile','pass')]}).size,0)
 assert.equal(evidenceMap(report([result('mobile','pass'),result('mobile','fail')])).size,0)
 assert.equal(evidenceMap(report([result('unknown','pass')])).size,0)
 const value=rankBacklog(null);assert.ok(value.items.every(i=>i.confidence==='unknown'))
})
test('All synthetic checks passed means monitor, not measured user value',()=>{
 const data=report(scenarioIds.map(id=>result(id,'pass'))),rank=rankBacklog(data)
 assert.equal(rank.items.filter(i=>i.tier==='monitor-regression').length,scenarioIds.length)
 assert.equal(rank.items.filter(i=>i.tier==='hold-dependency').length,2)
 assert.ok(rank.items.filter(i=>i.tier==='monitor-regression').every(i=>i.reason.includes('no real-user outcome')))
 const markdown=renderReport({usability:{...data,limitations:['Synthetic only']},product:rank})
 assert.match(markdown,/Synthetic only/);assert.match(markdown,/1 \/ 1/);assert.match(markdown,/No configured scenario failed/)
})
