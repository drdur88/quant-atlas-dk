import {deltaText} from './insights.mjs'
import {sphericalArea} from './globe-area.mjs?v=751'

const $=s=>document.querySelector(s)
const rad=Math.PI/180
const clock=new Intl.DateTimeFormat('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const fmt=n=>n.toLocaleString('da-DK',{maximumFractionDigits:2})
const coord=p=>fmt(Math.abs(p.lat))+'° '+(p.lat<0?'S':'N')+' · '+fmt(Math.abs(p.lon))+'° '+(p.lon<0?'V':'Ø')
const regionalTime=a=>new Intl.DateTimeFormat('da-DK',{hour:'2-digit',minute:'2-digit',timeZone:a.zone}).format(new Date())
const name=a=>a.state?a.city+' · '+a.id:a.name||a.city
export const MAX_PATH_POINTS=12
const earthRadius=6371.0088
export function distance(a,b) {
  const x=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2
  return 2*earthRadius * Math.asin(Math.sqrt(Math.min(1,Math.max(0,x))))
}
// A bounded, user-picked geometric polyline, not a road or travel route.
// Near an antipode (within 1 m of half a circumference), drawing is omitted
// because the short-arc direction is numerically sensitive.
export function measurePath(points){
  if(!Array.isArray(points)||points.length>MAX_PATH_POINTS||!points.every(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180))return null
  const segments=points.slice(1).map((b,i)=>{
    const a=points[i],km=distance(a,b)
    return {from:i+1,to:i+2,km,ambiguous:Math.PI*earthRadius-km<.001}
  })
  return {segments,total:segments.reduce((sum,s)=>sum+s.km,0)}
}
export function pathLines(points){
  const result=measurePath(points)
  return result?result.segments.filter(s=>!s.ambiguous).map(s=>[points[s.from-1],points[s.to-1]].map(p=>[p.lon,p.lat])):[]
}
// The sum of the two unit vectors bisects the short arc across the date line too.
export function pairView(a,b) {
  const x=Math.cos(a.lat*rad)*Math.cos(a.lon*rad)+Math.cos(b.lat*rad)*Math.cos(b.lon*rad)
  const y=Math.cos(a.lat*rad)*Math.sin(a.lon*rad)+Math.cos(b.lat*rad)*Math.sin(b.lon*rad)
  const z=Math.sin(a.lat*rad)+Math.sin(b.lat*rad)
  const norm=Math.hypot(x,y,z)
  if(norm<1e-8)return {lon:a.lon+90,lat:0,zoom:1}
  const span=Math.sqrt(Math.max(0,1-(norm/2)**2))
  return {lon:Math.atan2(y,x)/rad,lat:Math.atan2(z,Math.hypot(x,y))/rad,
    zoom:Math.max(1,Math.min(96,.6/Math.max(.05,span)))}
}
function metric(a){
  if(a.state)return ({open:'Åben',break:'Pause',closed:'Lukket'})[a.state]+' · '+regionalTime(a)+' lokalt'
  if(a.stories)return a.value+(a.value===1?' omtale':' omtaler')+' · 72 timer'
  if(a.detail)return a.detail
  if(!Number.isFinite(a.value))return ''
  return fmt(a.value)+' '+a.unit+' · '+deltaText(a)
}

export function globeTools(canvas,geo) {
  const box=canvas.parentElement, hover=$('#globeHover'), coords=$('#globeCoords')
  const dock=$('#globeDock'), panel=$('#pinPanel'), measure=$('#pinMeasure')
  const sun=$('#globeSun'), daylight=$('#sunPanel'), slider=$('#sunShift')
  const borders=$('#globeBorders')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let pins=[],measuring=false,hovered='',activeRow,shift=0,light=false,activeMode='atlas'
  let pathMode=false,pathAdding=false,path=[],pathInitialized=false,areaMode=false,closedArea=null
  const currentPins=()=>pathMode?path:pins
  const approx=km=>fmt(Math.round(km*10)/10)
  const areaText=a=>a.km2<1?fmt(Math.round(a.km2*1e6))+' m²':approx(a.km2)+' km²'
  const areaErrors={points:'Vælg mindst tre punkter.',duplicate:'To punkter er ens eller højst 1 meter fra hinanden.',extent:'Området er for stort eller går nær modpunkter. Brug et mindre område.',flat:'Punkterne danner en flad, næsten flad eller for lille polygon. Fjern et punkt og vælg et nyt.',intersection:'Siderne krydser eller berører hinanden. Vælg punkterne langs kanten.'}
  const pathSummary=()=>path.length>1?'ca. '+approx(measurePath(path).total)+' km':'0 km'
  const lines={earth:false,atlas:true,intel:true}
  const toggle=$('#dockToggle')
  function syncDock(collapsed=dock.classList.contains('collapsed')){
    const full=box.classList.contains('enlarged')
    toggle.hidden=!full||(panel.hidden&&daylight.hidden)
    collapsed=collapsed&&!toggle.hidden
    dock.classList.toggle('collapsed',collapsed)
    toggle.setAttribute('aria-expanded',String(!collapsed))
    toggle.textContent=collapsed?(pathMode?(pathAdding?'Næste punkt · '+pathSummary():closedArea?(closedArea.valid?'Areal ca. '+areaText(closedArea):'Areal ikke beregnet'):'Vis strækning · '+pathSummary()):measuring?'Vælg slutpunkt B':pins.length===2?$('#pinInfo').textContent:'Vis panel'):'Skjul panel'
  }
  toggle.onclick=()=>syncDock(!dock.classList.contains('collapsed'))
  function reveal(){
    // Keep the map usable while collecting several points; the summary is
    // still visible on the dock toggle in the expanded view.
    if(pathMode&&pathAdding){if(box.classList.contains('enlarged'))syncDock(true);return}
    syncDock(false)
    if(!panel.hidden){
      dock.scrollTop=0
      if(!box.classList.contains('enlarged')){
        panel.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'})
      }
    }
  }
  function showCoords(point){
    const place=point?geo.country(point.lon,point.lat):''
    coords.textContent=point?(place?place+'   ':'')+coord(point):''
  }
  function mark(id){
    if(hovered===id)return
    hovered=id
    activeRow?.classList.remove('geoHighlight')
    activeRow=id?document.querySelector('[data-venue="'+CSS.escape(id)+'"],[data-globe-id="'+CSS.escape(id)+'"]'):null
    activeRow?.classList.add('geoHighlight')
    geo.draw()
  }
  function leave(){
    hover.hidden=true
    mark('')
    showCoords(null)
  }
  function peek(p,a,location){
    showCoords(a||location)
    mark(a?.id||'')
    if(!a){hover.hidden=true;return}
    hover.firstElementChild.textContent=name(a)
    hover.lastElementChild.textContent=metric(a)
    hover.hidden=false
    const width=hover.offsetWidth,height=hover.offsetHeight
    const x=canvas.offsetLeft+p.x,y=canvas.offsetTop+p.y
    hover.style.left=Math.max(5,Math.min(box.clientWidth-width-5,x+width+22<box.clientWidth?x+16:x-width-16))+'px'
    hover.style.top=Math.max(4,y-height-15<canvas.offsetTop?y+18:y-height-15)+'px'
  }
  for(const list of [$('#venueRows'),$('#layerList')]){
    const highlight=e=>{
      const b=e.target.closest('[data-venue],[data-globe-id]')
      if(b)mark(b.dataset.venue||b.dataset.globeId)
    }
    list.addEventListener('pointerover',highlight)
    list.addEventListener('focusin',highlight)
    list.addEventListener('focusout',leave)
    list.addEventListener('pointerleave',leave)
  }

  function visit(point,zoom){
    geo.go(point,zoom)
    if(box.classList.contains('enlarged'))syncDock(true)
    else canvas.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'})
    canvas.focus({preventScroll:true})
  }
  $('#pinFit').onclick=()=>{
    if(pins.length!==2)return
    const center=pairView(...pins)
    visit(center,center.zoom)
  }
  function renderPins() {
    const shown=currentPins(),result=pathMode?measurePath(path):null,area=closedArea=pathMode&&areaMode?sphericalArea(path):null
    panel.hidden=!pathMode&&!pins.length
    panel.dataset.mode=pathMode?'path':'pair'
    box.classList.toggle('measuring',pathMode?pathAdding:measuring)
    $('#globePin span').textContent=pathMode?'Tilføj punkt':measuring?'Slutpunkt':'Fastgør'
    $('#globePin').title=pathMode?'Tilføj kortets midtpunkt til strækningen (P)':measuring?'Brug midten som slutpunkt (P)':'Fastgør kortets midtpunkt (P)'
    $('#globePin').setAttribute('aria-label',$('#globePin').title)
    $('#globePin').disabled=pathMode&&path.length>=MAX_PATH_POINTS
    $('#pathListHint').hidden=!pathMode||path.length<=2
    const list=$('#pinList')
    if(pathMode){list.setAttribute('role','group');list.setAttribute('aria-label','Punkter og delstrækninger')}else{list.removeAttribute('role');list.removeAttribute('aria-label')}
    list.replaceChildren()
    shown.forEach((point,i)=>{
      const button=document.createElement('button'), key=document.createElement('b'), label=document.createElement('span')
      const detail=document.createElement('small')
      key.textContent=pathMode?String(i+1):i?'B':'A'
      label.textContent=point.label
      detail.textContent=coord(point)
      if(pathMode&&i){const segment=result.segments[i-1];const line=document.createElement('span');line.className='pathSegment';line.textContent=segment.from+' → '+segment.to+' · ca. '+approx(segment.km)+' km'+(segment.ambiguous?' · bue ikke vist':'');detail.append(line)}
      button.title='Centrér på '+point.label
      button.append(key,label,detail)
      button.onclick=()=>visit(point,Math.max(geo.view().zoom,2.4))
      list.append(button)
    })
    $('#pinFit').hidden=pathMode||pins.length!==2||measuring
    $('#pinPairTools').hidden=pathMode
    $('#pinPathTools').hidden=!pathMode
    $('#pinPath').textContent=pathInitialized?'Vis strækning':'Mål strækning'
    $('#pathAdd').textContent=pathAdding?'Færdig':'Tilføj punkt'
    $('#pathAdd').setAttribute('aria-pressed',String(pathAdding))
    $('#pathAdd').disabled=path.length>=MAX_PATH_POINTS
    $('#pathUndo').disabled=!path.length
    $('#pathReset').disabled=!path.length
    $('#pathArea').hidden=pathAdding||path.length<3
    $('#pathArea').setAttribute('aria-pressed',String(areaMode))
    $('#pathArea').textContent=areaMode?'Åbn strækning':'Luk polygon · mål areal'
    measure.textContent=measuring?'Annullér':pins.length===2?'Nyt slutpunkt':'Mål afstand'
    measure.setAttribute('aria-pressed',String(measuring))
    $('#pinClear').textContent=pins.length>1?'Fjern nåle':'Fjern nål'
    $('#pinInfo').textContent=pathMode?('Storcirkelstrækning · '+pathSummary()+' · '+result.segments.length+' delstrækninger. '+(path.length>=MAX_PATH_POINTS?'Maks. '+MAX_PATH_POINTS+' punkter. ':pathAdding?'Vælg næste punkt eller tryk P. ':'Tilføj flere punkter eller afslut. ')+(result.segments.some(s=>s.ambiguous)?'Bue udeladt nær modpunkter. ':'')+'Kuglemodel, ikke vej, sejlrute eller terræn.'+(area?(area.valid?' Lukket polygon · ca. '+areaText(area)+' · lukning '+path.length+' → 1 ca. '+approx(distance(path.at(-1),path[0]))+' km · omkreds ca. '+approx(area.perimeter)+' km. Kuglemodel, ikke landmåling eller terræn.':' Areal ikke beregnet: '+areaErrors[area.reason]):path.length>=3&&!pathAdding?' Vælg areal for at lukke polygonen.':'')):measuring?'Vælg slutpunkt B på globussen eller fra en stedprofil.':
      pins.length===2?'Storcirkelafstand · ca. '+fmt(Math.round(distance(...pins)*10)/10)+' km':
      pins.length?'Vælg nålen for at vende tilbage.':''
    syncDock(false)
    if(pathMode&&pathAdding)list.scrollLeft=list.scrollWidth
    geo.draw()
  }
  function place(a){
    if(!a||![a.lon,a.lat].every(Number.isFinite)||Math.abs(a.lon)>180||Math.abs(a.lat)>90)return
    const pin={lon:a.lon,lat:a.lat,label:name(a)||geo.country(a.lon,a.lat)||'Kortpunkt'}
    if(pathMode){
      if(path.length>=MAX_PATH_POINTS)return
      areaMode=false
      path=[...path,pin]
      if(path.length>=MAX_PATH_POINTS)pathAdding=false
    }else if(measuring){
      pins=[pins[0],pin]
      measuring=false
    }else{
      pins=[pin]
    }
    leave()
    geo.stop()
    renderPins()
  }
  $('#globePin').onclick=()=>{place(geo.center());reveal()}
  measure.onclick=()=>{
    measuring=!measuring
    renderPins()
    if(measuring){
      if(box.classList.contains('enlarged'))syncDock(true)
      else canvas.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'})
      canvas.focus({preventScroll:true})
    }
  }
  function addOnMap(){
    if(box.classList.contains('enlarged'))syncDock(true)
    else canvas.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'})
    canvas.focus({preventScroll:true})
  }
  $('#pinPath').onclick=()=>{
    measuring=false;pathMode=true
    if(!pathInitialized){path=[...pins];pathInitialized=true;pathAdding=true}
    else pathAdding=false
    renderPins()
    if(pathAdding)addOnMap()
    else (path.length>=MAX_PATH_POINTS?$('#pathUndo'):$('#pathAdd')).focus({preventScroll:true})
  }
  $('#pathAdd').onclick=()=>{
    if(path.length>=MAX_PATH_POINTS)return
    pathAdding=!pathAdding;if(pathAdding)areaMode=false;renderPins()
    if(pathAdding)addOnMap()
  }
  $('#pathArea').onclick=()=>{
    if(path.length<3||pathAdding)return
    areaMode=!areaMode
    renderPins()
    // The result adds text above this button. Preserve the active control in
    // the short fullscreen dock rather than leaving its focus below the fold.
    if(box.classList.contains('enlarged'))$('#pathArea').scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  }
  $('#pathUndo').onclick=()=>{path=path.slice(0,-1);if(path.length<3)areaMode=false;renderPins();if(!path.length)$('#pathAdd').focus({preventScroll:true})}
  $('#pathReset').onclick=()=>{path=[];pathAdding=true;areaMode=false;renderPins();addOnMap()}
  $('#pathBack').onclick=()=>{pathMode=false;pathAdding=false;renderPins();$('#pinPath').focus({preventScroll:true})}
  $('#pinClear').onclick=()=>{
    measuring=false;pins=[]
    renderPins()
    canvas.focus({preventScroll:true})
  }
  window.addEventListener('atlas:pin',e=>{
    place(e.detail)
    geo.go(e.detail,Math.max(1.55,geo.view().zoom))
    syncDock(pathMode&&pathAdding)
    dock.scrollTop=0
    if(!box.classList.contains('enlarged')&&!(pathMode&&pathAdding)){
      const top=box.getBoundingClientRect().top
      const extra=Math.max(0,(innerHeight-box.offsetHeight-dock.offsetHeight)/2)
      window.scrollBy({top:top-extra,behavior:reduce.matches?'instant':'smooth'})
    }
    canvas.focus({preventScroll:true})
  })
  function cancelMeasure(e){
    if(e.key==='Escape'&&(pathMode?pathAdding:measuring)&&!e.defaultPrevented){
      e.preventDefault();if(pathMode)pathAdding=false;else measuring=false;renderPins()
    }
  }
  box.addEventListener('keydown',cancelMeasure)
  dock.addEventListener('keydown',cancelMeasure)
  function renderSun() {
    const active=light&&activeMode==='earth'
    sun.setAttribute('aria-pressed',String(active))
    daylight.hidden=!active
    syncDock()
    shift=Number(slider.value)
    const offset=shift?(shift>0?' +':' ')+fmt(shift)+' t.':' nu'
    const text=clock.format(Date.now()+shift*3600000)+' ·'+offset
    $('#sunClock').textContent=text
    slider.setAttribute('aria-valuetext',text)
    geo.draw()
  }
  sun.onclick=()=>{
    if(activeMode!=='earth'){light=true;$('#viewModes [data-view="earth"]').click()}
    else light=!light
    renderSun()
    if(light){
      syncDock(false)
      if(box.classList.contains('enlarged'))dock.scrollTop=dock.scrollHeight
      else daylight.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'})
    }
  }
  slider.oninput=renderSun
  $('#sunNow').onclick=()=>{slider.value='0';renderSun()}
  setInterval(()=>{if(!daylight.hidden&&!document.hidden&&box.clientWidth)renderSun()},60000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!daylight.hidden)renderSun()})
  borders.onclick=()=>{
    lines[activeMode]=!lines[activeMode]
    borders.setAttribute('aria-pressed',String(lines[activeMode]))
    geo.draw()
  }
  return {
    place,peek,leave,reveal,
    get measuring(){return pathMode?pathAdding:measuring},
    get pins(){return currentPins()},
    get pathMode(){return pathMode},
    get pathLines(){return pathMode?[...pathLines(path),...(closedArea?.valid?pathLines([path.at(-1),path[0]]):[])]:[]},
    get hovered(){return hovered},
    get sunTime(){return light&&activeMode==='earth'?Date.now()+shift*3600000:null},
    get borders(){return lines[activeMode]},
    mode(v){
      activeMode=v
      borders.setAttribute('aria-pressed',String(lines[v]))
      renderSun()
    },
    expand(full){
      if(full)box.append(dock)
      else box.after(dock)
      syncDock(false)
    }
  }
}
