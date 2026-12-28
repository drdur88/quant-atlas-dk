const hr=3600000,day=24*hr
const finite=Number.isFinite
export const coordinate=(lat,lon)=>finite(lat)&&Math.abs(lat)<=90&&finite(lon)&&Math.abs(lon)<=180
const round=n=>Math.round(n*1000)/1000
const fields={
  temperature_2m:['temp','°C',-100,75],precipitation:['rain','mm',0,600],cloud_cover:['cloud','%',0,100],
  wind_speed_10m:['wind','m/s',0,150],wind_direction_10m:['from','°',0,360],
  wind_gusts_10m:['gust','m/s',0,200],weather_code:['code','wmo code',0,99]
}
const sources={
  nasa:'https://eonet.gsfc.nasa.gov/api/v3/events?category=severeStorms,volcanoes,wildfires,floods,landslides&status=open&days=14&limit=100',
  usgs:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson'
}
export function forecastGrid({lat,lon}){
  if(!coordinate(lat,lon))throw Error('Ugyldig position.')
  const grid=[]
  const step=1.5/Math.max(.15,Math.cos(lat*Math.PI/180))
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
    const latitude=round(lat+y*1.5)
    if(Math.abs(latitude)>90||(Math.abs(latitude)===90&&x))continue
    grid.push({id:'w'+x+'_'+y,lon:round((lon+step*x+540)%360-180),lat:latitude})
  }
  return grid
}
export function forecastURL(positions){
  const params=new URLSearchParams({
    longitude:positions.map(p=>p.lon).join(','),latitude:positions.map(p=>p.lat).join(','),
    hourly:Object.keys(fields).join(','),forecast_hours:'25',wind_speed_unit:'ms',timeformat:'unixtime'
  })
  return 'https://api.open-meteo.com/v1/forecast?'+params
}
export function parseForecast(packet,positions,now=Date.now()){
  const data=Array.isArray(packet)?packet:[packet]
  if(positions.length!==data.length)throw Error('Uventet antal positioner.')
  const first=data[0]?.hourly?.time?.[0]
  if(!finite(first)||first*1000>now+5*60000||first*1000<now-2*hr)throw Error('Forældet vejrprognose.')
  return data.map((record,index)=>{
    const rows=record?.hourly,units=record?.hourly_units
    if(!Array.isArray(rows?.time)||rows.time.length!==25||units?.time!=='unixtime')throw Error('Manglende prognosetider.')
    const hourly=rows.time.map((time,i)=>{
      if(time!==first+3600*i)throw Error('Ikke sammenlignelige tidspunkter.')
      const result={at:time*1000}
      for(const [key,[field,unit,min,max]] of Object.entries(fields)){
        const v=rows[key]?.[i]
        result[field]=units[key]===unit&&finite(v)&&v>=min&&v<=max?v:null
      }
      return result
    })
    return {...positions[index],hourly}
  })
}
const categories={
  severeStorms:['Storm','#faba76'],wildfires:['Brand','#ff9478'],floods:['Oversvømmelse','#67cbff'],
  volcanoes:['Vulkan','#ff9170'],landslides:['Jordskred','#eec3ab']
}
const point=g=>g?.type==='Point'&&Array.isArray(g.coordinates)&&coordinate(g.coordinates[1],g.coordinates[0])
const label=title=>typeof title==='string'?title.trim().slice(0,115):''
const idOk=s=>typeof s==='string'&&/^[\w-]{2,44}$/.test(s)
export function parseHazards(feed,data,now=Date.now()){
  const out=[]
  if(feed==='nasa'&&Array.isArray(data?.events)){
    for(const ev of data.events){
      const kind=ev?.categories?.[0]?.id
      if(!Object.hasOwn(categories,kind)||!idOk(ev.id)||ev.closed||!Array.isArray(ev.geometry))continue
      const seen=ev.geometry.filter(g=>point(g)&&Date.parse(g.date)<=now).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))
      const latest=seen.at(-1)
      if(!latest||Date.parse(latest.date)<now-14*day)continue
      const [tag,color]=categories[kind],[lon,lat]=latest.coordinates
      const path=kind==='severeStorms'?seen.slice(-60).map(g=>g.coordinates.slice(0,2)):[]
      const knots=latest.magnitudeUnit==='kts'&&finite(latest.magnitudeValue)?latest.magnitudeValue:null
      out.push({id:ev.id,title:label(ev.title)||tag,tag,color,lon,lat,at:Date.parse(latest.date),path,knots,
        href:'https://eonet.gsfc.nasa.gov/api/v3/events/'+ev.id})
    }
  }else if(feed==='usgs'&&Array.isArray(data?.features)){
    for(const ev of data.features){
      const g=ev?.geometry,p=ev?.properties
      if(!point(g)||!idOk(ev.id)||!finite(p?.time)||p.time<now-day||p.time>now||
        !finite(p.mag)||p.mag<4.5||p.mag>10||p.type!=='earthquake')continue
      const [lon,lat]=g.coordinates
      out.push({id:ev.id,title:label(p.place)||'Jordskælv',tag:'M '+p.mag.toLocaleString('da-DK'),color:'#dfaaff',
        lon,lat,at:p.time,href:'https://earthquake.usgs.gov/earthquakes/eventpage/'+ev.id})
    }
  }else throw Error('Ukendt hændelsesformat.')
  return out
}

const cache=new Map()
async function load(url,signal,parse){
  const now=Date.now()
  const previous=cache.get(url)
  if(previous?.until>now)return previous.value
  const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error(r.status===429?'Kvote nået. Prøv senere.':'Kilden svarede ikke.')
  const value=parse(await r.json())
  signal.throwIfAborted()
  cache.set(url,{value,until:Math.min(now+10*60000,Math.floor(now/hr+1)*hr)})
  if(cache.size>15)cache.delete(cache.keys().next().value)
  return value
}
export function getForecast(centre,signal){
  const grid=forecastGrid(centre)
  return load(forecastURL(grid),signal,d=>parseForecast(d,grid))
}
export async function getHazards(signal){
  const names=Object.keys(sources)
  const results=await Promise.allSettled(names.map(name=>load(sources[name],signal,d=>parseHazards(name,d))))
  const missing=names.filter((n,i)=>results[i].status==='rejected').map(s=>s==='nasa'?'NASA':'USGS')
  const items=results.flatMap(r=>r.value||[]).sort((a,b)=>Number(b.tag==='Storm')-Number(a.tag==='Storm')||b.at-a.at)
  return {items,missing}
}
