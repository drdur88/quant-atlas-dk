import test from 'node:test'
import assert from 'node:assert/strict'
import {placeLink,sharedPlace} from '../globe-places.mjs'
import {analysisLink,sharedAnalysis,publicParams} from '../geo-share.mjs'
import {translateHeadline} from '../global-news-ui.mjs'
const base='https://example.test/atlas/?session=private#radar',view={lat:55.68,lon:12.57,zoom:1,mode:'earth',layer:'#marked',detail:'4424444'}

test('Selected vessel IDs and local trails do not travel in newly generated or legacy traffic links',()=>{
 const raw={kind:'ship',hub:'centre',lat:55.68,lon:12.57,moving:'1',estimate:'0',track:'s230000101',trail:[1,2],note:'private'}
 const expected={kind:'ship',hub:'centre',lat:55.68,lon:12.57,moving:'1',estimate:'0'}
 assert.deepEqual(publicParams('traffic',raw),expected)
 const link=analysisLink(base,{...view,name:'private'},'traffic',raw)
 assert.doesNotMatch(link,/230000101|private|trail|track|session/)
 assert.deepEqual(sharedAnalysis(link).params,expected)
 const old=new URL(link);old.searchParams.set('qa',JSON.stringify(raw))
 assert.deepEqual(sharedAnalysis(old.href).params,expected)
})
test('Malformed or nonobject imported analysis settings are invalid instead of a default live query',()=>{
 const link=analysisLink(base,view,'weather',{layer:'wind',lat:0,lon:0})
 assert.equal(sharedAnalysis(link).params.lat,0)
 for(const value of ['null','[]','"wind"','42','{bad','{}','{"layer":"wind","lat":91,"lon":0}','{"layer":"bogus","lat":0,"lon":0}']){
  const u=new URL(link);u.searchParams.set('qa',value);assert.equal(sharedAnalysis(u.href),null)
 }
 assert.equal(sharedAnalysis(link.replace('55.68','91.0')),null)
 const inherited=Object.create({track:'s230000101',kind:'ship'});assert.deepEqual(publicParams('traffic',inherited),{})
 assert.deepEqual(sharedPlace(placeLink('file:///private/home/path/index.html',view)),{...view,satellite:''})
})
test('Translator receives only the explicitly selected public headline and requested language pair, and is destroyed on errors',async()=>{
 const calls=[];let destroyed=0
 const api={create:async opts=>{calls.push([opts.sourceLanguage,opts.targetLanguage]);return {translate:async text=>{calls.push(text);throw Error('fixture failure')},destroy(){destroyed++}}}}
 assert.equal(await translateHeadline('Synthetic headline','en','da',api),null)
 assert.deepEqual(calls,[['en','da'],'Synthetic headline']);assert.equal(destroyed,1)
 assert.equal(await translateHeadline('Synthetic headline','en','en',api),null);assert.equal(calls.length,2)
})
