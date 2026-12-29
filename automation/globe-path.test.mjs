import {test} from 'node:test'
import assert from 'node:assert/strict'
import {measurePath,pathLines,MAX_PATH_POINTS,distance} from '../globe-tools.mjs'
const r=6371.0088,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)
const p=(lon,lat)=>({lon,lat})
test('Multi-segment length sums analytic great-circle arcs in km without intermediate rounding',()=>{
 const points=[p(0,0),p(90,0),p(90,90)],before=JSON.stringify(points),result=measurePath(points)
 assert.equal(result.segments.length,2)
 near(result.segments[0].km,Math.PI*r/2);near(result.segments[1].km,Math.PI*r/2);near(result.total,Math.PI*r)
 assert.deepEqual(result.segments.map(s=>[s.from,s.to]),[[1,2],[2,3]])
 assert.equal(JSON.stringify(points),before)
 assert.deepEqual(pathLines(points),[[[0,0],[90,0]],[[90,0],[90,90]]])
})
test('Path segments cross the date line by the short arc and preserve coincident points',()=>{
 const points=[p(179,0),p(-179,0),p(-178,0),p(-178,0)],result=measurePath(points)
 near(result.total,Math.PI*r*3/180)
 near(result.segments[0].km,Math.PI*r*2/180);near(result.segments[1].km,Math.PI*r/180);near(result.segments[2].km,0)
 assert.deepEqual(pathLines(points)[0],[[179,0],[-179,0]])
})
test('Antipodal segments retain their length but do not draw an ambiguous great-circle direction',()=>{
 const points=[p(0,0),p(180,0),p(179,0)],result=measurePath(points)
 near(result.segments[0].km,Math.PI*r);assert.equal(result.segments[0].ambiguous,true)
 assert.equal(result.segments[1].ambiguous,false)
 near(result.total,distance(points[0],points[1])+distance(points[1],points[2]))
 assert.deepEqual(pathLines(points),[[[180,0],[179,0]]])
})
test('Path accepts at most twelve finite geographic points, including empty and one-point states',()=>{
 assert.deepEqual(measurePath([]),{segments:[],total:0});assert.deepEqual(measurePath([p(0,0)]),{segments:[],total:0})
 const full=Array.from({length:MAX_PATH_POINTS},(_,i)=>p(i,0));assert.equal(measurePath(full).segments.length,11)
 for(const invalid of [null,[null],[p(181,0)],[p(0,91)],[p(NaN,0)],[...full,p(0,0)]]){assert.equal(measurePath(invalid),null);assert.deepEqual(pathLines(invalid),[])}
})
