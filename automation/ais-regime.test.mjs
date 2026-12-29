import test from 'node:test'
import assert from 'node:assert/strict'
import {coveragePair,coverageRegime,allowedAISSource,AIS_CHANGE_AT,AIS_CHANGE_NOTICE,AIS_REGIME_BEFORE,AIS_REGIME_AFTER,sites} from '../coverage-model.mjs'
import {coverageRows,coverageColumns} from '../free-data-export.mjs'
import {summarize} from './coverage4.mjs'
import {readOpenWaters} from '../geo-traffic.mjs'
import {decodeVessels} from '../globe-vessels.mjs'

const before=AIS_CHANGE_AT-60000,after=AIS_CHANGE_AT
const sample=(at,count)=>[count,count?20:null,at]
const frame=(at,ship,plane)=>({at,rows:Object.fromEntries(sites.map(s=>[s.id,[ship,plane]]))})
test('Ship deltas stop across announced source regime, aircraft and same-regime zeros do not',()=>{
 const old=sample(before,4),empty=sample(after,0)
 const ship=coveragePair('ship',empty,old,after,before)
 assert.equal(ship.delta,null);assert.equal(ship.count,0)
 assert.equal(ship.state,'no_fresh_positions');assert.equal(ship.comparison,'ikke_sammenlignelig_kildeskift')
 assert.equal(ship.regime.id,AIS_REGIME_AFTER)
 assert.equal(coveragePair('plane',empty,old,after,before).delta,-4)
 assert.equal(coveragePair('ship',sample(after+60000,3),empty,after+60000,after).delta,3)
 assert.equal(coveragePair('ship',sample(before,0),sample(before-60000,3),before,before-60000).delta,-3)
 assert.equal(coveragePair('ship',null,old,after,before).count,null)
 assert.equal(coveragePair('ship',null,old,after,before).delta,null)
 assert.equal(coverageRegime('ship',sample(after,4),before).id,AIS_REGIME_AFTER)
 assert.equal(coverageRegime('ship',null,before).referenceType,'arkivets_stikproevetid')
 assert.equal(coverageRegime('plane',empty,after),null)
})
test('Coverage CSV retains historical counts, identifies announced UTC boundary, and never claims actual reduced traffic',()=>{
 const doc={version:1,frames:[frame(before,sample(before,4),sample(before,2)),frame(after,sample(after,0),sample(after,0)),frame(after+60000,null,sample(after+60000,3))]}
 const frozen=JSON.stringify(doc)
 const rows=coverageRows(doc,'sound').slice(1).map(row=>Object.fromEntries(coverageColumns.map((k,i)=>[k,row[i]])))
 assert.equal(rows[0].kilderegime,AIS_REGIME_BEFORE)
 assert.match(rows[0].kilde,/AISHub/)
 assert.equal(rows[0].antal_modtagne_friske_positioner,4)
 assert.equal(rows[2].antal_modtagne_friske_positioner,0)
 assert.equal(rows[2].kilderegime,AIS_REGIME_AFTER)
 assert.doesNotMatch(rows[2].kilde,/AISHub/)
 assert.match(rows[2].kilderegime_note,/faktisk skiftetid, kildeindhold og trafikdækning er ikke verificeret/)
 assert.equal(rows[2].kilderegime_kilde,AIS_CHANGE_NOTICE)
 assert.equal(rows[2].sammenligningsstatus,'ikke_sammenlignelig_kildeskift')
 assert.equal(rows[2].aendring_modtagne_positioner,'')
 assert.equal(rows[3].kilderegime,'')
 assert.equal(rows[3].aendring_modtagne_positioner,-2)
 assert.equal(rows[4].kilderegime_reference_type,'arkivets_stikproevetid')
 assert.equal(rows[4].antal_modtagne_friske_positioner,'')
 assert.equal(rows[5].aendring_modtagne_positioner,3)
 assert.equal(JSON.stringify(doc),frozen)
})
const site=sites[0]
const feature=(mmsi,source,positionAt)=>({type:'Feature',properties:{mmsi,kind:'vessel',source,position_at:new Date(positionAt).toISOString()},
 geometry:{type:'Point',coordinates:[site.lon,site.lat]}})
const feed=(at)=>({type:'FeatureCollection',features:[
 feature(230000001,'aishub:fixture',at-30000),feature(230000002,'station:fixture',at-30000),
 feature(230000003,'aisstream',at-30000),feature(230000004,'unknown',at-30000)
]})
test('All collectors reject known AISHub after cutoff, including recent pre-cutoff position; allowlisted independent sources unchanged',()=>{
 assert.equal(allowedAISSource('aishub',before),true)
 assert.equal(allowedAISSource('aishub:fixture',after),false)
 assert.equal(allowedAISSource('aisstream',before),false)
 assert.equal(allowedAISSource('unknown',after),false)
 for(const tag of ['station','udp','digitraffic','kystverket','barentswatch'])assert.equal(allowedAISSource(tag,after),true)
 assert.deepEqual(summarize(site,'ship',feed(before),before),[2,30,before])
 assert.deepEqual(summarize(site,'ship',feed(after),after),[1,30,after])
 assert.deepEqual(readOpenWaters(feed(before),site,before).points.map(p=>p.source),['aishub:fixture','station:fixture'])
 assert.deepEqual(readOpenWaters(feed(after),site,after).points.map(p=>p.source),['station:fixture'])
 const ac={now:after,ac:[{hex:'111111',lat:site.lat,lon:site.lon,seen_pos:20,alt_baro:6000}]}
 assert.deepEqual(summarize(site,'plane',ac,after),[1,20,after])
 const str=s=>Array.from(new TextEncoder().encode(s)),field=(k,a)=>[k*8+2,a.length,...a]
 function tile(source){
  const feature=[...field(2,[0,0,1,1,2,2]),24,1,...field(4,[9,32,32])]
  const layer=[...field(1,str('vessels')),...field(2,feature),
   ...['kind','source','position_age_s'].flatMap(s=>field(3,str(s))),
   ...['vessel',source].flatMap(s=>field(4,field(1,str(s)))),...field(4,[40,55]),40,32,120,2]
  return new Uint8Array(field(3,layer))
 }
 assert.equal(decodeVessels(tile('aishub'),0,0,0,before).length,1)
 assert.equal(decodeVessels(tile('aishub'),0,0,0,after).length,0)
 assert.equal(decodeVessels(tile('udp'),0,0,0,after).length,1)
 assert.equal(decodeVessels(tile('unknown'),0,0,0,after).length,0)
})
