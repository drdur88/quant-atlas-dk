import test from 'node:test'
import assert from 'node:assert/strict'
import {countryProfile} from '../globe-country.mjs'
import {countrySeriesRows,countrySeriesColumns,csv} from '../free-data-export.mjs'

const now=Date.UTC(2026,11,28),hour=3600000,day=24*hour
const feed=(id,label,value,other={})=>({id,label,unit:'fixture',status:'ok',
 points:Array.from({length:6},(_,i)=>[now-(6-i)*hour,value+i-5]),...other})
const profile=(country,status)=>countryProfile({country,lon:123.456789,lat:12.345678,world:{news:{items:[]}},status,now})
const objects=rows=>rows.slice(1).map(row=>Object.fromEntries(countrySeriesColumns.map((k,i)=>[k,row[i]])))
const catalogue=Array.from({length:100},(_,id)=>['Kilde '+id,'Udgiver '+id,,,,,,'https://example.org/source/'+id])
test('Country export is exactly one latest saved value per displayed mapped series, with scope, date semantics and public source',()=>{
 const status={now,feeds:[
  feed(84,'København · vindprognose',0,{attempted:now,success:now-hour,sourceUrl:'https://example.org/forecast',licenseUrl:'https://example.org/license',attribution:'Public fixture credit'}),
  feed(23,'Vestdanmark · DK1',-2.5),feed(85,'København · ERA5',4),feed(88,'København · Previous Runs',5),
  feed(70,'Vestdanmark · DK1 EUR',6),feed(27,'Nationalbanken',7,{status:'stale'}),
  feed(33,'Tokyo',160),feed(55,'LEI',3,{points:[[now+1,3]]})
 ]}
 const selected=profile('Danmark',status),rows=countrySeriesRows(selected,status,catalogue),data=objects(rows)
 assert.deepEqual(data.map(x=>x.kilde_id),selected.measures.map(m=>m.f.id))
 assert.deepEqual(data.map(x=>x.land_iso2),Array(data.length).fill('DK'))
 assert.ok(!data.some(x=>x.kilde_id===33||x.kilde_id===55))
 const r=id=>data.find(x=>x.kilde_id===id)
 assert.equal(r(84).seneste_gemte_vaerdi,0)
 assert.equal(r(84).seneste_gemte_tidsnoegle_utc,new Date(now-hour).toISOString())
 assert.equal(r(84).snapshot_utc,new Date(now).toISOString())
 assert.equal(r(84).seneste_vellykket_hentning_utc,new Date(now-hour).toISOString())
 assert.equal(r(84).seneste_hentningsforsoeg_utc,new Date(now).toISOString())
 assert.equal(r(84).punkt_type,'modelprognose_ikke_observeret_vind')
 assert.equal(r(84).tidsnoegle_type,'prognosens_gyldighedstid_utc')
 assert.match(r(84).geografisk_afgraensning,/ikke observeret vind/)
 assert.equal(r(84).udgiver,'Udgiver 84')
 assert.equal(r(84).kilde_url,'https://example.org/forecast')
 assert.equal(r(84).brugsbetingelser_url,'https://example.org/license')
 assert.equal(r(84).brugsbetingelser_status,'henvisning_i_udtraek')
 assert.equal(r(23).seneste_gemte_vaerdi,-2.5)
 assert.equal(r(23).tidsnoegle_type,'leveringsstart_utc')
 assert.equal(r(23).seneste_vellykket_hentning_utc,'')
 assert.equal(r(23).brugsbetingelser_status,'ikke_dokumenteret')
 assert.match(r(70).geografisk_afgraensning,/ikke en ekstra geografisk måling/)
 assert.equal(r(85).tidsnoegle_type,'reanalyseret_utc_doegn')
 assert.equal(r(88).punkt_type,'arkiveret_prognose_ikke_observeret_temperatur')
 assert.equal(r(27).kvalitetsstatus,'Forældet')
 assert.match(r(27).begraensning,/ikke samlet national måling/)
 const raw=csv(rows)
 assert.doesNotMatch(raw,/123\.456789|12\.345678|Tokyo|private/i)
 assert.match(raw,/"-2\.5"/)
 assert.equal(countrySeriesRows(profile('Tyskland',status),status,catalogue).length,1)
})
test('Held records are metadata-only, unsafe links are dropped, unknown publisher and terms stay blank',()=>{
 const status={now,feeds:[
  feed(52,'TRACE',12345,{sourceUrl:'https://example.org/?token=PRIVATE'}),
  feed(64,'=FORMULA()',3,{sourceUrl:'https://example.org/?api_key=SECRET',licenseUrl:'javascript:void(0)',reason:'never-export-secret-error'}),
  feed(11,'Cushing',90,{refreshHeld:true}),feed(14,'VIX',0)
 ]}
 const selected=profile('USA',status),rows=countrySeriesRows(selected,status),data=objects(rows),r=id=>data.find(x=>x.kilde_id===id)
 assert.equal(r(52).eksport_status,'vaerdi_tilbageholdt')
 assert.equal(r(52).seneste_gemte_vaerdi,'');assert.equal(r(52).seneste_gemte_tidsnoegle_utc,'')
 assert.equal(r(52).brugsbetingelser_url,'https://developer.finra.org/specific-terms-fixed-income-data')
 assert.match(r(52).begraensning,/ny deling sat på pause/)
 assert.equal(r(11).seneste_gemte_vaerdi,'')
 assert.equal(r(64).kilde_url,'');assert.equal(r(64).udgiver,'')
 assert.equal(r(64).brugsbetingelser_url,'')
 assert.equal(r(14).seneste_gemte_vaerdi,0)
 const raw=csv(rows)
 assert.match(raw,/"'=FORMULA\(\)"/)
 assert.doesNotMatch(raw,/12345|token=|api_key=|never-export-secret-error/)
})
