import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {all,overview,refresh,recoverPublicFeed} from './feeds/engine.mjs'
import {marketSourceHold,applyMarketSourceHold,heldSourceReason} from '../market-source-holds.mjs'
import {addCheckedMonth} from './feeds/checked-months.mjs'
import {sourceColumns,sourceStatusRows} from '../free-data-export.mjs'
import {repairSources} from './agents/source-engineer.mjs'
const snapshot=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
const original=id=>snapshot.feeds.find(f=>f.id===id)
test('held source metadata preserves exact historical points, provider error and actual attempt/success times',()=>{
 for(const id of [52,73]){
  const old=original(id),copy=structuredClone(old),held=applyMarketSourceHold(old)
  assert.deepEqual(old,copy)
  for(const key of ['points','attempted','success','reason','status','unit','label'])assert.deepEqual(held[key],old[key],key)
  assert.equal(held.refreshHeld,true);assert.equal(held.due,null)
  assert.equal(held.insight.state,old.status);assert.ok(held.licenseUrl.startsWith('https://'));assert.match(held.sourceLimitation,/pause/)
 }
 assert.equal(marketSourceHold('__proto__'),null);assert.equal(marketSourceHold(51),null)
 const rig=original(73)
 assert.equal(addCheckedMonth({...rig,points:[]}).points.length,0)
 assert.deepEqual(addCheckedMonth(rig).points,rig.points)
})
test('scheduler will not contact held source even with optional credential configured; no extra recovery',async t=>{
 const sql=new DatabaseSync(':memory:')
 t.after(()=>sql.close())
 sql.exec('CREATE TABLE feeds(id INTEGER PRIMARY KEY, attempted INTEGER, success INTEGER, due INTEGER, error TEXT, points TEXT)')
 const insert=sql.prepare('INSERT INTO feeds VALUES(?,?,?,?,?,?)')
 for(const spec of all){
  const f=original(spec.id)
  insert.run(spec.id,f?.attempted||0,f?.success||null,marketSourceHold(spec.id)?0:Date.now()+86400000,f?.status==='error'?f.reason:null,JSON.stringify(f?.points||[]))
 }
 function prepare(query,args=[]){const stmt=sql.prepare(query);return {bind:(...v)=>prepare(query,v),all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}
 const env={DB:{prepare},FINRA_CLIENT_PAIR:'synthetic-fixture-only'}
 const native=globalThis.fetch
 let calls=0
 globalThis.fetch=async()=>{calls++;throw Error('Unexpected request')}
 t.after(()=>{globalThis.fetch=native})
 const batch=await refresh(env)
 assert.equal(batch.updates.length,0);assert.equal(batch.remaining,0);assert.equal(calls,0)
 const result=await overview(env)
 for(const id of [52,73]){
  const f=result.feeds.find(f=>f.id===id),before=original(id)
  assert.equal(f.status,before.status);assert.equal(f.refreshHeld,true)
  assert.deepEqual(f.points,before.points);assert.equal(f.attempted,before.attempted);assert.equal(f.success,before.success);assert.equal(f.reason,before.reason)
  assert.equal(f.due,null)
  assert.equal(await recoverPublicFeed({...f,reason:'Forbindelsen mislykkedes'},async()=>{calls++}),null)
 }
 assert.equal(calls,0)
})
test('CSV exposes only the vetted held-source reason and limitation, never arbitrary provider error text',()=>{
 const record=['Example','Source','Measure','Global','Gratis','Daglig',[],'https://provider.test/series']
 const rows=sourceStatusRows([{id:52,record,feed:original(52)},{id:73,record,feed:original(73)},{id:1,record,feed:{id:1,points:[],reason:'private-provider-text',status:'error'}}],snapshot)
 const row=r=>Object.fromEntries(sourceColumns.map((k,i)=>[k,r[i]]))
 assert.equal(row(rows[1]).seneste_vaerdi,'');assert.equal(row(rows[1]).kildestatus,'key')
 assert.equal(row(rows[2]).seneste_vaerdi,1131);assert.equal(row(rows[2]).kildestatus,'error')
 for(const r of rows.slice(1,3)){assert.equal(row(r).automatisk_hentning_paa_pause,'ja');assert.ok(row(r).brugsbetingelser_url.startsWith('https://'));assert.match(row(r).kildebegraensning,/pause/)}
 assert.equal(row(rows[2]).aarsag_offentlig_ved_pause,'HTTP 403')
 assert.equal(row(rows[3]).aarsag_offentlig_ved_pause,'')
 assert.doesNotMatch(JSON.stringify(rows),/private-provider-text/)
 assert.doesNotMatch(heldSourceReason({id:73,reason:'private-provider-text'}),/private-provider-text/)
})
test('source engineer keeps held sources as explicit non-OK warnings, not repair candidates',async()=>{
 const feeds=[52,73].map(id=>applyMarketSourceHold(original(id)))
 let reads=0
 const {metrics,findings}=await repairSources({snapshot:{now:snapshot.now,feeds},retry:async()=>{reads++}})
 assert.equal(reads,0);assert.equal(metrics.gated,1);assert.equal(metrics.errors,1);assert.equal(metrics.repaired,0)
 assert.deepEqual(findings.map(f=>f.code),['publication_hold','publication_hold'])
})
