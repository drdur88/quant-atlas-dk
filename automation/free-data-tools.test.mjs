import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {csv,utc,sourceStatusRows,sourceColumns,sourceSummary,coverageRows,coverageColumns,coverageSummary,impactWeekRows,impactColumns} from '../free-data-export.mjs'
import {sites} from '../coverage-model.mjs'
import {duration,firstIndex,day,dayKey,explain} from '../geo-impact-model.mjs'
const now=Date.UTC(2026,0,9),record=['Example','Publisher','Measure','Worldwide','Gratis','Daglig',[],'https://provider.test/series']
const feed={id:1,label:'Example series',unit:'%',status:'ok',points:[[now-day,-1],[now,0]],success:now,attempted:now,insight:{state:'ok'},sourceUrl:'https://public.test/data?id=1',attribution:'Publisher',licenseUrl:'https://public.test/terms'}
const sourceEntries=[{id:1,record,feed},{id:2,record:[...record]}]
const rowObject=(cols,row)=>Object.fromEntries(cols.map((k,i)=>[k,row[i]]))
const data=()=>JSON.parse(readFileSync('history/coverage.json','utf8'))

test('CSV distinguishes blanks from zero, uses BOM/CRLF and escapes formula-like text',()=>{
 const raw=csv([['status','n'],['=unsafe',-2],[' +unsafe',0],['\tunsafe',null],['text";line',undefined]])
 assert.ok(raw.startsWith('\uFEFF'));assert.ok(raw.includes('"\'=unsafe";"-2"'));assert.ok(raw.includes('"\' +unsafe";"0"'))
 assert.ok(raw.includes('"\'\tunsafe";""'));assert.ok(raw.includes('"text"";line";""'));assert.ok(raw.endsWith('\r\n'))
 assert.equal(utc(null),'');assert.equal(utc(now),'2026-01-09T00:00:00.000Z')
})
test('Source status export keeps visible rows only with timestamps, separate cache note and public provenance',()=>{
 const rows=sourceStatusRows(sourceEntries,{now,feeds:[feed]},{cached:true})
 assert.deepEqual(rows[0],sourceColumns);assert.equal(rows.length,3);assert.ok(rows.every(r=>r.length===sourceColumns.length))
 const value=rowObject(sourceColumns,rows[1]),missing=rowObject(sourceColumns,rows[2])
 assert.equal(value.seneste_vaerdi,0);assert.equal(value.seneste_observation_utc,utc(now));assert.equal(value.seneste_vellykket_hentning_utc,utc(now));assert.equal(value.snapshot_utc,utc(now));assert.equal(value.visning,'senest_indlaeste_snapshot');assert.equal(value.kvalitetsstatus,'Klar')
 assert.equal(missing.seneste_vaerdi,'');assert.equal(missing.seneste_observation_utc,'');assert.equal(missing.kildestatus,'missing');assert.equal(missing.kilde_url,record[7]);assert.equal(value.kilde_url,'https://public.test/data?id=1')
 assert.equal(sourceStatusRows(sourceEntries.slice(0,1),{now}).length,2)
})
test('Source error metadata does not leak raw reasons, secrets or credential-bearing URLs',()=>{
 const synthetic='not-a-real-credential'
 const unsafe={...feed,reason:synthetic,secret:synthetic,sourceUrl:'https://private.test/data?token='+synthetic,licenseUrl:'javascript:example()'}
 const rows=sourceStatusRows([{id:1,record,feed:unsafe}],{now})
 assert.ok(!JSON.stringify(rows).includes(synthetic));assert.equal(rowObject(sourceColumns,rows[1]).kilde_url,record[7]);assert.equal(rowObject(sourceColumns,rows[1]).brugsbetingelser_url,'')
})
test('Source quality summary distinguishes reference, missing and stale without treating successful retrieval as fresh',()=>{
 const base={...feed,maxAge:1}
 const results=sourceSummary([{feed:base},{feed:{...base,seriesType:'reference'}},{feed:{...base,points:[[now-3*day,1]]}},{}],{now})
 assert.deepEqual(results,{total:4,series:3,ready:1,reference:1,review:1,missing:1})
})
function fixtureCoverage(){
 const frame=(at)=>({at,rows:Object.fromEntries(sites.map(s=>[s.id,[[2,45,at],[0,null,at]]]))})
 const frames=[frame(now-day),frame(now)]
 frames[1].rows.sound[1]=null
 return {version:1,frames}
}
test('Coverage export labels observed samples vs zero fresh positions and no response',()=>{
 const doc=fixtureCoverage(),r=coverageRows(doc,'sound')
 assert.equal(r.length,5);assert.ok(r.every(row=>row.length===coverageColumns.length))
 const rows=r.slice(1).map(row=>rowObject(coverageColumns,row))
 assert.equal(rows[0].status,'positions_received');assert.equal(rows[0].antal_modtagne_friske_positioner,2);assert.equal(rows[0].median_position_alder_sekunder,45);assert.equal(rows[0].radius_km,100)
 assert.equal(rows[0].reference_tid_type,'lokal_hentetid');assert.equal(rows[0].stikproeve_reference_utc,utc(now-day));assert.equal(rows[0].graense_position_alder_sekunder,300)
 assert.equal(rows[1].reference_tid_type,'udbyderens_svartid');assert.equal(rows[1].graense_position_alder_sekunder,60)
 assert.equal(rows[1].status,'no_fresh_positions');assert.equal(rows[1].antal_modtagne_friske_positioner,0);assert.equal(rows[1].median_position_alder_sekunder,'')
 assert.equal(rows[3].status,'no_response');assert.equal(rows[3].antal_modtagne_friske_positioner,'');assert.equal(rows[3].stikproeve_reference_utc,'');assert.ok(rows[3].fortolkning.includes('ukendt'))
 assert.deepEqual(coverageSummary(doc,'sound').map(x=>[x.positions,x.zero,x.unavailable]),[[2,0,0],[0,1,1]])
 assert.equal(coverageRows(doc,'all').length,1+2*sites.length*2);assert.throws(()=>coverageRows(doc,'unknown'))
})
test('Current coverage archive exports only its actual approved frame/site/channel rows',()=>{
 const doc=data(),rows=coverageRows(doc)
 assert.equal(rows.length,1+doc.frames.length*sites.length*2)
 assert.ok(rows.slice(1).every(row=>row[9]===0||row[9]===''||Number.isSafeInteger(row[9])))
})
const site={id:'chokepoint1',name:'Sample passage'}
const impactDoc=(days)=>({version:1,end:'2026-01-09',series:{[site.id]:days},prices:{}})
test('Impact week export reproduces selected model from exactly 12 preceding blocks and selected week',()=>{
 const days=Array.from({length:duration},(_,i)=>[1+i%3,3+i%2,0,1,5]),doc=impactDoc(days),i=duration-1
 const rows=impactWeekRows(doc,site,i),model=explain(days,i)
 assert.equal(rows.length,14);assert.ok(rows.every(r=>r.length===impactColumns.length))
 const selected=rowObject(impactColumns,rows.at(-1)),before=rowObject(impactColumns,rows.at(-2))
 assert.equal(selected.rolle,'valgt_uge');assert.equal(selected.uge_slut_utc,doc.end);assert.equal(selected.passager_i_alt,model.current);assert.equal(selected.reference_gennemsnit_passager,model.typical);assert.equal(selected.z_score,model.score);assert.equal(selected.reference_uger_komplette,12)
 assert.equal(before.z_score,'');assert.equal(before.uge_slut_utc,dayKey(Date.parse(doc.end)-7*day));assert.equal(selected.kilde,'IMF PortWatch')
})
test('Impact incomplete block is blank rather than zero; no z-score from missing reference history',()=>{
 const days=Array(duration).fill(10),index=firstIndex;days[index]=null
 const rows=impactWeekRows(impactDoc(days),site,index),out=rowObject(impactColumns,rows.at(-1))
 assert.equal(out.passager_i_alt,'');assert.equal(out.dage_med_tal,6);assert.equal(out.z_score,null);assert.equal(out.markering,'ikke_vurderet');assert.equal(out.containerskibe_passager,'')
 assert.throws(()=>impactWeekRows(impactDoc(days),site,index-1))
})
