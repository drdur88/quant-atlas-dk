import test from 'node:test'
import assert from 'node:assert/strict'
import {cities,countries} from '../globe-gazetteer.mjs'
import {coordinates,findPlaces,placeLink,sharedPlace} from '../globe-places.mjs'

test('Place search accepts signed latitude then longitude and Danish decimal commas',()=>{
  for(const s of ['55.68°N, 12.56°W','55,68° N · 12,56° V','55.68, -12.56','55,68; −12,56','55.68° -12.56°','55,68 -12,56']){
    assert.deepEqual(coordinates(s),{lat:55.68,lon:-12.56})
  }
  assert.deepEqual(coordinates('0,0'),{lat:0,lon:0})
  assert.deepEqual(coordinates('-90,180'),{lat:-90,lon:180})
  for(const s of ['91,12','-90.1,2','55,182','','200','1e2,4','NaN,2','0,1,2','+12,3,4,5','Berlin'])assert.equal(coordinates(s),null)
})
test('Geographic index has unique country keys and valid locations',()=>{
  const keys=new Set(countries.map(([code])=>code))
  assert.equal(keys.size,countries.length)
  assert.ok(cities.length>1000&&countries.length>220)
  for(const [code,lat,lon] of [...countries,...cities.map(([,code,lat,lon])=>[code,lat,lon])]){
    assert.ok(keys.has(code)&&/^([A-Z]){2}$/.test(code))
    assert.ok(Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180)
  }
})
test('Local names, country aliases, accents, saved places and market points are searchable',()=>{
  for(const [text,code] of [['koebenhavn','DK'],['Køben','DK'],['UK','GB'],['Copenhagen','DK'],['DK','DK'],['Aarhus','DK'],['Prishtinë','XK'],['Sri Lanka','LK'],['Colombo','LK'],['MALMO','SE'],['Berlin DE','DE']]){
    assert.equal(findPlaces(text)[0]?.code,code,text)
  }
  const point={id:'XCSE',name:'København · XCSE',tags:'Børs',layer:'Børser'}
  assert.equal(findPlaces('xcse',[point])[0]?.pointId,'XCSE')
  assert.equal(findPlaces('København',[point])[0]?.code,'DK')
  const favorite={name:'Min udsigt',layer:'#marked'}
  assert.equal(findPlaces('min udsigt',[],[favorite])[0]?.favorite,favorite)
  assert.deepEqual(findPlaces('   '),[])
  assert.equal(findPlaces('0,0')[0].lat,0)
})
test('A shared globe URL preserves only the public camera settings and data layer',()=>{
  const publicView={lat:55.67123,lon:-12.56789,zoom:12.5,mode:'intel',layer:'#marked/skibsruter',satellite:''}
  const link=placeLink('https://example.org/map/?session=private#radar',{...publicView,name:'family'})
  assert.equal(link,'https://example.org/map/?globe=55.67123,-12.56789,12.5,intel#marked/skibsruter')
  assert.deepEqual(sharedPlace(link),publicView)
  const sat={...publicView,satellite:'2024-02-29,2024-03-01',zoom:96}
  const offline=placeLink('file:///home/user/private/preview/index.html',sat)
  assert.ok(offline.startsWith('https://drdur88.github.io/quant-atlas-dk/?globe='))
  assert.deepEqual(sharedPlace(offline),{...sat,mode:'earth'})
})
test('Shared links reject impossible dates, unsupported views and invalid cameras',()=>{
  for(const input of ['91,0,1,atlas','0,181,1,atlas','0,1,0,atlas','0,1,97,atlas','0,0,NaN,atlas','0,5,3,constructor','0,0,3,earth&sat=2025-02-29','0,0,3,earth&sat=2018-02-23','0,0,3,earth&sat=2999-01-01','0,0,3,earth&sat=2023-08-01,2023-08-01',',0,1,atlas','0,1,1,atlas,2']){
    assert.equal(sharedPlace('https://example.org/?globe='+input+'#marked'),null,input)
  }
  assert.equal(sharedPlace('https://example.org/?globe=0,0,1,earth#lab'),null)
  for(const satellite of ['2018-02-23','2999-01-01','2023-08-01,2023-08-01'])assert.equal(placeLink('https://example.org/',{lat:0,lon:0,zoom:1,mode:'earth',layer:'#marked',satellite}),'')
})

test('Place sharing restores optional canonical detail without leaking names or unrelated settings',()=>{
 const view={lat:55.67,lon:12.57,zoom:12,mode:'earth',layer:'#marked',satellite:'',detail:'4424444',name:'Private name',token:'not-public'}
 const href=placeLink('https://example.org/map/?session=private#radar',view)
 const link=new URL(href)
 assert.equal(link.searchParams.get('detail'),'4424444')
 assert.ok(!href.includes('Private')&&!href.includes('session')&&!href.includes('token'))
 const shared=sharedPlace(href)
 assert.equal(shared.detail,'4424444')
 assert.equal(shared.lat,55.67)
 for(const bad of ['9999999','123','<script>','%','auto']){
  const invalid=placeLink('https://example.org/map/',{...view,detail:bad})
  assert.equal(new URL(invalid).searchParams.has('detail'),false)
  const incoming=new URL(href)
  incoming.searchParams.set('detail',bad)
  assert.equal(sharedPlace(incoming).detail,undefined)
 }
})
