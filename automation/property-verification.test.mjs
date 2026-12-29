// Fixed seeds and bounded cases: reproduce failures with seed/path, no external requests.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as fc from 'fast-check'
import {coveragePair,AIS_CHANGE_AT} from '../coverage-model.mjs'
import {intervalCoverage,energyCsvRows} from '../energy-presentation.mjs'
import {csv} from '../free-data-export.mjs'
import {csv as parse} from './feeds/engine.mjs'
import {publicSourceURL} from '../public-source-link.mjs'
import {publicParams,analysisLink,sharedAnalysis} from '../geo-share.mjs'
const opts={seed:731029,numRuns:160}
const count=fc.integer({min:0,max:10000}),sampleAt=AIS_CHANGE_AT-3600000
const sample=(n,at)=>n===null?null:[n,n===0?null:20,at]
test('Property: received counts, missing values and cross-regime deltas remain distinct',()=>{
 fc.assert(fc.property(fc.option(count,{nil:null}),fc.option(count,{nil:null}),fc.boolean(),(a,b,crossed)=>{
  const t=crossed?AIS_CHANGE_AT+3600000:sampleAt+1000
  for(const kind of ['ship','plane']){
   const p=coveragePair(kind,sample(b,t),sample(a,sampleAt),t,sampleAt)
   assert.equal(p.count,b)
   assert.equal(p.state,b===null?'unavailable':b===0?'no_fresh_positions':'positions_received')
   assert.equal(p.delta,a===null||b===null||kind==='ship'&&crossed?null:b-a)
  }
 }),opts)
})
test('Property: duplicates, missing and out-of-range interval points cannot inflate availability',()=>{
 const step=900000,base=Date.UTC(2026,11,29)
 fc.assert(fc.property(fc.integer({min:1,max:96}),fc.array(fc.tuple(fc.integer({min:-5,max:100}),fc.option(fc.integer({min:-200,max:200}),{nil:null})),{maxLength:120}),(slots,rows)=>{
  const points=rows.map(([i,v])=>[base+i*step,v])
  const expected=new Set(rows.filter(([i,v])=>i>=0&&i<slots&&v!==null).map(([i])=>i)).size
  assert.deepEqual(intervalCoverage(points,base,base+slots*step,step),{expected:slots,available:expected,missing:slots-expected})
 }),opts)
})
test('Property: energy CSV exports zero/negative and unmatched peers with original numeric semantics',()=>{
 const a={id:'DK1',unit:'DKK/MWh',group:'energyPower'},peer={...a,id:'DK2'}
 fc.assert(fc.property(fc.integer({min:-10000,max:10000}),fc.option(fc.integer({min:-10000,max:10000}),{nil:null}),(v,b)=>{
  const rows=energyCsvRows({a,peer,points:[[sampleAt,v/10,b===null?null:b/10]],snapshotAt:sampleAt,viewAt:sampleAt})
  const parsed=parse(csv(rows),';'),main=parsed[1][1],other=parsed[1][2]
  assert.equal(Number(main.replace(',','.')),v/10)
  assert.equal(other,b===null?'':String(b/10).replace('.',','))
 }),opts)
})
test('Property: structured public source URLs reject credential labels and unrelated hosts',()=>{
 const host='example.org'
 fc.assert(fc.property(fc.constantFrom('token','api_key','password','signature','session'),fc.integer({min:0,max:2}),fc.string({maxLength:32}),(key,depth,value)=>{
  // Force percent escapes even for unreserved characters, then nest them.
  let label=[...key].map(c=>'%'+c.charCodeAt(0).toString(16)).join('')
  for(let i=0;i<depth;i++)label=encodeURIComponent(label)
  assert.equal(publicSourceURL('https://'+host+'/?'+label+'='+encodeURIComponent(value),[host]),'')
  assert.equal(publicSourceURL('https://sub.'+host+'/read',[host]),'')
  assert.equal(publicSourceURL('https://'+host+'/read?series=1',[host]),'https://'+host+'/read?series=1')
 }),opts)
})
test('Property: only explicit public view fields round-trip; private/unrelated fields are not shared',()=>{
 const view={lon:12,lat:55,zoom:1.75,mode:'earth',layer:'#marked'}
 fc.assert(fc.property(fc.integer({min:1,max:1000000000}),fc.string({maxLength:64}),(at,secret)=>{
  const state={at,id:'sound',private_note:secret,secret:'PRIVATE_FIXTURE'}
  assert.deepEqual(publicParams('coverage',state),{at,id:'sound'})
  const link=analysisLink('https://example.org/atlas/?token=PRIVATE_FIXTURE',view,'coverage',state)
  assert.ok(link)
  const restored=sharedAnalysis(link)
  assert.deepEqual(restored.params,{at,id:'sound'})
  assert.doesNotMatch(link,/private_note|PRIVATE_FIXTURE/)
 }),opts)
})
