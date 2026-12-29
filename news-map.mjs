// Only reviewed PUBLISHER locations. These dots are not event coordinates.
import {countries,cities} from './globe-gazetteer.mjs'
import {newsSnapshot} from './global-news-ui.mjs?v=7'
// Official municipal plan, p. 8, 48°46'19 N 5°09'37 E (rounded for display).
// https://www.barleduc.fr/fileadmin/user_upload/telechargement/PCS_Version_simplifiee.pdf#page=8
export const extraNewsCities=Object.freeze([['Bar-le-Duc','FR',48.77,5.16,'Bar-le-Duc']])
const places=[...cities,...extraNewsCities]
const names=new Intl.DisplayNames('da',{type:'region',style:'short',fallback:'none'})
const normalized=s=>String(s??'').normalize('NFKC').toLowerCase().trim()
export const sourceLocality=s=>[s.publisherLocality,s.locality].find(s=>typeof s==='string'&&s.trim())?.trim()||null
export function newsMapPoints(world,now=Date.now()){
 const groups=new Map()
 for(const {s,items} of newsSnapshot(world,now)){
  const code=s.publisherCountry
  if(!code)continue
  const locality=sourceLocality(s),country=countries.find(c=>c[0]===code)
  if(!country)continue
  const city=locality&&places.find(p=>p[1]===code&&[p[0],p[4]].some(n=>normalized(n)===normalized(locality)))
  if(locality&&!city)continue // no guessing coordinates for new local sources
  const name=city?city[0]:names.of(code)||country[3],id=city?'news-city-'+code+'-'+city[0]:'news-country-'+code
  let row=groups.get(id)
  if(!row){row={id,name,city:name,code,lat:city?city[2]:country[1],lon:city?city[3]:country[2],
    kind:city?'By · '+(names.of(code)||country[3]):'Land eller område',newsPlace:city?'city':'country',color:city?'#84f1d0':'#8fc9ff',publishers:new Set(),editions:0,urls:new Set()};groups.set(id,row)}
  row.publishers.add(s.publisher);row.editions++;for(const a of items)row.urls.add(a.url)
 }
 return [...groups.values()].map(({publishers,urls,...row})=>({...row,publisherCount:publishers.size,value:urls.size,detail:'Udgiversted · '+urls.size+' aktuelle overskrifter'})).sort((a,b)=>a.newsPlace.localeCompare(b.newsPlace)||a.name.localeCompare(b.name,'da'))
}
