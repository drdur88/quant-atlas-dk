import {clouds,cloudPainter,cloudDate,fractionAt} from './geo-weather-cloud.mjs?v=400'
import {getForecast,getHazards,coordinate} from './geo-weather-data.mjs?v=400'

const labels={cloud:'Skyer',wind:'Vind',rain:'Nedbør',events:'Hændelser'}
const presets=[
  ['Øresund',55.67,12.57],['Suez',30.005,32.55],['Singapore',1.295,103.854],
  ['New York',40.72,-74],['Rotterdam',51.94,4.2],['Panama',9.1,-79.75],['Tokyo',35.65,139.76]
]
const number=n=>Number.isFinite(n)?n.toLocaleString('da-DK',{maximumFractionDigits:2}):'—'
const coordinates=p=>number(p.lat)+'°, '+number(p.lon)+'°'
const utc=at=>new Intl.DateTimeFormat('da-DK',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'}).format(at)+' UTC'
const reading=(n,unit)=>Number.isFinite(n)?number(n)+' '+unit:'Mangler'
const round=n=>Math.round(n*1000)/1000
const centerOf=({lat,lon})=>({lat:round(lat),lon:round(lon)})
const mobile=()=>matchMedia('(max-width:899px)').matches
const compass=angle=>['N','NØ','Ø','SØ','S','SV','V','NV'][Math.round(angle/45)%8]
const thresholds={
  wind:[[0,'#83deff'],[6,'#5df6cb'],[12,'#ffd57d'],[20,'#ff977e']],
  rain:[[0,'#b7c8da'],[0.01,'#97e3ff'],[1,'#58f1cf'],[5,'#ffbb6d']]
}
const link=(url,name)=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${name}</a>`
const color=(value,key)=>value===null?'#a1a1ac':thresholds[key].findLast(([limit])=>value>=limit)?.[1]||'#b7c8da'
const credits={
  cloud:link('https://worldview.earthdata.nasa.gov/','NASA GIBS · Aqua MODIS')+' · Dagslys på den valgte dato. Skydækket er vist i hvidt. Gitter på ca. 0,28°.',
  events:link('https://eonet.gsfc.nasa.gov/','NASA EONET')+' · Op til 100 åbne poster med punktdata fra de seneste 14 døgn. '+link('https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php','USGS')+' · Jordskælv fra M 4,5 det seneste døgn. Dækningen varierer.',
  forecast:link('https://open-meteo.com/','Open-Meteo')+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' · Modelprognoser for udvalgte punkter, afrundet og farvekodet. Kun til ikke-kommerciel brug.'
}

// The tangent at each point is projected separately so steering the camera
// does not change the direction of the depicted wind. Weather reports give
// the direction it comes FROM, arrows point where the wind is going.
export function windDestination({lat,lon,from}){
  const rad=Math.PI/180,phi=lat*rad,angle=.001,bearing=(180+from)*rad
  const sin=Math.sin(phi)*Math.cos(angle)+Math.cos(phi)*Math.sin(angle)*Math.cos(bearing)
  const turn=Math.atan2(Math.sin(bearing)*Math.sin(angle)*Math.cos(phi),Math.cos(angle)-Math.sin(phi)*sin)
  return [lon+turn/rad,Math.asin(Math.max(-1,Math.min(1,sin)))/rad]
}
function windPainter(points){
  return (ctx,{projection,lat,lon,zoom})=>{
    if(zoom<5)return
    const rad=Math.PI/180
    for(const p of points){
      if(p.from===null||p.wind===null||p.wind<.5)continue
      const facing=Math.sin(lat*rad)*Math.sin(p.lat*rad)+Math.cos(lat*rad)*Math.cos(p.lat*rad)*Math.cos((lon-p.lon)*rad)
      if(facing<.02)continue
      const [x,y]=projection([p.lon,p.lat]),[a,b]=projection(windDestination(p))
      const length=Math.min(23,11+p.wind*.75)
      ctx.save()
      ctx.translate(x,y);ctx.rotate(Math.atan2(b-y,a-x))
      ctx.lineJoin=ctx.lineCap='round'
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0)
      ctx.moveTo(length-4,-3.5);ctx.lineTo(length,0);ctx.lineTo(length-4,3.5)
      ctx.strokeStyle='#061728';ctx.lineWidth=4;ctx.stroke()
      ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.stroke()
      ctx.restore()
    }
  }
}

export function mountWeather(root,api,params=api.params||{}){
  const initial=api.view()
  let centre=centerOf(coordinate(+params.lat,+params.lon)?{lat:+params.lat,lon:+params.lon}:initial)
  let layer=Object.hasOwn(labels,params.layer)?params.layer:'cloud'
  let hour=Number.isInteger(+params.hour)&&+params.hour>=0&&+params.hour<=24?+params.hour:0
  let date=cloudDate(params.date),captures,forecast,hazards,controller,timeout,dead=false
  let eventId=typeof params.event==='string'?params.event:'',spot=typeof params.spot==='string'?params.spot:'w0_0',paint
  const chosen=()=>presets.findIndex(([,y,x])=>y===centre.lat&&x===centre.lon)
  const showGlobe=()=>{if(mobile())root.closest('#geoField')?.scrollIntoView({block:'start'})}
  const move=(point,zoom)=>api.fly({...centerOf(point),zoom})
  const isForecast=()=>layer==='wind'||layer==='rain'
  const $=key=>root.querySelector('[data-wx="'+key+'"]')
  root.innerHTML=`<section class="gs-stack wx">
    <div class="wx-tabs" role="group" aria-label="Vejrlag">${Object.entries(labels).map(([id,name])=>'<button type="button" data-wx-layer="'+id+'">'+name+'</button>').join('')}</div>
    <div data-wx="place" class="wx-place">
      <select class="gs-control" data-wx="preset" aria-label="Vælg vejrsted">${presets.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}<option value="-1" disabled>Valgt punkt</option></select>
      <button class="gs-action" data-wx="centre">Brug kortmidten</button>
    </div>
    <div data-wx="cloud" class="gs-stack">
      <label>Satellitdato i UTC<input data-wx="date" type="date" required min="2002-07-03" max="${cloudDate()}" value="${date}" class="gs-control"></label>
      <div class="wx-scale"><span>Skyfrit</span><i></i><span>Overskyet</span></div>
      <small>Hvide områder viser skydække. Mørk toning viser manglende data, fx i polarnatten.</small>
    </div>
    <p data-wx="status" role="status" class="gs-note"></p>
    <button class="gs-action" data-wx="retry" hidden>Hent igen</button>
    <div data-wx="forecast" class="gs-stack" hidden>
      <label><span data-wx="time"></span><input data-wx="hour" type="range" min="0" max="24" step="1" value="${hour}" aria-label="Prognosetime"></label>
      <div class="wx-legend" data-wx="legend"></div>
      <select class="gs-control" data-wx="spot" aria-label="Prognosepunkt på kortet"></select>
    </div>
    <div data-wx="detail" class="gs-panel" hidden></div>
    <div data-wx="events" class="gs-list wx-events" aria-label="Naturhændelser" hidden></div>
    <small data-wx="source"></small>
  </section>`
  function selectEvent(ev,fly){
    eventId=ev?.id||''
    const {items}=hazards
    $('detail').hidden=!ev
    if(ev){
      if(fly){move(ev,ev.path?.length>1?6:3);showGlobe()}
      const panel=root.closest('#geoContent')
      if(panel)panel.scrollTop=0
      $('detail').innerHTML=`<h3></h3><span></span><small></small><button class="gs-action" data-wx="event-forecast">Se vindprognose her</button>`
      $('detail').querySelector('h3').textContent=ev.title
      $('detail').querySelector('span').textContent=[ev.tag,utc(ev.at),Number.isFinite(ev.knots)?number(ev.knots)+' kn':''].filter(Boolean).join(' · ')
      $('detail').querySelector('small').innerHTML=link(ev.href,'Åbn kilden')+(ev.path?.length>1?' · Linjen forbinder tidligere observationer.':'')
    }
    for(const button of $('events').children)button.setAttribute('aria-pressed',String(button.dataset.wxEvent===eventId))
    api.badge('Naturhændelser · '+(ev?ev.tag+' · '+utc(ev.at):items.length+' poster'))
    api.plot({points:items.map(item=>({...item,selected:item.id===eventId,size:item.id===eventId?7:4,label:item.tag})),
      routes:ev?.path?.length>1?[{color:ev.color,width:2,path:ev.path}]:[],
      onPick:p=>selectEvent(items.find(e=>e.id===p.id),false)})
  }
  function displayEvents(){
    const {items,missing}=hazards
    const warn=missing.length?'Ingen forbindelse til '+missing.join(' og ')+'. ':''
    $('status').textContent=warn+(items.length?items.length+' registrerede hændelser. Tidspunkterne gælder seneste observation.':'Ingen poster at vise.')
    $('retry').hidden=!missing.length
    $('events').hidden=!items.length
    $('events').replaceChildren(...items.map(item=>{
      const button=document.createElement('button'),name=document.createElement('span'),tag=document.createElement('b')
      button.type='button';button.dataset.wxEvent=item.id
      name.textContent=item.title;tag.textContent=item.tag;tag.style.color=item.color
      button.append(name,tag);return button
    }))
    const ev=items.find(v=>v.id===eventId)
    if(eventId&&!ev)$('status').textContent+=' Den delte hændelse er ikke længere i udtrækket.'
    selectEvent(ev,false)
  }
  function displayCloud(){
    const v=fractionAt(captures.grid,centre.lon,centre.lat)
    $('status').textContent=(captures.partial?'Kun en del af satellitlaget kunne hentes. ':'')+(captures.unverified?'Dato fra forespørgsel; '+captures.unverified+' kortfelter uden læsbar svardato.':'')
    $('status').hidden=!captures.partial&&!captures.unverified
    $('retry').hidden=!captures.partial
    $('detail').hidden=false
    $('detail').innerHTML=`<small>${coordinates(centre)} · ${date}</small><div class="gs-number">${v>=0?v+' % skydække':'Ingen måling her'}</div><button class="gs-action" data-wx="wind">Se lokal vejrprognose</button>`
    api.badge('Skydække · Aqua MODIS · '+date)
    api.plot({paint,points:[{...centre,id:'cloud',color:'#94ffdd',label:v>=0?v+' %':'Ingen måling',size:4}]})
  }
  function displayForecast(){
    const data=forecast.map(p=>({...p,...p.hourly[hour]}))
    const p=data.find(point=>point.id===spot)||data.find(point=>point.id==='w0_0')
    spot=p.id
    const wind=layer==='wind',unit=wind?'m/s':'mm',at=utc(p.at)
    $('status').textContent=wind?'Pilene viser, hvor vinden blæser hen. Tryk på et punkt.':'Nedbør i timen frem til det valgte tidspunkt. Tryk på et punkt.'
    $('forecast').hidden=false
    $('time').textContent='Prognose · '+at+' · +'+hour+' t'
    $('hour').setAttribute('aria-valuetext',at)
    $('legend').innerHTML=thresholds[layer].map(([n,c],i)=>'<span><i style="background:'+c+'"></i>'+(wind||i!==0?'≥ ':'')+number(n)+'</span>').join('')+' '+unit
    $('spot').replaceChildren(...data.map(d=>{
      const option=document.createElement('option')
      option.value=d.id;option.textContent=coordinates(d)+' · '+reading(d[layer],unit)
      return option
    }))
    $('spot').value=spot
    $('detail').hidden=false
    const rows=[
      ['Temperatur',reading(p.temp,'°C')],['Skydække',reading(p.cloud,'%')],['Vind, 10 m',reading(p.wind,'m/s')],
      ['Vindstød',reading(p.gust,'m/s')],['Nedbør, 1 t',reading(p.rain,'mm')],['Vind fra',p.from===null?'Mangler':compass(p.from)+' · '+number(p.from)+'°']
    ]
    const unavailable=data.every(d=>d[layer]===null)
    if(unavailable)$('status').textContent='Kilden mangler '+labels[layer].toLowerCase()+' for dette tidspunkt.'
    const storm=p.code>=95?'Torden i prognosen':''
    $('detail').innerHTML=`<h3>${coordinates(p)}</h3><div class="wx-grid">${rows.map(([key,value])=>'<div><small>'+key+'</small><b>'+value+'</b></div>').join('')}</div>${storm?'<span class="gs-warn">'+storm+'</span>':''}`
    const points=data.filter(d=>d[layer]!==null).map(d=>({
      ...d,selected:d.id===spot,label:d.id===spot?reading(d[layer],unit):'',color:color(d[layer],layer),
      size:wind?4:Math.min(13,3+Math.sqrt(d.rain)*3)
    }))
    api.badge(labels[layer]+' · Prognose · '+at)
    api.plot({points,paint:wind?windPainter(points):null,onPick:p=>{spot=p.id;displayForecast()}})
  }
  async function load(fly=true){
    clearTimeout(timeout);controller?.abort()
    const active=new AbortController()
    controller=active;timeout=setTimeout(()=>active.abort(),19000)
    for(const b of root.querySelectorAll('[data-wx-layer]'))b.setAttribute('aria-pressed',String(b.dataset.wxLayer===layer))
    for(const k of ['events','forecast','retry','detail'])$(k).hidden=true
    $('cloud').hidden=layer!=='cloud'
    $('place').hidden=layer==='events'
    $('preset').value=String(chosen())
    $('source').innerHTML=credits[isForecast()?'forecast':layer]
    $('status').hidden=false
    $('status').textContent='Henter '+(layer==='cloud'?'skydække fra NASA…':layer==='events'?'hændelser fra NASA og USGS…':'prognose fra Open-Meteo…')
    api.plot({points:[]});api.badge(labels[layer]+' · Henter…')
    if(fly){
      if(layer==='events')move(api.view(),1)
      if(isForecast())move(centre,12)
      if(layer==='cloud')move(centre,1.15)
    }
    try{
      const data=await (layer==='cloud'?clouds(date,active.signal):layer==='events'?getHazards(active.signal):getForecast(centre,active.signal))
      if(dead||active!==controller)return
      if(layer==='cloud'){captures=data;paint=cloudPainter(captures.grid);displayCloud()}
      else if(layer==='events'){hazards=data;displayEvents()}
      else {forecast=data;displayForecast()}
    }catch(error){
      if(dead||active!==controller)return
      $('status').textContent=error.message?.startsWith('Kvote')?error.message:layer==='cloud'?'Ingen satellitdata for denne dato. Vælg evt. en tidligere dag.':'Kilden kunne ikke levere data. Prøv senere.'
      $('retry').hidden=false;api.badge(labels[layer]+' · Ingen data')
    }finally{if(active===controller)clearTimeout(timeout)}
  }
  function choose(key){
    const same=isForecast()&&(key==='wind'||key==='rain')
    if(layer!==key){
      const panel=root.closest('#geoContent')
      if(panel)panel.scrollTop=0
      layer=key;load(!same)
    }
  }
  function changePlace(point){
    centre=centerOf(point);spot='w0_0'
    if(layer==='cloud'&&captures?.day===date){
      $('preset').value=String(chosen());displayCloud();move(centre,1.5)
    }else load()
  }
  function click(e){
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.wxLayer)choose(b.dataset.wxLayer)
    if(b.dataset.wxEvent)selectEvent(hazards.items.find(p=>p.id===b.dataset.wxEvent),true)
    if(b.dataset.wx==='retry')load(false)
    if(b.dataset.wx==='centre')changePlace(api.view())
    if(b.dataset.wx==='wind')choose('wind')
    if(b.dataset.wx==='event-forecast'){
      const ev=hazards.items.find(p=>p.id===eventId)
      if(ev){centre=centerOf(ev);spot='w0_0';hour=0;$('hour').value='0';choose('wind')}
    }
  }
  root.addEventListener('click',click)
  $('preset').onchange=()=>{
    const preset=presets[+$('preset').value]
    if(preset)changePlace({lat:preset[1],lon:preset[2]})
  }
  $('spot').onchange=()=>{spot=$('spot').value;displayForecast()}
  $('hour').oninput=()=>{hour=+$('hour').value;if(forecast)displayForecast()}
  $('date').onchange=()=>{
    if(!$('date').reportValidity()||!$('date').value)return
    date=cloudDate($('date').value);load(false)
  }
  // With a shared camera the recipient keeps its original framing.
  load(!coordinate(+params.lat,+params.lon)&&layer!=='cloud')
  const cleanup=()=>{
    dead=true;controller?.abort();clearTimeout(timeout)
    root.removeEventListener('click',click)
    $('preset').onchange=$('spot').onchange=$('hour').oninput=$('date').onchange=null
  }
  cleanup.share=()=>({...centre,hour,layer,...layer==='cloud'?{date}:layer==='events'?{event:eventId}:{spot}})
  return cleanup
}
