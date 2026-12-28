import {setTimeout as wait} from 'node:timers/promises'
import {readFile,writeFile} from 'node:fs/promises'
import {sites,channels,archive} from '../coverage-model.mjs'

const rad=Math.PI/180
function inArea(site,lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return false
  const a=Math.sin((site.lat-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(site.lat*rad)*Math.sin((site.lon-lon)*rad/2)**2
  return a<=Math.sin(50/6371.0088)**2
}

// Store only counts, median position ages (seconds) and sample time. Null means
// request failed. A successful empty set is distinct from verified zero traffic.
export function summarize(site,kind,data,now){
  const air=kind==='plane',time=air?data?.now:now
  const rows=air?data?.ac:data?.features
  if(!Number.isSafeInteger(time)||Math.abs(time-now)>60000||!Array.isArray(rows))throw Error('Stale or invalid response')
  const ids=new Map()
  for(const row of rows){
    const p=air?row:row?.properties
    if(!p||(!air&&p.kind!=='vessel'))continue
    if(air?!Number.isFinite(p.alt_baro):!['aishub','station','udp','digitraffic','kystverket','barentswatch'].includes(p.source?.split(':')[0]))continue
    const id=air?p.hex:p.mmsi
    if(!(air?/^~?[a-f0-9]{6}$/i:/^\d{9}$/).test(id))continue
    const [lon,lat]=air?[p.lon,p.lat]:row.geometry?.coordinates||[]
    const age=air?p.seen_pos:(time-Date.parse(p.position_at))/1000
    if(!inArea(site,lat,lon)||!Number.isFinite(age)||age<0||age>(air?60:300))continue
    ids.set(String(id),Math.min(ids.get(String(id))??Infinity,age))
  }
  const ages=[...ids.values()].sort((a,b)=>a-b),n=ages.length
  return [n,n?Math.round((ages[(n-1)>>1]+ages[n>>1])/2):null,time]
}
export function endpoint({lat,lon},kind){
  if(kind==='plane')return 'https://api.adsb.lol/v2/point/'+lat+'/'+lon+'/55'
  const dy=.92,dx=dy/Math.cos(lat*rad)
  const bbox=[lat-dy,lon-dx,lat+dy,lon+dx].map(x=>x.toFixed(4)).join(',')
  return 'https://ais.openwaters.io/v1/vessels?bbox='+bbox+'&kind=vessel&max_age=5m'
}
// Retry-After can be delay-seconds or an HTTP-date. Persist the deadline
// across scheduled runners; neither a new runner IP nor a manual dispatch
// should be used to circumvent the provider's limit.
export function retryUntil(value,now){
  const seconds=typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value):NaN
  const parsed=Number.isSafeInteger(seconds)?now+(seconds+1)*1000:Date.parse(value||'')+1000
  return Number.isSafeInteger(parsed)&&parsed>now&&parsed<9e15?parsed:now+180000
}
function activeCooldown(prior,now){
  return Object.fromEntries(channels.filter(k=>Number.isSafeInteger(prior?.[k])&&prior[k]>now&&prior[k]<9e15).map(k=>[k,prior[k]]))
}
export async function collect(now=Date.now,request=fetch,spacing=4000,prior={}){
  const frame={at:now(),rows:{}},resume=new Map(Object.entries(activeCooldown(prior,now())))
  const queue=channels.every(k=>now()<(resume.get(k)||0))?[]:sites.slice()
  let slot=0
  async function worker(){
    while(queue.length){
      const site=queue.shift()
      const delay=frame.at+spacing*slot++-now()
      if(delay>0)await wait(delay)
      frame.rows[site.id]=await Promise.all(channels.map(async kind=>{
        if(now()<(resume.get(kind)||0))return null
        try{
          const r=await request(endpoint(site,kind),{signal:AbortSignal.timeout(10500),headers:{'User-Agent':'QuantAtlas/4.0 (github.com/drdur88/quant-atlas-dk)'}})
          if(r.status===429){
            resume.set(kind,Math.max(resume.get(kind)||0,retryUntil(r.headers?.get('Retry-After'),now())))
          }
          if(!r.ok)return null
          return summarize(site,kind,await r.json(),now())
        }catch{return null}
      }))
    }
  }
  // 16 calls per provider per publication, no retries or background polling.
  await Promise.all([worker(),worker(),worker()])
  for(const site of sites)if(!frame.rows[site.id])frame.rows[site.id]=[null,null]
  return {...frame,retryUntil:activeCooldown(Object.fromEntries(resume),now())}
}
export async function publishCoverage(path='history/coverage.json',{now=Date.now,request=fetch,spacing=4000,report=console.log}={}){
  let doc
  try{doc=archive(JSON.parse(await readFile(path,'utf8')))}
  catch(e){if(e.code!=='ENOENT')throw e;doc={version:1,frames:[]}}
  const prev=doc.frames.at(-1)
  if(prev&&now()-prev.at<2*3600000)return
  const prior=doc.retryUntil||{}
  if(channels.every(k=>now()<(prior[k]||0))){
    report('Traffic sample: both provider cooldowns active; no requests')
    return
  }
  const {retryUntil:deadlines,...next}=await collect(now,request,spacing,prior)
  const count=Object.values(next.rows).flat().filter(Boolean).length
  report('Traffic sample:',count,'of',sites.length*2,'successful requests; cooldowns:',Object.keys(deadlines).length)
  if(count)doc.frames=[...doc.frames,next].slice(-240)
  // Even an entirely throttled sample must persist provider cooldown metadata.
  // Never create a fictitious zero-traffic frame after a failed request.
  if(!count&&JSON.stringify(prior)===JSON.stringify(deadlines))return
  doc.retryUntil=deadlines
  await writeFile(path,JSON.stringify(archive(doc))+'\n')
}
