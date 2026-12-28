import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeDetail,identifyPreset,presets,fields,encodeDetail,decodeDetail,resolveDetail,thinPoints,centreScale,gridLines} from '../globe-detail-model.mjs'
test('Every preset has a canonical, reversible, shareable setting',()=>{
 for(const [name,value] of Object.entries(presets)){
   assert.equal(identifyPreset(value),name)
   assert.deepEqual(decodeDetail(encodeDetail(value)),value)
 }
 assert.equal(decodeDetail('000000x'),null)
 assert.equal(decodeDetail('11111111'),null)
 assert.equal(decodeDetail(null),null)
 assert.deepEqual(normalizeDetail({labels:'bad',imagery:'off',secret:'should not persist'}),{...presets.auto,imagery:'off'})
 assert.equal(Object.keys(normalizeDetail()).length,fields.length)
 assert.equal(identifyPreset({...presets.clean,grid:'high'}),'custom')
})
test('Zoom, viewport and user settings adjust density independently',()=>{
 const low=resolveDetail(presets.auto,{width:380,height:300,zoom:1})
 const high=resolveDetail(presets.auto,{width:1000,height:650,zoom:9})
 assert.ok(low.cap<high.cap)
 assert.ok(low.maxPoints<high.maxPoints)
 assert.ok(low.pointGap>high.pointGap)
 const hidden=resolveDetail({...presets.research,labels:'off',points:'off',routes:'off'},{zoom:9})
 assert.equal(hidden.cap,0)
 assert.equal(hidden.maxPoints,0)
 assert.equal(hidden.routes,0)
 assert.equal(hidden.settings.grid,'high')
 assert.equal(resolveDetail(presets.research,{moving:true}).motion,false)
 assert.equal(resolveDetail({...presets.auto,routes:'high'}).routes,1)
 assert.equal(resolveDetail({...presets.auto,atmosphere:'off'}).atmosphere,0)
})
test('Decluttering is deterministic, bounded, and preserves selection even when hidden',()=>{
 const data=Array.from({length:500},(_,id)=>({id,x:id%40*8,y:Math.floor(id/40)*8}))
 const important=x=>x.id===499
 const density=resolveDetail({...presets.auto,points:'low'},{width:380,height:280})
 const a=thinPoints(data,density,important)
 assert.deepEqual(a,thinPoints(data,density,important))
 assert.ok(a.length<=density.maxPoints)
 assert.ok(a.some(p=>p.id===499))
 assert.deepEqual(thinPoints(data,{maxPoints:0,pointGap:Infinity},important),[data[499]])
 assert.equal(data.length,500)
})
test('Scale bar is finite, physically meaningful at globe centre, and responds to zoom',()=>{
 for(const radius of [10,100,1000,10000]){
   const s=centreScale(radius,110)
   assert.ok(s.km>0&&s.px>0&&s.px<=110+1e-10)
   assert.ok(Math.abs(radius*Math.sin(s.km/6371.0088)-s.px)<1e-10)
 }
 assert.ok(centreScale(100,110).km>centreScale(1000,110).km)
 assert.equal(centreScale(0),null)
 assert.equal(centreScale(NaN),null)
})

test('Graticule levels change geographic density, not only opacity',()=>{
 const levels=[30,10,5].map(gridLines);assert.ok(levels[0].coordinates.length<levels[1].coordinates.length);assert.ok(levels[1].coordinates.length<levels[2].coordinates.length);assert.deepEqual(gridLines(0).coordinates,[])
})
