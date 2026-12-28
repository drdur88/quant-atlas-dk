import test from 'node:test'
import assert from 'node:assert/strict'
import {vesselQuery,readOpenWaters,actualTrail,perimeter} from '../geo-traffic.mjs'

const now=Date.UTC(2026,11,28,21,30)
const centre={lat:55.85,lon:12.75}
const feature=(params={},coords=[12.72,55.8])=>({
  type:'Feature',geometry:{type:'Point',coordinates:coords},properties:{
    mmsi:123456789,kind:'vessel',name:'TEST SHIP',source:'station:demo',type:71,
    sog:26,cog:125,destination:'GOTHENBURG',position_at:new Date(now-30000).toISOString(),
    seen:new Date(now).toISOString(),...params
  }
})
const feed=features=>({type:'FeatureCollection',features})

test('Open Waters bounds are latitude-first, use a short position window and split at the antimeridian',()=>{
  const url=new URL(vesselQuery(centre))
  assert.equal(url.host,'ais.openwaters.io')
  assert.equal(url.searchParams.get('max_age'),'5m')
  const [s,w,n,e]=url.searchParams.get('bbox').split(',').map(Number)
  for(const [lon,lat] of perimeter(centre))assert.ok(lon>=w&&lon<=e&&lat<=n&&lat>=s)
  for(const lon of [-179.9,179.9]){
    const boxes=new URL(vesselQuery({lat:30,lon})).searchParams.getAll('bbox')
    assert.equal(boxes.length,2)
    for(const box of boxes){
      const [s,w,n,e]=box.split(',').map(Number)
      assert.ok(s<n&&w<e&&w>=-180&&e<=180)
    }
  }
  assert.throws(()=>vesselQuery({lat:90,lon:10}),/areal/)
  assert.throws(()=>vesselQuery({lat:0,lon:181}),/midtpunkt/)
})
test('Worldwide AIS uses observation time, credit source and cargo category, purging older duplicates',()=>{
  const rows=[feature({name:'OLD',position_at:new Date(now-100000).toISOString()}),feature()]
  const {points}=readOpenWaters(feed(rows),centre,now)
  assert.equal(points.length,1)
  const p=points[0]
  assert.equal(p.at,now-30000)
  assert.equal(p.source,'station:demo')
  assert.equal(p.category,'Fragtskib')
  assert.equal(p.destination,'GOTHENBURG')
  assert.equal(p.label,'TEST SHIP')
  assert.equal(p.heading,125)
  assert.equal(p.speed,26)
  assert.equal(p.id,'s123456789')
})
test('AIS rejects unsupported sources, stale positions and corners outside the 100 km disc',()=>{
  const rows=[feature({source:'aisstream'}),feature({source:'unknown'}),feature({kind:'aton'}),
    feature({position_at:new Date(now-300001).toISOString()}),feature({position_at:null}),
    feature({position_at:new Date(now+8000).toISOString()}),feature({mmsi:'bad'}),
    feature({},[13.95,56.6]),feature({},[12.6,null])]
  for(const row of rows)assert.equal(readOpenWaters(feed([row]),centre,now).points.length,0)
  assert.throws(()=>readOpenWaters({},centre,now),/AIS/)
  const edge=readOpenWaters(feed([feature({source:'aishub',type:80,sog:102.3,cog:360},[-179.8,0])]),{lat:0,lon:179.8},now)
  assert.equal(edge.points[0].category,'Tankskib')
  assert.equal(edge.points[0].speed,null)
  assert.equal(edge.points[0].heading,null)
})
test('Observed aircraft trails skip repeated and out-of-order observations and never mix identifiers',()=>{
  const frames=[10,20,20,18,30].map(at=>({points:[{id:'p1',at,altitude:at*100},{id:'p2',at,altitude:0}]}))
  frames.splice(2,0,{points:[]})
  const trail=actualTrail(frames,'p1')
  assert.deepEqual(trail.map(p=>p.altitude),[1000,2000,3000])
  assert.deepEqual(actualTrail(frames.slice(0,2),'p1').map(p=>p.at),[10,20])
  assert.deepEqual(actualTrail(frames,'missing'),[])
})
