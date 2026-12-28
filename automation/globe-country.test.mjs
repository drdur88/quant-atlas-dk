import {test} from 'node:test'
import assert from 'node:assert/strict'
import {countryProfile} from '../globe-country.mjs'
import {exchanges} from '../world-exchanges.mjs'

const now=Date.UTC(2026,11,15)
const series=(id,value=4)=>({id,label:'Test',status:'ok',points:Array.from({length:30},(_,i)=>[now-(29-i)*86400000,value+i])})
const status={now,feeds:[series(13),series(1),series(14),series(6),series(53),series(27)]}
const article=(title,url='https://example.org/')=>({title,time:now,url})
const world={
  news:{items:[article('Tell us your view'),article('US rates'),article('U.S. economy'),article('An unusual surprise'),article('Denmark and Sweden'),article('Danmark på vej'),article('Danmark', 'javascript:void(0)')]},
  banks:{items:[{id:'ecb'},{id:'fed'}]},
  ports:{items:[{id:'port67'},{id:'port446'}]},
  euGas:{items:[{id:'gas-eu-eu'},{id:'gas-eu-dk'}]}
}
function inspect(country,opts={}){
  return countryProfile({country,lon:12,lat:55,world,status,...opts})
}
test('National datasets, local ports and exchanges are associated explicitly',()=>{
  const dk=inspect('Danmark')
  assert.deepEqual(dk.local.map(x=>x.id),['XCSE'])
  assert.deepEqual(dk.measures.map(x=>x.f.id).sort(),[13,27])
  assert.deepEqual(dk.markers.map(x=>x.id),['gas-eu-dk','port67'])
  assert.deepEqual(dk.stories.map(x=>x.title),['Denmark and Sweden','Danmark på vej'])
  const de=inspect('Tyskland')
  assert.equal(de.measures.length,0)
  assert.deepEqual(de.markers.map(x=>x.id),['port446'])
})
test('News matching uses explicit country names and avoids English pronouns or unsafe links',()=>{
  const us=inspect('USA')
  assert.deepEqual(us.stories.map(x=>x.title),['US rates','U.S. economy'])
  assert.deepEqual(us.local.map(x=>x.id),['XNYS','XNAS'])
  assert.deepEqual(us.markers.map(x=>x.id),['fed'])
})
test('Missing country data stays empty. Nearby exchanges are separated by great-circle distance',()=>{
  const empty=inspect('Ingen lokal dækning',{status:null,world:null,lon:12.5683,lat:55.6761})
  assert.deepEqual([empty.markers,empty.local,empty.measures,empty.stories],[[],[],[],[]])
  assert.equal(empty.nearest.id,'XCSE')
  assert.equal(empty.nearest.km,0)
  assert.equal(inspect('Danmark').nearest,null)
})
test('Future-dated points and stale feeds do not become validated anomalies',()=>{
  const stale={...series(13),status:'stale'}
  const future=series(27)
  future.points.push([now+1000,7])
  const data=inspect('Danmark',{status:{now,feeds:[future,stale]}})
  assert.equal(data.measures.length,1)
  assert.equal(data.measures[0].quality.state,'Forældet')
  assert.equal(data.measures[0].score,undefined)
})
test('All mapped venues have a country and can be found from local names',()=>{
  const covered=['Danmark','Sverige','Finland','Norge','Storbritannien','Tyskland','Frankrig','Schweiz','USA','Canada','Mexico','Brasilien','Sydafrika','Saudi-Arabien','De Forenede Arabiske Emirater','Indien','Singapore','Kina','Hongkong','Japan','Sydkorea','Australien','New Zealand']
  const result=covered.flatMap(country=>inspect(country).local.map(v=>v.id))
  assert.deepEqual(result.sort(),exchanges.map(v=>v.id).sort())
})

test('country scope keeps local forecasts, price areas, registered subsets and returns distinct',()=>{
 const dk=inspect('Danmark',{status:{now,feeds:[23,70,84,85,88,27,55,60].map(id=>series(id))}})
 const scope=id=>dk.measures.find(m=>m.f.id===id).scope
 assert.match(scope(84),/København.*prognose.*ikke observeret/)
 assert.match(scope(85),/reanalyse.*ikke direkte stationsmåling/)
 assert.match(scope(88),/24-timers prognose.*ikke observeret/)
 assert.match(scope(23),/Vestdanmark.*leveringspris, DKK/)
 assert.match(scope(70),/samme prisområde i EUR; ikke en ekstra geografisk måling/)
 assert.match(scope(55),/ikke alle virksomheder/)
 assert.match(scope(60),/referenceudtræk/)
 assert.equal(scope(27),'Valutakurs · DKK pr. USD')
 assert.match(inspect('USA',{status:{now,feeds:[series(64)]}}).measures[0].scope,/månedsafkast/)
 assert.match(inspect('Nederlandene',{status:{now,feeds:[series(86)]}}).measures[0].scope,/satellitscener.*ikke nationalt vejr/)
})
