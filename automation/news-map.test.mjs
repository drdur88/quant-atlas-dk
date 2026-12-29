import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newsMapPoints} from '../news-map.mjs'
import {cityNewsFromCountry,countryNews,countryNewsGroups} from '../country-news.mjs'
import {findPlaces,placeLink,sharedPlace} from '../globe-places.mjs'
const world=JSON.parse(readFileSync('world.json','utf8')), now=Date.now()
test('News markers represent reviewed publisher places, not article occurrences',()=>{
 const points=newsMapPoints(world,now),fi=points.find(p=>p.id==='news-city-FI-Helsinki'),fr=points.find(p=>p.id==='news-city-FR-Bar-le-Duc')
 assert.ok(fi&&fr);assert.equal(fi.editions,3);assert.equal(fi.publisherCount,1)
 assert.equal(fr.editions,1);assert.equal(fi.newsPlace,'city');assert.equal(fr.newsPlace,'city')
 assert.ok(points.every(p=>p.id.startsWith('news-')&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)))
 assert.ok(!points.some(p=>p.id==='news-country-FI'||p.id==='news-country-FR'))
 assert.deepEqual(points.map(p=>[p.id,p.lat,p.lon]),newsMapPoints({},now).map(p=>[p.id,p.lat,p.lon]))
 assert.ok(newsMapPoints({},now).every(p=>p.value===0))
})
test('City scope isolates municipal sources and labels title matches, country fallback stays distinct',()=>{
 for(const [code,city,editions] of [['FI','Helsinki',3],['FR','Bar-le-Duc',1]]){
  const c=countryNews(world,code,now),p=cityNewsFromCountry(c,code,city)
  assert.equal(p.sources.length,editions);assert.ok(p.sources.every(s=>s.locality===city&&s.publisherCountry===code))
  assert.ok(p.stories.every(s=>s.cityLocal||s.cityMatch));assert.ok(countryNewsGroups(p.stories).filter(g=>g.total).every(g=>g.kind.startsWith('city-')))
 }
 const profile={stories:[{title:'Helsinki news',publisherCountry:'FI',locality:'Turku'},{title:'General national rates',publisherCountry:'FI',locality:null},{title:'Other local news',publisherCountry:'FI',locality:'Helsinki'}],sources:[{publisherCountry:'FI',locality:'Turku'},{publisherCountry:'FI',locality:'Helsinki'}],available:3}
 const city=cityNewsFromCountry(profile,'FI','Helsinki');assert.equal(city.stories.length,2);assert.equal(city.sources.length,1);assert.equal(city.stories[0].cityLocal,false);assert.equal(city.stories[0].cityMatch,'Helsinki');assert.equal(city.stories[1].cityLocal,true)
 const no=cityNewsFromCountry(profile,'FI','Oulu');assert.equal(no.stories.length,0);assert.equal(no.sources.length,0)
})
test('Local city search and shareable news map layer work without external queries',()=>{
 assert.ok(findPlaces('Bar-le-Duc').some(p=>p.code==='FR'&&p.kind.startsWith('By')))
 const view={lat:60.17,lon:24.93,zoom:12,mode:'atlas',layer:'#marked/nyhedskort'},url=placeLink('https://example.test/atlas/',view)
 assert.equal(sharedPlace(url).layer,view.layer)
})
