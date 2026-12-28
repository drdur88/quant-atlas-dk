import test from 'node:test'
import assert from 'node:assert/strict'
import {cloudValue,cloudDate,fractionAt} from '../geo-weather-cloud.mjs'
import {forecastGrid,forecastURL,parseForecast,parseHazards} from '../geo-weather-data.mjs'
import {windDestination} from '../geo-weather.mjs'
const now=Date.UTC(2026,11,28,21)

test('Cloud pixels respect the Aqua GIBS palette and never treat gaps as clear sky',()=>{
  assert.equal(cloudValue(102,0,119,255),0)
  assert.equal(cloudValue(0,220,0,255),50)
  assert.equal(cloudValue(255,0,5,255),100)
  assert.equal(cloudValue(192,192,192,0),-1)
  assert.equal(cloudValue(0,0,0,255),-1)
  const grid=new Int8Array(1280*640).fill(-1)
  grid[0]=42;grid[320*1280+640]=100;grid[639*1280]=88
  assert.equal(fractionAt(grid,-180,90),42)
  assert.equal(fractionAt(grid,0,0),100)
  assert.equal(fractionAt(grid,180,-90),88)
  assert.equal(fractionAt(grid,0,-90),-1)
})
test('MODIS requests use past calendar days, including leap day, never URL fragments or future inputs',()=>{
  assert.equal(cloudDate('2024-02-29',now),'2024-02-29')
  for(const s of ['2025-02-29','2026-12-28','2027-01-02','1900-12-13','/../../','n/a',undefined]){
    assert.equal(cloudDate(s,now),'2026-12-27')
  }
})
test('One bounded forecast request even at the poles and international date line',()=>{
  for(const [lat,lon] of [[55.675,12.58],[0,179.5],[-90,-179.9],[89,10],[90,180]]){
    const pts=forecastGrid({lat,lon}),url=new URL(forecastURL(pts))
    assert.ok(pts.length>0&&pts.length<=25)
    assert.ok(pts.some(p=>p.id==='w0_0'))
    assert.ok(pts.every(p=>Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180))
    assert.equal(url.host,'api.open-meteo.com')
    assert.equal(url.searchParams.get('latitude').split(',').length,pts.length)
    assert.equal(url.searchParams.get('forecast_hours'),'25')
    assert.equal(url.searchParams.get('wind_speed_unit'),'ms')
  }
  assert.throws(()=>forecastGrid({lat:90.01,lon:0}))
})
test('Forecast units, missing data, stale snapshots and hourly alignment are checked',()=>{
  const points=[{lat:55,lon:12}]
  const times=Array.from({length:25},(_,i)=>now/1000+3600*i)
  const frame={hourly:{time:times,cloud_cover:[0,101,null],wind_speed_10m:[100],precipitation:[.5,-1]},hourly_units:{time:'unixtime',wind_speed_10m:'km/h',precipitation:'mm',cloud_cover:'%'}}
  const [sample]=parseForecast(frame,points,now)
  assert.equal(sample.hourly[0].cloud,0)
  assert.equal(sample.hourly[1].cloud,null)
  assert.equal(sample.hourly[2].cloud,null)
  assert.equal(sample.hourly[0].rain,.5)
  assert.equal(sample.hourly[1].rain,null)
  assert.equal(sample.hourly[0].wind,null)
  assert.equal(sample.hourly[24].at,now+86400000)
  assert.throws(()=>parseForecast(frame,points,now+4*3600000))
  assert.throws(()=>parseForecast(frame,[...points,...points],now))
  times[1]=times[0]
  assert.throws(()=>parseForecast(frame,points,now))
})
test('Westerly winds blow toward the east. North winds point south.',()=>{
  assert.ok(windDestination({lat:0,lon:0,from:270})[0]>0)
  assert.ok(windDestination({lat:55,lon:0,from:0})[1]<55)
})
test('Storm tracks use ordered historical observations. Stale, invalid or closed reports are excluded.',()=>{
  const row=(delta,x)=>({type:'Point',coordinates:[x,0],date:new Date(now+delta).toISOString(),magnitudeValue:35,magnitudeUnit:'kts'})
  const storm={id:'EONET_125',categories:[{id:'severeStorms'}],geometry:[row(-100,8),row(100,9),row(-200,7)]}
  const out=parseHazards('nasa',{events:[storm,{...storm,closed:'yes'},{...storm,geometry:[row(-16*86400000,3)]},{...storm,geometry:[row(-100,250)]},{...storm,id:'<svg>'}]},now)
  assert.equal(out.length,1)
  assert.equal(out[0].tag,'Storm')
  assert.equal(out[0].knots,35)
  assert.deepEqual(out[0].path,[[7,0],[8,0]])
  assert.equal(out[0].lon,8)
})
test('USGS restricted to reported M4.5+ earthquakes in the past day',()=>{
  const quake=(mag,time)=>({id:'us0123',properties:{type:'earthquake',mag,time},geometry:{type:'Point',coordinates:[-112,36,13]}})
  const out=parseHazards('usgs',{features:[quake(4.5,now),quake(4.49,now),quake(5,now-90000000),quake(5,now+3)]},now)
  assert.equal(out.length,1)
  assert.equal(out[0].lon,-112)
  assert.equal(out[0].lat,36)
  assert.throws(()=>parseHazards('usgs',[]))
})
