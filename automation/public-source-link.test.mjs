import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {publicSourceURL,layerSourceURL,energySourceURL} from '../public-source-link.mjs'
import {buildModel} from '../energy-model.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)))
test('Link validation accepts canonical public HTTPS and rejects unrelated domains, credentials, nonweb schemes or nondefault port',()=>{
 const good='https://portwatch.imf.org/data?id=12'
 assert.equal(publicSourceURL(good,['portwatch.imf.org']),good)
 for(const value of ['https://unrelated.example.test/','http://portwatch.imf.org/','https://portwatch.imf.org.example.test/','https://public:fixture@portwatch.imf.org/','https://portwatch.imf.org:8443/','https://portwatch.imf.org/?token=fixture','https://portwatch.imf.org/#session=fixture','https://portwatch.imf.org/?To%4ben=fixture','https://portwatch.imf.org/?%2574oken=fixture','https://portwatch.imf.org/#%74oken%3Dfixture','https://portwatch.imf.org/?API%2dKEY=fixture','file:///example','https://portwatch.imf.org/\n'])assert.equal(publicSourceURL(value,['portwatch.imf.org']),'',value)
 assert.equal(layerSourceURL('banks','fed','https://www.bankofcanada.ca/'),'')
 assert.equal(layerSourceURL('banks','fed','https://www.federalreserve.gov/'),'https://www.federalreserve.gov/')
 assert.equal(layerSourceURL('ports','port1',good),good)
})
test('Every existing published globe layer and energy origin in the base snapshot has an accepted provider mapping',()=>{
 const world=read('world.json');let layers=0
 for(const group of ['passages','ports','banks','gas','oil','euGas'])for(const item of world[group].items){assert.ok(layerSourceURL(group,item.id,item.url),group+' '+item.id);layers++}
 assert.ok(layers>10)
 const model=buildModel(read('energy.json'))
 for(const series of Object.values(model).filter(x=>x&&!x.parts))assert.ok(energySourceURL(series),series.id)
})
test('Known energy provider is verified per group, including source fallback IDs',()=>{
 assert.equal(energySourceURL({group:'energyPower',id:'DK1',url:'https://www.eia.gov/'}),'')
 assert.equal(energySourceURL({group:'supply',id:'SA',url:'https://www.jodidata.org/'}),'https://www.jodidata.org/')
 assert.equal(energySourceURL({group:'supply',id:'RIG',url:'https://rigcount.bakerhughes.com/'}),'https://rigcount.bakerhughes.com/')
 assert.equal(energySourceURL({group:'unknown',id:'SA',url:'https://www.jodidata.org/'}),'')
})
test('EIA via FRED spot prices accept only the exact public series page for each market',()=>{
 const pages={WTI:'DCOILWTICO',Brent:'DCOILBRENTEU',HH:'DHHNGSP'}
 for(const [id,key] of Object.entries(pages)){
  const url='https://fred.stlouisfed.org/series/'+key
  const item={group:'energySpot',source:'EIA via FRED',id,url}
  assert.equal(energySourceURL(item),url)
  for(const other of [...Object.keys(pages),'unknown',id.toLowerCase()]){
   if(other!==id)assert.equal(energySourceURL({...item,id:other}),'')
  }
  for(const invalid of [
   {source:'EIA'},{source:'EIA via Fred'},{group:'energyFutures'},
   {url:'https://www.eia.gov/series/'+key},{url:url.replace('fred.','fred.example.')},
   {url:url.replace('fred.','FRED.')},{url:url.toLowerCase()},{url:url+'?extra=1'},{url:url+'#details'}
  ])assert.equal(energySourceURL({...item,...invalid}),'',JSON.stringify(invalid))
 }
})
