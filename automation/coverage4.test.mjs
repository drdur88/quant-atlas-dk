import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {summarize,collect} from './coverage4.mjs'
import {sites,archive} from '../coverage-model.mjs'
import {analysisLink,sharedAnalysis,publicParams} from '../geo-share.mjs'
import {decodeVessels} from '../globe-vessels.mjs'
const now=Date.UTC(2026,11,28,21),site=sites[0]
const vessel=(mmsi,age,source='station:t')=>({properties:{mmsi,kind:'vessel',position_at:new Date(now-age*1000).toISOString(),source},
  geometry:{type:'Point',coordinates:[site.lon,site.lat]}})
test('Coverage sample removes stale, duplicate, non-licensed and out-of-area observations',()=>{
  const features=[vessel(230000001,199),vessel(230000001,16),vessel(230000002,28),vessel(230000003,301),
    vessel(230000004,1,'aisstream'),{...vessel(230000005,1),geometry:{coordinates:[0,0]}}]
  assert.deepEqual(summarize(site,'ship',{features},now),[2,22,now])
  const p={hex:'111111',lat:site.lat,lon:site.lon,seen_pos:4,alt_baro:6000}
  const ac=[p,{...p,hex:'222222',alt_baro:'ground'},{...p,hex:'333333',seen_pos:61}]
  assert.deepEqual(summarize(site,'plane',{now,ac},now),[1,4,now])
  assert.throws(()=>summarize(site,'plane',{now:now-120000,ac},now))
})
test('Coverage distinguishes missing API and no signals, storing no raw tracks',async()=>{
  const frame=await collect(()=>now,async url=>url.includes('adsb.lol')?{ok:false,status:429}:
    {ok:true,json:async()=>({features:[]})},0)
  assert.deepEqual(frame.rows.sound,[[0,null,now],null])
  assert.ok(archive({version:1,frames:[frame]}))
  assert.throws(()=>archive({version:1,frames:[frame,frame]}))
  const stored=archive(JSON.parse(readFileSync('history/coverage.json')))
  assert.ok(stored.frames.length>0&&stored.frames.length<=240)
  assert.doesNotMatch(JSON.stringify(stored),/mmsi|callsign|hex|position_at/i)
})
test('Sharing keeps only selected public fields, validates location and ignores malformed data',()=>{
  const view={layer:'#marked',lat:55.87,lon:12.75,zoom:1.75,mode:'earth'}
  const link=analysisLink('https://example.org/qa/?token=test#foo',view,'impact',{id:'chokepoint10',market:11,date:'2026-12-15',secret:'mine'})
  const result=sharedAnalysis(link)
  assert.deepEqual(result.params,{id:'chokepoint10',market:11,date:'2026-12-15'})
  assert.equal(result.view.lon,12.75)
  assert.doesNotMatch(link,/test|mine/)
  assert.equal(sharedAnalysis(link.replace('55.87','93.1')),null)
  assert.equal(sharedAnalysis('https://example.org?qa=%7B'),null)
  assert.deepEqual(publicParams('impact',{id:'<img>',market:[],date:Infinity}),{})
  assert.deepEqual(publicParams('constructor',{at:12}),{})
})
test('MVT reader projects a point and ignores unlicensed sources',()=>{
  const str=s=>Array.from(new TextEncoder().encode(s))
  const field=(k,a)=>[k*8+2,a.length,...a]
  function tile(source){
    const feature=[...field(2,[0,0,1,1,2,2]),24,1,...field(4,[9,32,32])]
    const layer=[...field(1,str('vessels')),...field(2,feature),
      ...['kind','source','position_age_s'].flatMap(s=>field(3,str(s))),
      ...['vessel',source].flatMap(s=>field(4,field(1,str(s)))),...field(4,[40,55]),40,32,120,2]
    return new Uint8Array(field(3,layer))
  }
  assert.deepEqual(decodeVessels(tile('udp'),0,0,0),[{lat:0,lon:0,age:55}])
  assert.deepEqual(decodeVessels(tile('aisstream'),0,0,0),[])
  assert.throws(()=>decodeVessels(new Uint8Array([26,127]),0,0,0))
})
test('A 429 stops further sampling of that provider during the cooldown',async()=>{
  let throttled=0
  const frame=await collect(()=>now,async url=>{
    if(url.includes('adsb.lol')){
      throttled++
      return {ok:false,status:429,headers:{get:()=> '120'}}
    }
    return {ok:true,json:async()=>({features:[]})}
  },0)
  assert.ok(throttled>=1&&throttled<=3)
  assert.equal(Object.keys(frame.rows).length,sites.length)
  assert.ok(Object.values(frame.rows).every(([ship,air])=>ship[0]===0&&air===null))
})

test('Shared analysis preserves independently chosen globe presentation without unrelated query data',()=>{
 const view={layer:'#marked',lat:55.87,lon:12.75,zoom:1.75,mode:'earth'}
 const href=analysisLink('https://example.org/qa/?token=test#foo',view,'impact',{id:'chokepoint10',market:11,date:'2026-12-15',secret:'mine'},{labels:'off',points:'high',unknown:'secret'})
 const url=new URL(href)
 assert.match(url.searchParams.get('detail'),/^[0-4]{7}$/)
 assert.deepEqual(sharedAnalysis(href).params,{id:'chokepoint10',market:11,date:'2026-12-15'})
 assert.doesNotMatch(href,/token|mine|unknown|secret/)
})
