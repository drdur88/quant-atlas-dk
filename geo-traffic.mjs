// Browser-only snapshots. No keys, proxies or background jobs. Keep tracks only in memory.
// https://openwaters.io/api/ais/ · https://openwaters.io/ais/faq/license/
// https://www.digitraffic.fi/en/marine-traffic/ · https://avioadsb.org/docs/api
import {sites,allowedAISSource,AIS_CHANGE_NOTICE,AIS_CHANGE_AT} from './coverage-model.mjs?v=749'
const ais='https://meri.digitraffic.fi/api/ais/v1/'
const air='https://avioadsb.org/v1/point/'
const waters='https://ais.openwaters.io/v1/vessels?'
const rad=Math.PI/180
const minute=60000
const life={ship:5*minute,plane:90*1000}
const model={ship:180,plane:45}
const ports={lat:61.2,lon:23.7,zoom:9}
// Presets that have a history use exactly the same centres as the sampled archive.
const hubs=[
  [sites[0].name,sites[0].lat,sites[0].lon],
  ['Helsinki',60.17,24.94],['London',51.5,-.12],['Frankfurt',50.05,8.57],
  ...sites.slice(1).map(s=>[s.name,s.lat,s.lon]),
  ['Sydney',-33.86,151.21]
]
const archivedSite=centre=>sites.find(({lat,lon})=>lat===centre.lat&&lon===centre.lon)
const validPos=(lat,lon)=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180
const validTime=(ts,now,kind)=>Number.isFinite(ts)&&ts<=now+5000&&now-ts<=life[kind]
const between=(n,max)=>Number.isFinite(n)&&n>=0&&n<max?n:null
const text=v=>typeof v==='string'?v.replace(/[^\p{L}\p{M}\d .'-]/gu,'').trim().slice(0,32):''
const number=n=>n.toLocaleString('da-DK',{maximumFractionDigits:1})
const clock=ms=>new Date(ms).toISOString().slice(11,19)+' UTC'
const speed=p=>p.speed===null?'Ukendt fart':number(p.speed)+' kn'
const bySpeed=(a,b)=>(b.speed??-1)-(a.speed??-1)||b.at-a.at
const active=p=>p.speed!==null&&p.speed>=.5
function distinct(points) {
  const unique=new Map()
  for(const p of points)if((unique.get(p.id)?.at??0)<p.at)unique.set(p.id,p)
  return [...unique.values()].sort(bySpeed)
}

// Keep the reported coordinates and measurement time unchanged for the detail view.
export function readVessels(collection,names=[],now=Date.now()){
  const time=Date.parse(collection?.dataUpdatedTime)
  if(!Array.isArray(collection?.features)||!validTime(time,now,'ship'))throw Error('Ugyldig eller for gammel AIS-opdatering.')
  const lookup=new Map(names.filter(Boolean).map(row=>[row.mmsi,row]))
  const out=[]
  for(const f of collection.features){
    const attrs=f?.properties,coords=f?.geometry?.coordinates
    if(!attrs||!Array.isArray(coords)||f.geometry.type!=='Point')continue
    const [lon,lat]=coords,at=attrs.timestampExternal,mmsi=attrs.mmsi??f.mmsi
    if(!validPos(lat,lon)||!validTime(at,now,'ship')||!/^\d{9}$/.test(mmsi))continue
    // Restrict this regional layer to the northern Baltic and adjacent Finnish waters.
    // The source can include remote, implausible reports far outside receiver coverage.
    if(lat<58.5||lat>66.5||lon<17||lon>31)continue
    const meta=lookup.get(mmsi)
    const type=({6:'Passagerskib',7:'Fragtskib',8:'Tankskib'})[Math.floor(meta?.shipType/10)]
    const label=(type&&text(meta.name))||'AIS '+mmsi
    out.push({kind:'ship',id:'s'+mmsi,code:'MMSI '+mmsi,label,category:type||'Skib',
      lat,lon,at,destination:text(meta?.destination),source:'digitraffic',speed:between(attrs.sog,102.2),heading:between(attrs.cog,360)})
  }
  return {time,points:distinct(out)}
}

export function readAircraft(feed,now=Date.now()){
  const time=feed?.now
  if(!Array.isArray(feed?.ac)||!validTime(time,now,'plane'))throw Error('Ugyldig eller for gammel flyopdatering.')
  const out=[]
  for(const a of feed.ac){
    if(!a||!validPos(a.lat,a.lon)||a.alt_baro==='ground'||!Number.isFinite(a.seen_pos)||a.seen_pos<0)continue
    const at=time-a.seen_pos*1000
    const label=text(a.flight)
    if(!label||!validTime(at,now,'plane')||!/^~?[a-f0-9]{6}$/i.test(a.hex))continue
    out.push({kind:'plane',id:'p'+a.hex,label,category:'Fly',source:'avio',lat:a.lat,lon:a.lon,at,
      speed:between(a.gs,1400),heading:between(a.track,360),
      altitude:Number.isFinite(a.alt_baro)?a.alt_baro:null})
  }
  return {time,points:distinct(out)}
}

// Short, bounded great-circle projection. This is an estimate, never a new observation.
export function projectTrack(point,now,estimate){
  const seconds=Math.min(model[point.kind],Math.max(0,(now-point.at)/1000))
  if(!estimate||!seconds||!active(point)||point.heading===null)return {...point,estimated:false}
  const angle=point.speed*seconds/3600*1.852/6371.0088
  const phi=point.lat*rad,theta=point.heading*rad
  const y=Math.sin(phi)*Math.cos(angle)+Math.cos(phi)*Math.sin(angle)*Math.cos(theta)
  const lat=Math.asin(Math.min(1,Math.max(-1,y)))
  const turn=Math.atan2(Math.sin(theta)*Math.sin(angle)*Math.cos(phi),Math.cos(angle)-Math.sin(phi)*Math.sin(lat))
  return {...point,lat:lat/rad,lon:(point.lon+turn/rad+540)%360-180,estimated:true}
}

let vesselNames=[],nameExpiry=0
let planeNext=0,quota=null
const cache=new Map()
async function read(url,signal){
  const ship=url.startsWith(ais)
  const res=await fetch(url,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
    headers:ship?{'Digitraffic-User':'QuantAtlas/drdur88 4.0'}:{}})
  if(url.startsWith(air)){
    const remaining=res.headers.get('x-ratelimit-remaining')
    if(remaining!==null&&/^\d+$/.test(remaining))quota=Number(remaining)
    if(res.status===429||quota===0){
      const seconds=Number(res.headers.get('retry-after')||res.headers.get('x-ratelimit-reset'))
      planeNext=Math.max(planeNext,Date.now()+(seconds>0?seconds:60)*1000)
    }
  }
  if(url.startsWith(waters)&&res.status===429){
    waterNext=Date.now()+Math.max(60,Number(res.headers.get('retry-after'))||60)*1000
  }
  if(!res.ok)throw Error(res.status===429?'Kildens kvote er nået. Prøv senere.':'Kilden svarede med HTTP '+res.status+'.')
  return res.json()
}
async function names(signal){
  if(nameExpiry>Date.now())return vesselNames
  try{
    const data=await read(ais+'vessels',signal)
    if(Array.isArray(data)){
      vesselNames=data.filter(v=>v&&v.shipType>=60&&v.shipType<90)
        .map(({mmsi,name,shipType,destination})=>({mmsi,name,shipType,destination}))
      nameExpiry=Date.now()+3600000
    }
  }catch{/* AIS positions work without vessel metadata. */}
  return vesselNames
}

// A spherical 100 km cap. Split at the dateline and round outwards for the API.
// For polar caps above the anonymous 100 square degree limit, decline explicitly.
const earthKm=6371.0088
const radius=100
export function vesselQuery({lat,lon}){
  if(!validPos(lat,lon))throw Error('Ugyldigt midtpunkt.')
  const arc=radius/earthKm
  const down=n=>Math.floor(n*1e4)/1e4,up=n=>Math.ceil(n*1e4)/1e4
  const s=down(Math.max(-90,lat-arc/rad)),n=up(Math.min(90,lat+arc/rad))
  const span=Math.abs(lat)+arc/rad>=90?180:Math.asin(Math.sin(arc)/Math.cos(lat*rad))/rad
  const w=down(lon-span),e=up(lon+span)
  if((e-w)*(n-s)>100)throw Error('Tæt på polen overskrider 100 km kildens arealgrænse. Flyt midtpunktet længere fra polen.')
  const ranges=w< -180?[[w+360,180],[-180,e]]:e>180?[[w,180],[-180,e-360]]:[[w,e]]
  return waters+ranges.map(([a,b])=>'bbox='+[s,Number(a.toFixed(4)),n,Number(b.toFixed(4))].join(',')).join('&')+'&kind=vessel&max_age=5m'
}
function within(p,c){
  const chord=Math.sin((p.lat-c.lat)*rad/2)**2+Math.cos(c.lat*rad)*Math.cos(p.lat*rad)*Math.sin((p.lon-c.lon)*rad/2)**2
  return chord<=Math.sin(radius/(2*earthKm))**2
}
const vesselType=n=>({3:'Arbejds- eller fritidsfartøj',4:'Højhastighedsfartøj',5:'Servicefartøj',6:'Passagerskib',7:'Fragtskib',8:'Tankskib'})[Math.floor(n/10)]||'Skib'
export function readOpenWaters(feed,centre,now=Date.now()){
  if(feed?.type!=='FeatureCollection'||!Array.isArray(feed.features))throw Error('Ugyldigt AIS-svar.')
  const items=[]
  for(const entry of feed.features){
    const p=entry?.properties,g=entry?.geometry
    if(!p||g?.type!=='Point'||!Array.isArray(g.coordinates)||p.kind!=='vessel')continue
    // Keep only sources with display terms and known attribution. No re-export of records.
    if(!allowedAISSource(p.source,now))continue
    const [lon,lat]=g.coordinates,at=Date.parse(p.position_at),mmsi=p.mmsi
    if(!validPos(lat,lon)||!within({lat,lon},centre)||!validTime(at,now,'ship')||!/^\d{9}$/.test(mmsi))continue
    items.push({kind:'ship',id:'s'+mmsi,code:'MMSI '+mmsi,label:text(p.name)||'AIS '+mmsi,
      category:vesselType(p.type),destination:text(p.destination),source:p.source,lat,lon,at,
      speed:between(p.sog,102.2),heading:between(p.cog,360)})
  }
  return {time:now,points:distinct(items)}
}

export function perimeter(c){
  const lat=c.lat*rad,a=radius/earthKm
  return Array.from({length:97},(_,i)=>{
    const b=i*Math.PI/48
    const y=Math.asin(Math.sin(lat)*Math.cos(a)+Math.cos(lat)*Math.sin(a)*Math.cos(b))
    const x=Math.atan2(Math.sin(b)*Math.sin(a)*Math.cos(lat),Math.cos(a)-Math.sin(lat)*Math.sin(y))
    return [(c.lon+x/rad+540)%360-180,y/rad]
  })
}

// No resampled coordinates or forecast points enter the history.
export function actualTrail(frames,id){
  const points=[]
  for(const data of frames){
    const p=data.points.find(p=>p.id===id)
    if(p&&(!points.length||p.at>points.at(-1).at))points.push(p)
  }
  return points
}
let waterNext=0
let waterCalls=[]
async function load(kind,centre,signal){
  const ship=kind==='ship',fin=centre===ports
  const url=ship?(fin?ais+'locations':vesselQuery(centre)):air+centre.lat+'/'+centre.lon+'/55'
  const saved=cache.get(kind)
  if(saved?.url===url&&saved.expires>Date.now()){
    // A cached pre-cutoff response must not reintroduce a newly restricted
    // known tag after the date. No extra provider call is needed.
    if(ship&&!fin&&Date.now()>=AIS_CHANGE_AT)return {...saved,points:saved.points.filter(p=>allowedAISSource(p.source,Date.now()))}
    return saved
  }
  if(!ship){
    if(planeNext>Date.now())throw Error('Næste flykald er muligt kl. '+clock(planeNext)+'.')
    planeNext=Date.now()+11000
  }else if(!fin){
    waterCalls=waterCalls.filter(t=>t>Date.now()-minute)
    if(waterNext>Date.now()||waterCalls.length>=20)throw Error('AIS-grænse nået. Prøv senere.')
    waterCalls.push(Date.now())
  }
  let result
  if(!ship){
    result=readAircraft(await read(url,signal))
    result.points=result.points.filter(p=>within(p,centre))
  }else if(fin)result=readVessels(...await Promise.all([read(url,signal),names(signal)]))
  else result=readOpenWaters(await read(url,signal),centre)
  signal.throwIfAborted()
  const entry={...result,expires:Date.now()+(ship?30000:12000),url}
  cache.set(kind,entry)
  return entry
}

const link=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+'</a>'
const finCredit=link('https://www.digitraffic.fi/en/marine-traffic/','Fintraffic / digitraffic.fi')+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')
const norwegian=link('https://www.kystverket.no/sjotransport-og-havn/ais/tilgang-pa-ais-data/','Kystverket')+' · '+link('https://data.norge.no/nlod/en/2.0','NLOD 2.0')
const flightCredit='Data: '+link('https://avioadsb.org','AvioADSB')+' ('+link('https://creativecommons.org/licenses/by-nc/4.0/','CC BY-NC 4.0')+')'
function shipCredit(points){
  const kinds=new Set(points.map(p=>p.source.split(':')[0]))
  const credits=[link('https://openwaters.io/ais/','Open Waters AIS')]
  if(kinds.has('station')||kinds.has('udp'))credits.push('Contains information from the '+link('https://openwaters.io/ais/faq/license/','Open Waters AIS volunteer database')+' ('+link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')+')')
  if(kinds.has('aishub'))credits.push('Data: '+link('https://www.aishub.net/','AISHub contributors'))
  if(kinds.has('digitraffic'))credits.push(finCredit)
  if(kinds.has('barentswatch'))credits.push(link('https://www.barentswatch.no/en/articles/api-terms-and-conditions/','Data delivered by BarentsWatch'))
  if(kinds.has('kystverket')||kinds.has('barentswatch'))credits.push(norwegian)
  return credits.join(' · ')+(Date.now()>=AIS_CHANGE_AT?' · ':' · Varsel: ')+link(AIS_CHANGE_NOTICE,'Kildeskift 1. januar 2027')+'; dækning kan variere.'
}

export function mountTraffic(root,api){
  const params=api.params||{}
  let kind='ship',centre=ports,dead=false,selected=null,last='',warning='',shown=[]
  let frames=[],index=-1,timer,timeout,controller,cycles=0,following=false,trail=[],frozen=false
  const packet=()=>frames[index]
  const replay=()=>frozen&&index>=0
  const types=()=>kind==='both'?['ship','plane']:[kind]
  const names={ship:'Skibe',plane:'Fly',both:'Skibe og fly'}
  const onMap=()=>{if(matchMedia('(max-width:899px)').matches)root.closest('#geoField')?.scrollIntoView({block:'start'})}
  root.innerHTML=`<section class="gt-feed">
    <div class="gt-mode" role="group" aria-label="Transportform">
      <button data-kind="ship">Skibe</button><button data-kind="plane">Fly</button><button data-kind="both">Begge</button>
    </div>
    <div class="gt-location">
      <select data-tr-hub aria-label="Trafikområde">${hubs.map(([title],i)=>'<option value="'+i+'">'+title+'</option>').join('')}<option value="centre">Valgt midtpunkt</option><option value="finland">Finske farvande</option></select>
      <button data-tr-reset>Vis område</button>
    </div>
    <div data-tr-area><strong></strong><button data-tr-centre>Brug kortets midte</button></div>
    <small data-tr-flight hidden>AvioADSB · Op til 100 kald pr. netværk pr. UTC-døgn. Til privat brug, forskning og undervisning. ${link('https://avioadsb.org/terms','Vilkår')}</small>
    <button data-tr-start></button>
    <div class="gt-actions"><label><input type="checkbox" data-tr-auto> Hvert minut · 10 målinger</label></div>
    <p data-tr-status role="status"></p>
    <div data-tr-counts></div>
    <small data-tr-cap></small>
    <div data-tr-detail hidden></div>
    <div class="gt-nav"><button data-tr-global>Se skibe globalt</button><button data-tr-archive>Dækning og arkiv</button></div>
    <small data-tr-credit></small>
    <div data-tr-replay hidden><label>Lokale udtræk <output data-tr-time></output><input type="range" min="0" step="1" data-tr-frame></label><button data-tr-end>Seneste</button></div>
    <div class="gt-options"><label><input type="checkbox" data-tr-moving> I bevægelse</label>
      <label><input type="checkbox" data-tr-estimate> Skøn på kortet</label></div>
    <p data-tr-explain></p>
    <input data-tr-search hidden type="search" autocomplete="off" maxlength="32" aria-label="Find i trafik">
    <div data-tr-list aria-label="Observationer efter fart"></div>
    <small data-tr-info></small>
  </section>`
  const $=s=>root.querySelector('[data-tr-'+s+']')
  const go=()=>{api.fly(centre);onMap()}
  const now=()=>replay()?packet().time:Date.now()
  const estimate=()=>!replay()&&$('estimate').checked&&!document.hidden
  function redraw(){
    if(dead||document.hidden)return
    const time=now()
    const points=shown.filter(p=>validTime(p.at,time,p.kind)).map(p=>({
      ...projectTrack(p,time,estimate()),
      selected:p.id===selected,
      color:p.id===selected?'#fff39f':p.kind==='ship'?'#5df6d2':'#ffb762',
      size:p.id===selected?10:p.kind==='ship'?5:8
    }))
    const state=replay()?'Historik':controller?'Henter…':!packet()?(warning?'Ingen forbindelse':'Klar'):points.some(p=>p.estimated)?'Skøn':'Stikprøve'
    api.badge?.(names[kind]+' · '+state+(packet()?' · '+clock(packet().time):''))
    const routes=centre===ports?[]:[{path:perimeter(centre),color:'#bde4f399',dashed:true,width:1.2}]
    if(trail.length>1)routes.push({path:trail.map(p=>[p.lon,p.lat]),color:'#fff39f',width:2})
    api.plot({points,routes,onPick:p=>pick(p.id,false)})
  }
  function pick(id,fly){
    if(dead)return
    const row=shown.find(p=>p.id===id)
    if(!row)return
    selected=id;render()
    const content=root.closest('#geoContent')
    if(content){
      const offset=$('detail').getBoundingClientRect().top-content.getBoundingClientRect().top
      if(offset<0||offset+$('detail').offsetHeight>content.clientHeight)content.scrollTop+=offset-10
    }
    if(fly){
      onMap()
      const pos=projectTrack(row,now(),estimate())
      api.fly({lat:pos.lat,lon:pos.lon,zoom:row.kind==='ship'?85:52})
    }
  }
  function detail(row){
    const panel=$('detail')
    panel.hidden=!row;trail=[]
    if(!row){panel.replaceChildren();return}
    trail=actualTrail(frames.slice(0,index+1),row.id).filter(p=>p.kind!=='ship'||centre===ports||Date.now()<AIS_CHANGE_AT||allowedAISSource(p.source,Date.now()))
    const key=[row.id,row.at,trail.length,trail[0]?.at].join('/')
    if(panel.dataset.key===key&&panel.childElementCount)return
    panel.dataset.key=key
    const opened=panel.dataset.id===row.id&&!!panel.querySelector('details[open]')
    const hadFocus=panel.contains(document.activeElement)
    panel.dataset.id=row.id
    const title=document.createElement('b')
    title.textContent=row.category+' · '+row.label
    const info=row.kind==='ship'?[row.code,row.destination?'Destination '+row.destination:'Destination ukendt']:
      [row.altitude===null?'Højde ukendt':number(row.altitude)+' fod']
    panel.replaceChildren(title,document.createTextNode([...info,speed(row),row.heading===null?'':number(row.heading)+'°'].filter(Boolean).join(' · ')),
      document.createElement('br'),document.createTextNode(row.lat.toFixed(3)+', '+row.lon.toFixed(3)+' · '+clock(row.at)))
    const tracks=document.createElement('details'),label=document.createElement('summary')
    tracks.open=opened
    label.textContent=trail.length+(trail.length===1?' måling':' målinger')+' i denne visning'
    tracks.append(label)
    for(const p of trail.slice().reverse()){
      const line=document.createElement('small')
      line.textContent=[clock(p.at),speed(p),Number.isFinite(p.altitude)?number(p.altitude)+' fod':'',p.lat.toFixed(2)+', '+p.lon.toFixed(2)].filter(Boolean).join(' · ')
      tracks.append(line)
    }
    panel.append(tracks)
    if(hadFocus)label.focus({preventScroll:true})
  }
  function render(){
    if(dead)return
    const time=now(),data=packet(),moving=$('moving').checked
    const search=$('search'),term=search.value.toLowerCase().trim()
    search.placeholder=kind==='plane'?'Find kaldesignal':'Navn, type, MMSI eller destination'
    search.hidden=!data
    const fresh=(data?.points||[]).filter(p=>validTime(p.at,time,p.kind)&&(p.kind!=='ship'||centre===ports||Date.now()<AIS_CHANGE_AT||allowedAISSource(p.source,Date.now())))
    const matches=fresh.filter(p=>(!moving||active(p))&&(!term||[p.label,p.code,p.category,p.destination].join(' ').toLowerCase().includes(term)))
    shown=matches.slice(0,300)
    const row=matches.find(p=>p.id===selected)
    if(row&&!shown.includes(row))shown[shown.length-1]=row
    detail(row)
    $('start').textContent=following?'Stop opdatering · '+cycles+'/10':controller?'Annullér':$('auto').checked?'Start 10 målinger':warning?'Prøv igen':data?'Hent ny stikprøve':kind==='plane'?'Start flytrafik':'Hent trafik'
    $('auto').disabled=Boolean(controller)||following
    $('estimate').disabled=replay()
    $('status').textContent=[controller?'Henter positioner…':warning,
      data?(replay()?'Historik · ':'Udtræk · ')+clock(data.time):'',
      kind!=='ship'&&quota!==null?quota+' flykald tilbage.':''].filter(Boolean).join(' ')
    const counts=$('counts')
    counts.replaceChildren()
    if(data){
      for(const type of types()){
        const group=fresh.filter(p=>p.kind===type),summary=document.createElement('div')
        summary.className='gt-'+type
        const title=document.createElement('b'),age=document.createElement('small')
        title.textContent=group.length?group.length+' '+(type==='ship'&&group.length===1?'skib':names[type].toLowerCase()):names[type]+' · ukendt'
        const seconds=group.map(p=>Math.max(0,Math.round((time-p.at)/1000)))
        const min=Math.min(...seconds),max=Math.max(...seconds)
        age.textContent=group.length?'Alder '+min+(min===max?'':' til '+max)+' sek.':'Ingen friske positioner'
        summary.append(title,age);counts.append(summary)
      }
    }
    $('cap').textContent=matches.length>shown.length?'Viser '+shown.length+' af '+matches.length+' match på kortet. Afgræns med søgning.':
      fresh.length&&!matches.length?'Ingen match. Ret din søgning eller filtre.':''
    const credit=[]
    if(kind!=='plane')credit.push(centre===ports?finCredit:shipCredit([...fresh.filter(p=>p.kind==='ship'),...trail.filter(p=>p.kind==='ship')]))
    if(kind!=='ship')credit.push(flightCredit)
    const notice=credit.join(' · ')+' · Filtreret og kortlagt'
    if($('credit').innerHTML!==notice)$('credit').innerHTML=notice
    $('replay').hidden=frames.length<2
    $('frame').max=Math.max(0,frames.length-1)
    $('frame').value=index
    $('time').textContent=data?clock(data.time):''
    $('explain').textContent=replay()?'Historisk udtræk. Alder ved indlæsning.':estimate()?
      'Skøn ud fra kurs og fart i højst 45 sek. for fly og 180 sek. for skibe. Listen viser målinger.':'Kortet viser målte positioner.'
    $('info').textContent=[
      data?'Listen viser op til 30 match efter fart.':'',
      'Dækningen varierer. Trafik kan forekomme, selv om der mangler signal.',
      kind!=='plane'?'AIS · Højst 5 min.':'',kind!=='ship'?'Fly med kaldesignal · Højst 90 sek.':'',
      'Ved flere målinger kan du spole tilbage og se et valgt spor, indtil visningen lukkes.'
    ].filter(Boolean).join(' ')
    const rows=shown.slice(0,30)
    const signature=JSON.stringify([rows,selected])
    if(last!==signature){
      const area=$('list'),focus=area.contains(document.activeElement)?document.activeElement.dataset.track:null
      const top=area.scrollTop
      area.replaceChildren(...rows.map(p=>{
        const item=document.createElement('button'),speedText=document.createElement('span')
        item.dataset.track=p.id
        item.setAttribute('aria-pressed',String(selected===p.id))
        item.className='gt-'+p.kind
        item.textContent=p.label
        speedText.textContent=speed(p);item.append(speedText)
        return item
      }))
      area.scrollTop=top
      if(focus)area.querySelector('[data-track="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
      last=signature
    }
    redraw()
  }
  function stop(){
    clearTimeout(timer);clearTimeout(timeout);controller?.abort();controller=null;following=false
  }
  async function refresh(){
    if(dead||controller||document.hidden)return
    const request=new AbortController()
    controller=request;warning='';render()
    timeout=setTimeout(()=>request.abort(),18000)
    const results=await Promise.allSettled(types().map(type=>load(type,centre,request.signal)))
    if(controller!==request)return
    clearTimeout(timeout);controller=null
    const ok=results.filter(r=>r.status==='fulfilled').map(r=>r.value)
    warning=results.map((r,i)=>{
      if(r.status==='fulfilled')return ''
      const msg=request.signal.aborted?'Svartid overskredet.':r.reason instanceof TypeError?'Ingen forbindelse.':r.reason instanceof SyntaxError?'Ukendt format.':r.reason.message
      return names[types()[i]]+' · '+msg
    }).filter(Boolean).join(' ')
    if(ok.length){
      const points=ok.flatMap(d=>d.points).sort(bySpeed)
      const time=Math.max(...ok.map(d=>d.time))
      if(time!==frames.at(-1)?.time||ok.length!==frames.at(-1)?.feeds){
        frames.push({time,points,feeds:ok.length})
        if(frames.length>10)frames.shift()
      }
      index=frames.length-1
    }
    cycles++
    if(warning||cycles>=10||(kind!=='ship'&&quota===0)){
      stop()
      if(!warning&&cycles>=10)$('auto').checked=false
    }
    if(following)timer=setTimeout(refresh,minute)
    render()
  }
  function start(multi){
    stop();cycles=0;following=multi;index=frames.length-1;frozen=false
    refresh()
  }
  function change(next,fromLink=false){
    const preserve=next!==kind&&$('hub').value==='centre'&&!fromLink
    stop();frames=[];index=-1;frozen=false;warning='';kind=next;selected=null;$('search').value=''
    $('auto').checked=false
    const hub=$('hub')
    hub.querySelector('[value=finland]').disabled=kind!=='ship'
    if(hub.value==='finland'&&kind!=='ship')hub.value='0'
    if(hub.value==='finland')centre=ports
    else{
      const preset=hubs[hub.value]
      const point=preserve?centre:preset?{lat:preset[1],lon:preset[2]}:fromLink&&validPos(Number(params.lat),Number(params.lon))?
        {lat:Number(params.lat),lon:Number(params.lon)}:api.view()
      centre={lat:Number(point.lat.toFixed(3)),lon:Number(point.lon.toFixed(3)),zoom:49}
    }
    for(const b of root.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
    $('flight').hidden=kind==='ship'
    hub.querySelector('[value=centre]').textContent=hub.value==='centre'?archivedSite(centre)?.name||'Valgt midtpunkt':'Kortets midte'
    $('area').querySelector('strong').textContent=centre===ports?'Fintraffic · AIS':centre.lat+'°, '+centre.lon+'° · 100 km'
    go()
    render()
    if(kind==='ship')start(false)
  }
  function seek(i,freeze=true){
    stop();index=i;frozen=freeze;warning='';render()
  }
  function clicks(e){
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.kind&&b.dataset.kind!==kind)change(b.dataset.kind)
    if(b===$('reset'))go()
    if(b===$('centre')){$('hub').value='centre';change(kind)}
    if(b===$('start')){
      if(following||controller){stop();render()}
      else start($('auto').checked)
    }
    if(b===$('end'))seek(frames.length-1,false)
    if(b===$('global'))api.open('coverage',{now:'1'})
    if(b===$('archive'))api.open('coverage',{id:archivedSite(centre)?.id})
    if(b.dataset.track)pick(b.dataset.track,true)
  }
  function changes(e){
    if(e.target===$('hub'))change(kind)
    else render()
  }
  function visibility(){
    if(document.hidden){stop();return}
    render()
  }
  const scrub=()=>seek(Number($('frame').value))
  root.addEventListener('click',clicks)
  root.addEventListener('change',changes)
  $('search').addEventListener('input',render)
  $('frame').addEventListener('input',scrub)
  document.addEventListener('visibilitychange',visibility)
  const tick=setInterval(()=>{
    if(document.hidden||dead||!packet()||replay())return
    const time=now()
    if(time-lastRender>5000||shown.some(p=>!validTime(p.at,time,p.kind))){lastRender=time;render()}
    else if(estimate()&&shown.length)redraw()
  },1000)
  let lastRender=Date.now()
  if([...$('hub').options].some(opt=>opt.value===String(params.hub)))$('hub').value=String(params.hub)
  $('moving').checked=params.moving==='1'
  $('estimate').checked=params.estimate==='1'
  change(['plane','both'].includes(params.kind)?params.kind:'ship',true)
  function cleanup(){
    dead=true;stop();clearInterval(tick)
    document.removeEventListener('visibilitychange',visibility)
    root.removeEventListener('click',clicks)
    root.removeEventListener('change',changes)
    $('search').removeEventListener('input',render)
    $('frame').removeEventListener('input',scrub)
  }
  cleanup.share=()=>({kind,hub:$('hub').value,lat:centre.lat,lon:centre.lon,
    moving:$('moving').checked?'1':'0',estimate:$('estimate').checked?'1':'0'})
  return cleanup
}
