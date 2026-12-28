// Public browser APIs. No API credentials, server proxy, local history or background jobs.
// https://www.digitraffic.fi/en/marine-traffic/ · https://avioadsb.org/docs/api
const ais='https://meri.digitraffic.fi/api/ais/v1/'
const air='https://avioadsb.org/v1/point/'
const rad=Math.PI/180
const minute=60000
const life={ship:5*minute,plane:90*1000}
const model={ship:180,plane:45}
const ports={lat:61.2,lon:23.7,zoom:9}
const hubs=[
  ['Øresund',55.67,12.57],['Helsinki',60.17,24.94],['London',51.5,-.12],
  ['Frankfurt',50.05,8.57],['New York',40.7,-74],['Tokyo',35.68,139.76]
]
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
      lat,lon,at,speed:between(attrs.sog,102.2),heading:between(attrs.cog,360)})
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
    out.push({kind:'plane',id:'p'+a.hex,label,category:'Fly',lat:a.lat,lon:a.lon,at,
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
  const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',
    headers:ship?{'Digitraffic-User':'QuantAtlas/drdur88 3.0'}:{}})
  if(!ship){
    const remaining=res.headers.get('x-ratelimit-remaining')
    if(remaining!==null&&/^\d+$/.test(remaining))quota=Number(remaining)
    if(res.status===429||quota===0){
      const seconds=Number(res.headers.get('retry-after')||res.headers.get('x-ratelimit-reset'))
      planeNext=Math.max(planeNext,Date.now()+(seconds>0?seconds:60)*1000)
    }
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
        .map(({mmsi,name,shipType})=>({mmsi,name,shipType}))
      nameExpiry=Date.now()+3600000
    }
  }catch{/* AIS positions work without vessel metadata. */}
  return vesselNames
}
async function load(kind,centre,signal){
  const ship=kind==='ship',url=ship?ais+'locations':air+centre.lat+'/'+centre.lon+'/100'
  const saved=cache.get(kind)
  if(saved?.url===url&&saved.expires>Date.now())return saved
  if(!ship){
    if(planeNext>Date.now())throw Error('Næste flykald er muligt kl. '+clock(planeNext)+'.')
    planeNext=Date.now()+11000
  }
  const result=ship?readVessels(...await Promise.all([read(url,signal),names(signal)])):readAircraft(await read(url,signal))
  signal.throwIfAborted()
  const entry={...result,expires:Date.now()+(ship?60000:30000),url}
  cache.set(kind,entry)
  return entry
}

export function mountTraffic(root,api){
  let kind='ship',running=false,dead=false,centre=ports,packet,selected,allowed=false
  let controller,timer,tick,timeout,cycles=0,last='',shown=[],warning=''
  const preferStill=matchMedia('(prefers-reduced-motion: reduce)').matches
  root.innerHTML=`<section class="gt-feed">
    <div class="gt-mode" role="group" aria-label="Transportform">
      <button data-kind="ship" aria-pressed="true">Skibe</button><button data-kind="plane" aria-pressed="false">Fly</button>
    </div>
    <div data-tr-area><strong>Finske farvande</strong><button data-tr-reset>Vis området</button></div>
    <select hidden data-tr-hub aria-label="Område for flytrafik">${hubs.map(([title],i)=>'<option value="'+i+'">'+title+'</option>').join('')}<option value="centre">Kortets midte</option></select>
    <div data-tr-ship>Fintraffic / <a href="https://www.digitraffic.fi/en/marine-traffic/" target="_blank" rel="noopener noreferrer">Digitraffic</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></div>
    <div data-tr-flight hidden>Data: <a href="https://avioadsb.org" target="_blank" rel="noopener noreferrer">AvioADSB</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC 4.0</a>)<br>
      <b>Kun til privat brug, undervisning og forskning.</b> Udsnit på 100 sømil i radius. Op til 100 kald pr. netværk pr. UTC-døgn. <a href="https://avioadsb.org/terms" rel="noopener noreferrer" target="_blank">Vilkår</a></div>
    <button data-tr-start></button>
    <p data-tr-status role="status"></p>
    <div class="gt-options"><label><input type="checkbox" data-tr-moving checked> I bevægelse</label>
    <label><input type="checkbox" data-tr-estimate ${preferStill?'':'checked'}> Skøn på kortet</label></div>
    <p data-tr-explain></p>
    <div data-tr-detail hidden></div>
    <input data-tr-search hidden type="search" autocomplete="off" maxlength="32">
    <div data-tr-list aria-label="Observationer efter fart"></div>
    <small data-tr-info></small>
  </section>`
  const $=s=>root.querySelector('[data-tr-'+s+']')
  const ship=()=>kind==='ship'
  const clearFetch=()=>{clearTimeout(timer);clearTimeout(timeout);controller?.abort();controller=null}
  function showMap(){
    if(matchMedia('(max-width:899px)').matches)root.closest('#geoField')?.scrollIntoView({block:'start'})
  }
  const go=()=>{api.fly(centre);showMap()}
  const paused=()=>!running||document.hidden
  function redraw(){
    if(dead||document.hidden)return
    const now=Date.now()
    const points=shown.filter(p=>validTime(p.at,now,kind)).map(p=>({
      ...projectTrack(p,now,$('estimate').checked&&!paused()),
      selected:p.id===selected,
      color:p.id===selected?'#fff39f':ship()?'#5df6d2':'#a0d4ff',size:p.id===selected?10:ship()?6:8
    }))
    const title=ship()?'AIS · Finland':'Fly · 100 sømil'
    const state=paused()?(warning?'Stoppet':packet?'Pause':'Klar'):!packet?'Henter…':points.some(p=>p.estimated)?'Skøn':'Målinger'
    api.badge?.(title+' · '+state+(packet?' · '+clock(packet.time):''))
    api.plot({points,routes:[],onPick:p=>pick(p.id,false)})
  }
  function pick(id,fly){
    if(dead)return
    const row=shown.find(p=>p.id===id)
    if(!row)return
    selected=id;render()
    if(fly){
      showMap()
      const pos=projectTrack(row,Date.now(),$('estimate').checked&&!paused())
      api.fly({lat:pos.lat,lon:pos.lon,zoom:ship()?85:52})
    }
  }
  function render(){
    if(dead)return
    const now=Date.now()
    const plane=!ship(),moving=$('moving').checked
    const search=$('search'),term=search.value.toLowerCase().trim()
    search.placeholder=ship()?'Find skib eller MMSI':'Find flyets kaldesignal'
    search.setAttribute('aria-label',search.placeholder)
    search.hidden=!packet
    const matches=(packet?.points||[]).filter(p=>validTime(p.at,now,kind)&&(!moving||active(p))
      &&(!term||(p.label+' '+(p.code||'')).toLowerCase().includes(term)))
    shown=matches.slice(0,200)
    const row=shown.find(p=>p.id===selected)
    if(!row)selected=null
    $('start').textContent=running?'Sæt på pause':plane&&!allowed?'Start flytrafik':warning?'Prøv igen':'Genoptag'
    $('status').textContent=[warning,document.hidden?'Fanen er skjult.':running&&!packet?'Henter positioner…':!running&&packet?'Sat på pause.':'',
      packet?(shown.length===0?'Ingen nyere match':shown.length+(matches.length>200?' af '+matches.length:'')+(plane?' fly':shown.length===1?' skib':' skibe'))+' · '+clock(packet.time)+'.':'',
      plane&&allowed&&quota!==null?quota+' kald tilbage på netværket.':''].filter(Boolean).join(' ')
    $('explain').textContent=$('estimate').checked&&running?
      'Kortet anslår position ud fra kurs og fart i højst '+model[kind]+' sek. Listen viser målinger.':'Kortet viser de senest målte positioner.'
    $('info').textContent=(ship()?'AIS · Finske modtagere · Højst 5 min. gamle positioner ved indlæsning.':'ADS-B · Fly med kaldesignal · Højst 90 sek. gamle positioner ved indlæsning.')+
      ' Filtreret og kortlagt. Dækningen varierer. Opdateres hvert minut'+(plane?' i op til 10 minutter.':'.')
    $('detail').hidden=!row
    if(row){
      const code=ship()?row.code:row.altitude===null?'':number(row.altitude)+' fod'
      const title=document.createElement('b')
      title.textContent=row.category+' · '+row.label
      $('detail').replaceChildren(title,document.createTextNode([code,speed(row),row.heading===null?'':number(row.heading)+'°'].filter(Boolean).join(' · ')),
        document.createElement('br'),document.createTextNode(row.lat.toFixed(3)+', '+row.lon.toFixed(3)+' · '+clock(row.at)))
    }
    const rows=shown.slice(0,30)
    if(shown.length>rows.length)$('info').textContent+=' Listen viser de 30 hurtigste. Søg for at finde andre.'
    const signature=JSON.stringify([rows,selected])
    if(last!==signature){
      const area=$('list'),focus=area.contains(document.activeElement)?document.activeElement.dataset.track:null
      const top=area.scrollTop
      area.replaceChildren(...rows.map(p=>{
        const item=document.createElement('button'),speedText=document.createElement('span')
        item.dataset.track=p.id
        item.setAttribute('aria-pressed',String(selected===p.id))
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
    clearFetch();clearInterval(tick);running=false
    render()
  }
  async function refresh(){
    if(dead||paused())return
    const request=new AbortController()
    controller=request
    timeout=setTimeout(()=>request.abort(),18000)
    try{
      const data=await load(kind,centre,request.signal)
      if(controller!==request)return
      if(packet!==data)cycles++
      packet=data;warning=''
      if(!ship()&&(cycles>=10||quota===0)){
        warning=quota===0?'Dagens flykvote er brugt.':'Flysession afsluttet.'
        stop();return
      }
      timer=setTimeout(refresh,Math.max(1000,packet.expires-Date.now(),minute-(Date.now()-data.time)))
    }catch(error){
      if(controller!==request)return
      warning=request.signal.aborted?'Kilden svarede ikke i tide.':error instanceof TypeError?'Ingen forbindelse til datakilden.':error instanceof SyntaxError?'Kilden sendte et ukendt format.':error.message
      stop();return
    }finally{
      if(controller===request){clearTimeout(timeout);controller=null}
    }
    render()
  }
  function start(){
    if(running)return
    if(!ship()&&!allowed){
      allowed=true
      const index=$('hub').value
      const point=index==='centre'?api.view():{lat:hubs[index][1],lon:hubs[index][2]}
      centre={lat:Number(point.lat.toFixed(2)),lon:Number(point.lon.toFixed(2)),zoom:24}
      $('area').querySelector('strong').textContent=centre.lat+'°, '+centre.lon+'°'
      $('area').hidden=false
      go()
    }
    running=true;cycles=0;warning=''
    render()
    tick=setInterval(()=>{
      if(dead||paused())return
      if(shown.some(p=>!validTime(p.at,Date.now(),kind)))render()
      else if($('estimate').checked&&shown.length)redraw()
    },1000)
    refresh()
  }
  function change(next){
    clearFetch();clearInterval(tick)
    running=allowed=false;kind=next;packet=selected=null;warning='';$('search').value=''
    for(const b of root.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
    $('area').hidden=$('ship').hidden=!ship()
    $('flight').hidden=$('hub').hidden=ship()
    if(ship()){
      centre=ports
      $('area').querySelector('strong').textContent='Finske farvande'
      go();start()
    }else render()
  }
  function clicks(e){
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.kind&&b.dataset.kind!==kind)change(b.dataset.kind)
    if(b.hasAttribute('data-tr-reset'))go()
    if(b===$('start'))running?stop():start()
    if(b.dataset.track)pick(b.dataset.track,true)
  }
  function changes(e){
    if(e.target===$('hub'))change('plane')
    else render()
  }
  function visibility(){
    if(document.hidden){clearFetch();return}
    render()
    if(running)refresh()
  }
  root.addEventListener('click',clicks)
  root.addEventListener('change',changes)
  $('search').addEventListener('input',render)
  document.addEventListener('visibilitychange',visibility)
  change('ship')
  return ()=>{
    dead=true;clearFetch();clearInterval(tick)
    document.removeEventListener('visibilitychange',visibility)
    root.removeEventListener('click',clicks)
    root.removeEventListener('change',changes)
    $('search')?.removeEventListener('input',render)
  }
}
