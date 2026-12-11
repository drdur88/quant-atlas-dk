import {deltaText} from './insights.mjs'

const $=s=>document.querySelector(s)
const rad=Math.PI/180
const clock=new Intl.DateTimeFormat('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const fmt=n=>n.toLocaleString('da-DK',{maximumFractionDigits:2})
const coord=p=>fmt(Math.abs(p.lat))+'° '+(p.lat<0?'S':'N')+' · '+fmt(Math.abs(p.lon))+'° '+(p.lon<0?'V':'Ø')
const regionalTime=a=>new Intl.DateTimeFormat('da-DK',{hour:'2-digit',minute:'2-digit',timeZone:a.zone}).format(new Date())
const name=a=>a.state?a.city+' · '+a.id:a.name||a.city
export function distance(a,b) {
  const x=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2
  return 12742.0176 * Math.asin(Math.sqrt(Math.min(1,Math.max(0,x))))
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
    zoom:Math.max(1,Math.min(12,.6/Math.max(.05,span)))}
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
  const lines={earth:false,atlas:true,intel:true}
  const toggle=$('#dockToggle')
  function syncDock(collapsed=dock.classList.contains('collapsed')){
    const full=box.classList.contains('enlarged')
    toggle.hidden=!full||(panel.hidden&&daylight.hidden)
    collapsed=collapsed&&!toggle.hidden
    dock.classList.toggle('collapsed',collapsed)
    toggle.setAttribute('aria-expanded',String(!collapsed))
    toggle.textContent=collapsed?(measuring?'Vælg slutpunkt B':pins.length===2?$('#pinInfo').textContent:'Vis panel'):'Skjul panel'
  }
  toggle.onclick=()=>syncDock(!dock.classList.contains('collapsed'))
  function reveal(){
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
    panel.hidden=!pins.length
    box.classList.toggle('measuring',measuring)
    $('#globePin span').textContent=measuring?'Slutpunkt':'Fastgør'
    $('#globePin').title=measuring?'Brug midten som slutpunkt (P)':'Fastgør kortets midtpunkt (P)'
    $('#globePin').setAttribute('aria-label',$('#globePin').title)
    const list=$('#pinList')
    list.replaceChildren()
    pins.forEach((point,i)=>{
      const button=document.createElement('button'), key=document.createElement('b'), label=document.createElement('span')
      const detail=document.createElement('small')
      key.textContent=i?'B':'A'
      label.textContent=point.label
      detail.textContent=coord(point)
      button.title='Centrér på '+point.label
      button.append(key,label,detail)
      button.onclick=()=>visit(point,Math.max(geo.view().zoom,2.4))
      list.append(button)
    })
    $('#pinFit').hidden=pins.length!==2||measuring
    measure.textContent=measuring?'Annullér':pins.length===2?'Nyt slutpunkt':'Mål afstand'
    measure.setAttribute('aria-pressed',String(measuring))
    $('#pinClear').textContent=pins.length>1?'Fjern nåle':'Fjern nål'
    $('#pinInfo').textContent=measuring?'Vælg slutpunkt B på globussen eller fra en stedprofil.':
      pins.length===2?'Storcirkelafstand · ca. '+fmt(Math.round(distance(...pins)*10)/10)+' km':
      pins.length?'Vælg nålen for at vende tilbage.':''
    syncDock(false)
    geo.draw()
  }
  function place(a){
    if(!a||![a.lon,a.lat].every(Number.isFinite))return
    const pin={lon:a.lon,lat:a.lat,label:name(a)||geo.country(a.lon,a.lat)||'Kortpunkt'}
    if(measuring){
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
  $('#pinClear').onclick=()=>{
    measuring=false;pins=[]
    renderPins()
    canvas.focus({preventScroll:true})
  }
  window.addEventListener('atlas:pin',e=>{
    place(e.detail)
    geo.go(e.detail,Math.max(1.55,geo.view().zoom))
    syncDock(false)
    dock.scrollTop=0
    if(!box.classList.contains('enlarged')){
      const top=box.getBoundingClientRect().top
      const extra=Math.max(0,(innerHeight-box.offsetHeight-dock.offsetHeight)/2)
      window.scrollBy({top:top-extra,behavior:reduce.matches?'instant':'smooth'})
    }
    canvas.focus({preventScroll:true})
  })
  function cancelMeasure(e){
    if(e.key==='Escape'&&measuring&&!e.defaultPrevented){
      e.preventDefault();measuring=false;renderPins()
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
    get measuring(){return measuring},
    get pins(){return pins},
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
