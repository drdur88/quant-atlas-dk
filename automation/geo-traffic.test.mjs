import test from 'node:test'
import assert from 'node:assert/strict'
import {readVessels,readAircraft,projectTrack} from '../geo-traffic.mjs'

const now=Date.UTC(2026,1,1,12)
const ais=(properties={},coordinates=[24.55,59.9])=>({
  type:'Feature',geometry:{type:'Point',coordinates},
  properties:{mmsi:230000101,sog:14,cog:180,timestampExternal:now-5000,...properties}
})
const water=(features,time=now)=>({dataUpdatedTime:new Date(time).toISOString(),features})
const shipData=[{mmsi:230000101,name:'TEST FERRY',shipType:61}]
const air=(changes={})=>({flight:'SAS123  ',hex:'a1001b',lat:55.6,lon:12.4,track:91,gs:440,alt_baro:30000,seen_pos:1.75,...changes})

test('AIS maps longitude before latitude, uses the observation clock, and falls back without metadata',()=>{
  const {points}=readVessels(water([ais()]),shipData,now)
  assert.equal(points.length,1)
  assert.equal(points[0].lat,59.9)
  assert.equal(points[0].lon,24.55)
  assert.equal(points[0].at,now-5000)
  assert.equal(points[0].label,'TEST FERRY')
  assert.equal(points[0].category,'Passagerskib')
  const fallback=readVessels(water([ais({sog:102.3,cog:360})]),[],now).points[0]
  assert.equal(fallback.speed,null)
  assert.equal(fallback.heading,null)
  assert.equal(fallback.label,'AIS 230000101')
})

test('AIS rejects invalid positions and old data, keeping only the latest report per MMSI',()=>{
  const rows=[ais({sog:24,timestampExternal:now-70000}),ais(),ais({mmsi:230000102},[181,0]),
    ais({mmsi:230000103,timestampExternal:now+20000}),ais({mmsi:230000104,timestampExternal:now-300001}),ais({mmsi:'bad'}),ais({mmsi:273348430},[32.528,57.679])]
  const {points}=readVessels(water(rows),[],now)
  assert.equal(points.length,1)
  assert.equal(points[0].speed,14)
  assert.throws(()=>readVessels(water([],now-301000),[],now),/AIS/)
  assert.throws(()=>readVessels({features:[]},[],now),/AIS/)
})

test('ADS-B uses seen_pos in seconds, drops unreliable records and does not derive positions from time of receipt',()=>{
  const ac=[air(),air({seen_pos:4.5,gs:100}),air({hex:'000001',seen_pos:-1}),
    air({hex:'000002',flight:''}),air({hex:'000003',alt_baro:'ground'}),air({hex:'000004',seen_pos:91}),
    air({hex:'000005',lon:null}),air({hex:'000006',lat:-91}),air({hex:'000007',seen_pos:null})]
  const {points}=readAircraft({now,ac},now+1300)
  assert.equal(points.length,1)
  assert.equal(points[0].at,now-1750)
  assert.equal(points[0].label,'SAS123')
  assert.equal(points[0].speed,440)
  assert.throws(()=>readAircraft({now:now-91000,ac},now),/flyopdatering/)
  assert.throws(()=>readAircraft({now:now+10000,ac},now),/flyopdatering/)
})

test('Projected icons are marked, bounded, and reversible without mutating measurements',()=>{
  const p=Object.freeze({kind:'plane',heading:90,speed:360,lat:0,lon:179.99,at:now})
  const q=projectTrack(p,now+30000,true)
  assert.equal(q.estimated,true)
  assert.ok(q.lon<0&&q.lon>=-180)
  assert.ok(Math.abs((q.lon+360-p.lon)*111.195-3*1.852)<.001)
  assert.equal(q.at,now)
  assert.equal(p.lon,179.99)
  assert.deepEqual(projectTrack(p,now+45000,true),projectTrack(p,now+100000,true))
  assert.equal(projectTrack(p,now+30000,false).lon,p.lon)
  assert.equal(projectTrack({...p,heading:null},now+30000,true).estimated,false)
  assert.equal(projectTrack({...p,speed:0},now+30000,true).estimated,false)
  assert.equal(projectTrack(p,now-1000,true).estimated,false)
  const ship={...p,kind:'ship',speed:9}
  assert.deepEqual(projectTrack(ship,now+180000,true),projectTrack(ship,now+240000,true))
})
