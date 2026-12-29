import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {auditNews} from './news-maintenance/audit.mjs'
import {globalNewsSources,collectionKey} from '../global-news-sources.mjs'
import {collectionStatus} from './feeds/collections.mjs'
const hour=3600000,day=24*hour,at=Date.UTC(2026,11,29,12)
const s={...globalNewsSources.find(s=>s.id==='gv_es')}
const row={title:'Synthetic public headline',url:'https://es.globalvoices.org/example/',time:at-hour,timeKind:'published',author:'Fixture',sourceId:s.id,lang:s.lang,regions:['Europa'],regionBasis:'publisher-category'}
const group={attempted:at-1000,success:at-500,due:at-500+12*hour,items:[row]}
const audit=(g=group,spec=s)=>auditNews({world:{[collectionKey(spec)]:g},registry:[spec],at})
const codes=r=>[...r.sources.flatMap(s=>s.issues),...r.coordination].map(x=>x.code)
test('Six roles report a healthy reviewed source with no fetch, no writes and one shared cadence budget',()=>{
 const copy=structuredClone(group),r=audit()
 assert.equal(r.roles.length,6);assert.equal(r.status,'no-blocking-findings');assert.deepEqual(r.summary,{sources:1,blockingChecks:0,reviewChecks:0,withCurrent:1,withoutValidatedRetrieval:0,plannedCallsPerDay:2,plannedHttpAttemptsPerDay:4,maxPlannedHttpAttemptsPerDay:120,addedNetworkCalls:0})
 assert.deepEqual(group,copy);assert.doesNotMatch(JSON.stringify(r),/Synthetic public headline|https:|Fixture/)
})
test('Missing, failed, overdue and expired cache are review warnings not invented outage or zero news',()=>{
 for(const [g,expected] of [[{attempted:null,success:null,due:0,items:[]},'not-attempted'],[{attempted:at-hour,success:null,due:at+11*hour,items:[]},'no-validated-data'],[{...group,attempted:at-hour,success:at-3*day,due:at+11*hour},'newer-attempt-no-validation'],[{...group,attempted:at-2*day,success:at-2*day,due:at-36*hour},'overdue'],[{...group,items:[{...row,time:at-31*day}]},'retained-expired']]){
  const r=audit(g);assert.equal(r.status,'review-required');assert.ok(codes(r).includes(expected));assert.equal(r.summary.addedNetworkCalls,0)
 }
})
test('Schema, URL and dedup reviewers block invalid rows while report never includes raw URL or content',()=>{
 const bad={...row,title:'Synthetic secret text',url:'https://unrelated.example.test/?token=synthetic-secret',extra:'do not retain'}
 const r=audit({...group,items:[row,row,bad]})
 assert.equal(r.status,'blocked');for(const code of ['rows-invalid','duplicate-url','row-url-invalid'])assert.ok(codes(r).includes(code))
 assert.doesNotMatch(JSON.stringify(r),/synthetic-secret|unrelated\.example|Synthetic secret text|do not retain/)
 assert.equal(r.summary.addedNetworkCalls,0)
})
test('Registry additions must pass rights, host and cadence, with no fixed edition count',()=>{
 const second={...s,id:'future_reviewed',url:'https://es.globalvoices.org/another-feed'}
 const g2={...group,items:[{...row,sourceId:second.id}]}
 const r=auditNews({world:{[collectionKey(s)]:group,[collectionKey(second)]:g2},registry:[s,second],at})
 assert.equal(r.status,'no-blocking-findings');assert.equal(r.summary.sources,2);assert.equal(r.summary.plannedCallsPerDay,4)
 for(const [spec,issue] of [[{...s,periodHours:1},'budget-invalid'],[{...s,reviewed:'2027-01-01'},'rights-evidence-missing'],[{...s,url:'https://other.example.test/'},'scope-invalid']])assert.ok(codes(audit(group,spec)).includes(issue))
 assert.ok(codes(audit(group,{...s,reviewed:'2026-01-01'})).includes('rights-recheck-due'))
 assert.ok(codes(audit({...group,due:at+hour})).includes('budget-invalid'))
})
test('Unregistered source collection is rejected without repeating arbitrary key or data',()=>{
 const r=auditNews({world:{[collectionKey(s)]:group,globalNews_unregistered_private:group},registry:[s],at})
 assert.equal(r.status,'blocked');assert.ok(codes(r).includes('unknown-collection'));assert.doesNotMatch(JSON.stringify(r),/unregistered_private/)
})
test('Base saved world is valid at recorded latest attempt/success and reports actual available editions',()=>{
 const world=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
 const snapshotAt=Math.max(...globalNewsSources.flatMap(s=>[world[collectionKey(s)]?.attempted||0,world[collectionKey(s)]?.success||0]))+1
 const r=auditNews({world,at:snapshotAt})
 assert.notEqual(r.status,'blocked');assert.equal(r.summary.sources,globalNewsSources.length);assert.equal(r.summary.addedNetworkCalls,0)
})


test('Separate reviewed feed host is exact and never widens the article host',()=>{
 const spec={...s,feedHost:'feeds.example.test',url:'https://feeds.example.test/feed'}
 assert.equal(audit(group,spec).status,'no-blocking-findings')
 for(const invalid of [{...spec,feedHost:'https://feeds.example.test'},{...spec,feedHost:null},{...spec,url:'https://feeds.example.test.unrelated.test/feed'},{...spec,url:'https://feeds.example.test/feed?To%4ben=fixture'}])assert.ok(codes(audit(group,invalid)).includes('scope-invalid'))
 assert.ok(codes(audit({...group,items:[{...row,url:'https://feeds.example.test/article'}]},spec)).includes('row-url-invalid'))
 const duplicate={...spec,id:'duplicate_feed'}
 const r=auditNews({world:{[collectionKey(spec)]:group,[collectionKey(duplicate)]:group},registry:[spec,duplicate],at})
 assert.ok(codes(r).includes('registry-duplicate'))
})

test('Aggregate planned HTTP attempts include one retry per due refresh and enforce the 120/day estimate',()=>{
 const run=hours=>{
  const registry=hours.map((periodHours,i)=>({...s,id:'fixture_'+i,url:'https://es.globalvoices.org/feed/'+i,periodHours}))
  const world=Object.fromEntries(registry.map(spec=>[collectionKey(spec),{...group,due:at-500+spec.periodHours*hour,items:[{...row,sourceId:spec.id}]}]))
  return auditNews({registry,world,at})
 }
 const bound=run(Array(30).fill(12));assert.equal(bound.status,'no-blocking-findings');assert.equal(bound.summary.plannedHttpAttemptsPerDay,120)
 const over=run(Array(31).fill(12));assert.equal(over.status,'blocked');assert.equal(over.summary.plannedHttpAttemptsPerDay,124);assert.ok(codes(over).includes('aggregate-attempt-budget'))
 const mixed=run([...Array(29).fill(12),24,24]);assert.equal(mixed.status,'no-blocking-findings');assert.equal(mixed.summary.plannedHttpAttemptsPerDay,120);assert.equal(mixed.summary.plannedCallsPerDay,60)
})


test('Registry-only preflight blocks excessive planned calls before refresh without requiring any cached snapshot',()=>{
 const registry=Array.from({length:31},(_,i)=>({...s,id:'plan_'+i,url:'https://es.globalvoices.org/plan/'+i}))
 const r=auditNews({registry,at,planOnly:true});assert.equal(r.scope,'registry-plan-only');assert.equal(r.status,'blocked');assert.equal(r.summary.plannedHttpAttemptsPerDay,124);assert.equal(r.summary.withCurrent,null);assert.equal(r.summary.withoutValidatedRetrieval,null);assert.ok(codes(r).includes('aggregate-attempt-budget'));assert.ok(!codes(r).includes('cache-invalid'))
 const good=auditNews({registry:registry.slice(0,30),at,planOnly:true});assert.equal(good.status,'no-blocking-findings');assert.equal(good.summary.plannedHttpAttemptsPerDay,120)
})


test('Old cache missing a newly reviewed edition passes plan; existing collectionStatus initializes empty metadata before full audit',async()=>{
 const second={...s,id:'future_reviewed',url:'https://es.globalvoices.org/another-feed'}
 const registry=[s,second],oldWorld={[collectionKey(s)]:group}
 assert.equal(auditNews({registry,at,planOnly:true}).status,'no-blocking-findings')
 assert.equal(auditNews({registry,world:oldWorld,at}).status,'blocked')
 const db={prepare:()=>({bind:()=>({all:async()=>({results:[{key:collectionKey(s),attempted:group.attempted,success:group.success,due:group.due,payload:JSON.stringify(group.items)}]})})})}
 const migrated=await collectionStatus(db,Object.fromEntries(registry.map(spec=>[collectionKey(spec),spec.periodHours*hour])))
 assert.deepEqual(migrated[collectionKey(second)],{items:[],attempted:null,success:null,due:0})
 const r=auditNews({registry,world:migrated,at});assert.equal(r.status,'review-required');assert.equal(r.summary.blockingChecks,0);assert.ok(codes(r).includes('not-attempted'))
})
