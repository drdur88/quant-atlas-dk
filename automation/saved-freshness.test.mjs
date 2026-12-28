import test from 'node:test'
import assert from 'node:assert/strict'
import {coverageReading,coverageFreshness,sites} from '../coverage-model.mjs'
import {csv,coverageRows,coverageColumns} from '../free-data-export.mjs'
import {retrievalState,retrievalText,intervalCoverage,displayedIntervalCoverage,deliveryCoverage,energyCsvRows,pointKind} from '../energy-presentation.mjs'
import {buildModel,score,asOf} from '../energy-model.mjs'
const now=Date.UTC(2026,11,28,22,35),quarter=900000
const frame=at=>({at,rows:Object.fromEntries(sites.map(s=>[s.id,[[0,null,at],[5,30,at]]]))})
test('valid zero received positions remains distinct from missing and supports count-only changes',()=>{
 assert.deepEqual(coverageReading([0,null,now],[3,12,now-30000]),{state:'no_fresh_positions',count:0,age:null,delta:-3})
 assert.deepEqual(coverageReading([2,0,now],[0,null,now-30000]),{state:'positions_received',count:2,age:0,delta:2})
 assert.deepEqual(coverageReading(null,[2,0,now-30000]),{state:'unavailable',count:null,age:null,delta:null})
 assert.equal(coverageReading([0,null,now],null).delta,null)
})
test('sample age is relative to the most recent saved archive and overdue does not imply no real traffic',()=>{
 const doc={version:1,frames:[frame(now-3600000),frame(now)]}
 assert.deepEqual(coverageFreshness(doc,now+3*3600000),{latest:now,ageMinutes:180,overdue:false})
 assert.deepEqual(coverageFreshness(doc,now+7*3600000),{latest:now,ageMinutes:420,overdue:true})
 assert.equal(coverageFreshness({version:1,frames:[]},now).latest,null)
 const missing=frame(now);missing.rows.sound[1]=null
 const rows=coverageRows({version:1,frames:[missing]},'sound'),lookup=(row,k)=>row[coverageColumns.indexOf(k)]
 assert.equal(lookup(rows[1],'antal_modtagne_friske_positioner'),0)
 assert.equal(lookup(rows[2],'antal_modtagne_friske_positioner'),'')
 assert.match(lookup(rows[2],'fortolkning'),/ikke nødvendigvis manglende HTTP-svar/)
})
test('retrieval freshness labels group fetches and retained values separately from period dates',()=>{
 const prior=now-19*86400000
 const x=retrievalState({attempted:now,success:prior},true)
 assert.equal(x.state,'seneste_forsoeg_uden_valideret_nyt_udtraek')
 assert.equal(x.success,prior);assert.match(retrievalText(x),/ikke et valideret nyt udtræk/)
 assert.match(retrievalText(x),/gruppehentning/)
 assert.equal(retrievalState({attempted:now-1,success:now},true).state,'tidligere_gemt')
 assert.equal(retrievalState({success:null,attempted:null}).state,'ukendt_hentetid')
 assert.equal(retrievalState({success:prior,error:'HTTP 403'},true,'serie').scope,'serie')
 assert.match(retrievalText(null),/ingen selvstændig hentning/)
})
test('interval coverage counts the exact aligned slots, including zero/negative and gaps, without synthetic observations',()=>{
 const first=Date.UTC(2026,11,28,22,0),rows=[[first,0],[first+quarter,-2],[first+3*quarter,4]]
 assert.deepEqual(displayedIntervalCoverage(rows,quarter),{expected:4,available:3,missing:1})
 assert.deepEqual(intervalCoverage(rows,first+1,first+4*quarter,quarter),{expected:3,available:2,missing:1})
 assert.equal(displayedIntervalCoverage(rows,undefined),null)
 const full=Array.from({length:96},(_,i)=>[first+i*quarter,0])
 assert.deepEqual(deliveryCoverage(full,first,quarter),{expected:96,available:96,missing:0})
 assert.deepEqual(deliveryCoverage(full,first+6*3600000,quarter),{expected:96,available:72,missing:24})
})
test('energy export keeps decimal values, peer zeros and missing values distinct; marks future delivery and snapshot provenance',()=>{
 const t=Date.UTC(2026,11,28,22,30),a={id:'DK1',unit:'DKK/MWh',group:'energyPower',source:'Energinet',retrieval:retrievalState({success:now,attempted:now})}
 const peer={...a,id:'DK2'}
 const rows=energyCsvRows({a,peer,points:[[t,0,0],[t+quarter,-2.5,null]],snapshotAt:now,viewAt:now})
 const row=r=>Object.fromEntries(rows[0].map((k,i)=>[k,r[i]]))
 assert.equal(row(rows[1]).DK1,'0');assert.equal(row(rows[1]).DK2,'0')
 assert.equal(row(rows[2]).DK1,'-2,5');assert.equal(row(rows[2]).DK2,'')
 assert.equal(row(rows[1]).tidsstatus,'leveringstid_paa_eller_foer_visning')
 assert.equal(row(rows[2]).tidsstatus,'kommende_levering')
 assert.equal(row(rows[2]).punkt_type,'offentliggjort_leveringspris')
 assert.equal(row(rows[2]).dataudtraek_utc,new Date(now).toISOString())
 assert.equal(row(rows[2]).sammenligningsstatus,'ingen_observation_paa_samme_tid')
 assert.equal(pointKind({id:'wind',group:'energyGrid'}),'foreloebigt_kvartersgennemsnit')
})
test('model projection adds retrieval metadata without changing point values, timing or numerical score',()=>{
 const t=Date.UTC(2026,11,28,22),points=Array.from({length:6},(_,i)=>[t-(5-i)*quarter,i])
 const model=buildModel({groups:{energyGrid:{attempted:now,success:now-1000,items:[{id:'wind',unit:'MW',source:'Energinet',points}]}},world:{volumes:{items:[]}}})
 assert.deepEqual(model.wind.points,points)
 assert.deepEqual(asOf(model.wind,now),{time:t,value:5,delta:1,pct:25})
 assert.equal(model.wind.retrieval.state,'seneste_forsoeg_uden_valideret_nyt_udtraek')
 assert.equal(score(model.wind.points,now),score(points,now))
})

test('CSV preserves strict negative decimal values without enabling formula-like strings',()=>{
 const raw=csv([['-2,5','-2.5','-2','-2+3',' -2','-2E3','+2','@SUM(A1)','=SUM(A1)']])
 assert.equal(raw, '\uFEFF"-2,5";"-2.5";"-2";"\'-2+3";"\' -2";"\'-2E3";"\'+2";"\'@SUM(A1)";"\'=SUM(A1)"\r\n')
})
