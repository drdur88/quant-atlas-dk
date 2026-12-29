import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sphericalArea,MEAN_RADIUS_KM as R} from '../globe-area.mjs'
const p=(lon,lat)=>({lon,lat}),near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`)
test('An octant of the mean sphere has analytic area πR²/2 and perimeter 3πR/2',()=>{
 const points=[p(0,0),p(90,0),p(0,90)],copy=JSON.stringify(points),r=sphericalArea(points)
 assert.equal(r.valid,true);near(r.km2,Math.PI*R**2/2);near(r.perimeter,3*Math.PI*R/2)
 near(sphericalArea(points.toReversed()).km2,r.km2);near(sphericalArea([points[1],points[2],points[0]]).km2,r.km2)
 assert.equal(JSON.stringify(points),copy)
})
test('Dateline-crossing simple rectangle equals a rotated rectangle on the sphere',()=>{
 const a=[p(179,-1),p(-179,-1),p(-179,1),p(179,1)],b=[p(-1,-1),p(1,-1),p(1,1),p(-1,1)]
 const ra=sphericalArea(a),rb=sphericalArea(b)
 assert.ok(ra.valid&&rb.valid);near(ra.km2,rb.km2);near(ra.perimeter,rb.perimeter)
 near(sphericalArea(a.toReversed()).km2,ra.km2)
})
test('Concave simple polygon equals sum of its non-overlapping spherical triangles',()=>{
 const a=p(0,0),b=p(4,0),c=p(4,4),d=p(2,1.5),e=p(0,4)
 const r=sphericalArea([a,b,c,d,e])
 assert.ok(r.valid)
 const parts=[[a,b,d],[b,c,d],[d,e,a]].map(t=>sphericalArea(t))
 assert.ok(parts.every(t=>t.valid));near(r.km2,parts.reduce((s,t)=>s+t.km2,0));near(sphericalArea([e,d,c,b,a]).km2,r.km2)
})
test('Reject repeat, near-coincident, malformed, gigantic, antipodal, flat and self-crossing boundaries',()=>{
 const cases=[
  [[p(0,0),p(1,0),p(0,0)],'duplicate'],
  [[p(0,0),p(.000001,0),p(1,1)],'duplicate'],
  [[p(179,0),p(-181,0),p(0,0)],'points'],
  [[p(0,0),p(180,0),p(0,20)],'extent'],
  [[p(0,0),p(120,1),p(-120,0)],'extent'],
  [[p(0,0),p(1,0),p(2,0)],'flat'],
  [[p(0,0),p(3,3),p(0,3),p(3,0)],'intersection'],
  [[p(0,0),p(3,0),p(1,0),p(1,2)],'intersection'],
  [[p(0,0),p(2,0),p(2,2),p(1,0),p(0,2)],'intersection'],
  [[p(0,0),p(0,1e-5),p(1e-5,0)],'flat'],
  [[p(0,0),p(1,1)],'points'],
  [[p(0,0),p(Infinity,1),p(1,0)],'points'],
  [Array.from({length:13},(_,i)=>p(i,0)),'points']
 ]
 for(const [points,reason] of cases)assert.deepEqual(sphericalArea(points),{valid:false,reason},JSON.stringify(points))
})
