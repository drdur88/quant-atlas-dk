import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeDetail,identifyPreset,presets,fields,encodeDetail,decodeDetail,resolveDetail,thinPoints,centreScale,gridLines,masterLevels,masterSettings,identifyMasterLevel,markerVisibility} from '../globe-detail-model.mjs'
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

test('Master detail stops are explicit, complete and reversible without affecting zoom',()=>{
 assert.equal(masterLevels.length,4)
 for(let i=0;i<masterLevels.length;i++){
   const settings=masterSettings(i)
   assert.equal(identifyMasterLevel(settings),i)
   assert.equal(Object.keys(settings).length,fields.length)
   assert.deepEqual(decodeDetail(encodeDetail(settings)),settings)
   const far=resolveDetail(settings,{zoom:1,width:800,height:450})
   const near=resolveDetail(settings,{zoom:12,width:800,height:450})
   assert.equal(far.pointLevel,near.pointLevel)
   assert.equal(far.labelLevel,near.labelLevel)
 }
 assert.equal(identifyMasterLevel(presets.auto),null)
 assert.equal(identifyMasterLevel({...presets.clean,points:'high'}),null)
 for(const x of [undefined,null,'2',-1,4,1.5,NaN])assert.equal(masterSettings(x),null)
 const copy=masterSettings(0)
 copy.points='high'
 assert.equal(masterSettings(0).points,'low')
})
test('Marker status distinguishes an empty projected viewport from a display filter',()=>{
 assert.deepEqual(markerVisibility(0,0),{shown:0,total:0,hidden:0,status:'empty'})
 assert.deepEqual(markerVisibility(0,25),{shown:0,total:25,hidden:25,status:'hidden'})
 assert.deepEqual(markerVisibility(12,25),{shown:12,total:25,hidden:13,status:'hidden'})
 assert.deepEqual(markerVisibility(25,25),{shown:25,total:25,hidden:0,status:'all'})
 for(const bad of [[6,5],[-1,5],[1,-1],[undefined,5],[Infinity,0],[1.5,2],['0',0]])assert.equal(markerVisibility(...bad),null)
})
test('Cluster labels count only neighbours of visible markers and preserve source objects',()=>{
 const dots=Object.freeze([0,2,4,50,100].map(x=>Object.freeze({x,y:1})))
 const counts=new Map()
 const shown=thinPoints(dots,{maxPoints:2,pointGap:10},p=>p.x===4,counts)
 assert.deepEqual(shown,[dots[2],dots[3]])
 assert.deepEqual([...counts],[[dots[2],2]])
 assert.equal(dots.length,5)
 const hidden=new Map()
 assert.deepEqual(thinPoints(dots,{maxPoints:0,pointGap:Infinity},p=>p.x===4,hidden),[dots[2]])
 assert.equal(hidden.size,0)
})
