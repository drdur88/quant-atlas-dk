import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simplifyTopology} from '../globe-render-geometry.mjs'
import {feature,mesh} from '../globe-geo.mjs'
const decode=arc=>{let x=0,y=0;return arc.map(([dx,dy])=>[x+=dx,y+=dy])}
test('preview simplifies only the arcs and preserves topology endpoints, closed arcs, coordinates and source',()=>{
 const raw=JSON.parse(readFileSync(new URL('../world-50m.json',import.meta.url)))
 const before=JSON.stringify(raw),simplified=simplifyTopology(raw)
 assert.equal(JSON.stringify(raw),before)
 assert.equal(simplified.objects,raw.objects)
 assert.equal(simplified.transform,raw.transform)
 assert.equal(simplified.arcs.length,raw.arcs.length)
 let original=0,reduced=0
 for(let i=0;i<raw.arcs.length;i++){
   const a=decode(raw.arcs[i]),b=decode(simplified.arcs[i]);original+=a.length;reduced+=b.length
   assert.deepEqual(b[0],a[0]);assert.deepEqual(b.at(-1),a.at(-1))
   if(a.length>=4&&a[0].join()===a.at(-1).join())assert.ok(b.length>=4)
   const keys=new Set(a.map(p=>p.join()));assert.ok(b.every(p=>keys.has(p.join())))
 }
 assert.ok(reduced<original/2,`${reduced}/${original}`)
 assert.ok(feature(simplified,simplified.objects.land).geometry||feature(simplified,simplified.objects.land).features)
 assert.equal(mesh(simplified,simplified.objects.countries,(a,b)=>a!==b).type,'MultiLineString')
 console.log('Geometry: '+original+' -> '+reduced+' vertices')
})

test('settled geometry cache keeps exact view and object identities, bypasses movement and falls back without Path2D',async()=>{
 const {projectedPathCache}=await import('../globe-render-geometry.mjs')
 class FixturePath{}
 let calls=0
 const cache=projectedPathCache((item,out)=>{calls++;out.item=item},FixturePath)
 const land={},borders={},view=[100,90,82,12.5,55.6]
 assert.equal(cache(land,view,true),null)
 const first=cache(land,view),second=cache(borders,view)
 assert.equal(cache(land,[...view]),first)
 assert.equal(cache(borders,view),second)
 assert.equal(calls,2)
 assert.equal(cache(land,[...view.slice(0,3),12.500001,55.6],true),null)
 const p=cache(land,[...view.slice(0,3),12.500001,55.6])
 assert.notEqual(p,first)
 assert.equal(calls,3)
 assert.notEqual(cache(land,view),first)
 assert.equal(calls,4)
 assert.equal(projectedPathCache(()=>{throw Error('must not build')},null)(land,view),null)
})
