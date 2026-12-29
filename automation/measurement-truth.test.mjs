import test from 'node:test'
import assert from 'node:assert/strict'
import {distance,pairView} from '../globe-tools.mjs'
import {summarize} from './coverage4.mjs'
import {sites} from '../coverage-model.mjs'
import {seriesBounds} from '../geo-lens.mjs'
const r=6371.0088,now=Date.UTC(2026,0,1)
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`)
test('Great-circle distance agrees with analytic sphere cases including poles and date line',()=>{
 const o={lon:0,lat:0}
 near(distance(o,o),0)
 near(distance(o,{lon:90,lat:0}),Math.PI*r/2)
 near(distance(o,{lon:180,lat:0}),Math.PI*r)
 near(distance({lon:179,lat:0},{lon:-179,lat:0}),2*Math.PI*r/180)
 near(distance({lon:90,lat:90},{lon:-90,lat:90}),0)
 const centre=pairView({lon:179,lat:0},{lon:-179,lat:0})
 near(Math.abs(centre.lon),180)
})
test('Coverage radius rejects positions just outside 100 km even at 55 degrees latitude',()=>{
 const site=sites[0]
 const ac=[99.9,100.1].map((km,i)=>({hex:'12345'+i,lon:site.lon,lat:site.lat+km/r*180/Math.PI,seen_pos:20,alt_baro:2000}))
 assert.deepEqual(summarize(site,'plane',{now,ac},now),[1,20,now])
})
test('Historical bounds report only actual observations, with no synthetic zero',()=>{
 assert.deepEqual(seriesBounds([-7,-5,-12]),{min:-12,max:-5})
 assert.deepEqual(seriesBounds([2,4,3]),{min:2,max:4})
 assert.deepEqual(seriesBounds([-3,0]),{min:-3,max:0})
})
