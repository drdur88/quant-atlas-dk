import {setupGlobeDetail} from './globe-detail.mjs?v=800'
import {thinPoints,gridLines} from './globe-detail-model.mjs?v=800'
import {camera} from './globe-camera.mjs?v=802'
import {globeTools} from './globe-tools.mjs?v=751'
import {createMotion} from './globe-motion.mjs?v=730'
import {countryLookup,displayName} from './globe-locations.mjs?v=31'
import {mapSignal} from './insights.mjs'
import {geoOrthographic,geoPath,geoGraticule10,feature,mesh} from './globe-geo.mjs'
import {simplifyTopology,projectedPathCache} from './globe-render-geometry.mjs?v=754'

const rad=Math.PI/180
const palette={open:'#60f6c9',break:'#ffbf64',closed:'#b2c6db'}
const priority=['XCSE','XNYS','XLON','BVMF','XJSE','XBOM','XDFM','XTKS','XHKG','XASX','XSES','XMEX','XTSE','XSHG','XKRX','XNZE','XSAU']
import {createImagery} from './globe-imagery.mjs?v=739'
export function earth(canvas,select,countryInfo){
 const ctx=canvas.getContext('2d'),box=canvas.parentElement
 const projection=geoOrthographic().precision(.5),path=geoPath(projection,ctx)
 const cachedPath=projectedPathCache((item,out)=>geoPath(projection,out)(item))
 const grids={low:gridLines(30),medium:geoGraticule10(),high:gridLines(5)}
 let w,h,r,cx,cy,lon=-17,lat=29,zoom=1,land,borders,rows=[],routes=[],targets=[],focusId='',frame=0
 let overlay=null,previewLand,previewBorders
 let view='atlas',sphere,loading,visible=true,settle=0,moving=false,lookup=()=>''
 const motion=createMotion(canvas)
 const imagery=createImagery(box,schedule)
 const tip=box.querySelector('#earthTip')
 let shapes=new Map(),selected='',selectedPlace,pendingPlace
 const codes=new Map()
 const names=new Intl.DisplayNames('da',{type:'region',style:'short',fallback:'none'})
 function inspect(place){
   if(!visible)return
   // Named local gazetteer results already have an explicit country. Only
   // arbitrary coordinates require polygon lookup (which may be offline).
   const named=codes.get(place.code)||(/^[A-Z]{2}$/.test(place.code)&&names.of(place.code))
   if(!shapes.size&&!named){pendingPlace=place;return}
   pendingPlace=null
   const country=named||lookup(place.lon,place.lat)
   tip.hidden=true
   countryInfo(country?{...place,country}:null)
 }
 function stars(){
   const sky=box.querySelector('#starField')
   const W=box.clientWidth,H=box.clientHeight,dpr=Math.min(devicePixelRatio||1,2)
   sky.width=W*dpr;sky.height=H*dpr
   const c=sky.getContext('2d')
   c.scale(dpr,dpr)
   let state=42
   const rand=()=>((state=(state*16807)%2147483647)/2147483647)
   for(let i=0;i<W*H/1450;i++){
     const x=rand()*W,y=rand()*H,bright=rand()**3
     c.fillStyle='rgba(185,221,255,'+(.14+.55*bright)+')'
     c.beginPath();c.arc(x,y,.26+bright*.68,0,Math.PI*2);c.fill()
   }
 }
 canvas.addEventListener('pointerdown',()=>{tip.hidden=true})
 canvas.addEventListener('keydown',()=>{tip.hidden=true})
 box.querySelector('#globeSun').addEventListener('click',()=>imagery.archive(''))

 const tools=globeTools(canvas,{
   view:()=>nav.view,draw:schedule,country:(x,y)=>lookup(x,y),
   center:()=>nav.view,
   go:(p,z)=>nav.moveTo(p.lon,p.lat,z),stop:()=>nav.stop()
 })
 const nav=camera(canvas,{
   change(v){
     lon=v.lon;lat=v.lat;zoom=v.zoom
     moving=true;clearTimeout(settle)
     settle=setTimeout(()=>{moving=false;schedule()},110)
     schedule()
   },
   hover:tools.peek,leave:tools.leave,measuring:()=>tools.measuring,pin:tools.place,reveal:tools.reveal,
   select(id,clicked){
     if(!overlay)return select(id,clicked)
     const point=overlay.points?.find(p=>p.id===id)
     if(point)overlay.onPick?.(point)
   },inspect,hit,reset:()=>{focusId='';countryInfo(null)}
 })
 const detail=setupGlobeDetail(box,schedule,()=>({...nav.view,mode:view,satellite:imagery.dates}))
 function mode(value){
  view=value;tools.mode(value)
  if(view!=='earth')imagery.archive('')
  if(view==='earth'&&!sphere&&!loading){
   const status=document.querySelector('#earthStatus')
   status.textContent='Henter satellitbillede…'
   loading=import('./sphere.mjs?v=730').then(m=>m.createSphere(schedule)).then(draw=>{
    sphere=draw;status.textContent='Hold for at sætte en nål · Dobbeltklik for zoom';schedule()
   }).catch(()=>{status.textContent='Satellitbilledet er utilgængeligt. Viser Atlas.'}).finally(()=>loading=null)
  }
  schedule()
 }
 function schedule(){if(visible&&!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})}
 function size(){
   w=canvas.clientWidth;h=canvas.clientHeight
   if(!w||!h){motion.stop();return}
   const dpr=Math.min(2,devicePixelRatio||1)
   stars()
   canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)
   schedule()
 }
 function dot(x,y,r,color){
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()
 }
 function stroke(item,color,bold){
   ctx.beginPath();path(item);restroke(color,bold)
 }
 // Canvas retains its current path after stroke. Reuse identical projected
 // geometry for outline/halo passes; this does not change coordinates or style.
 function restroke(color,bold){ctx.strokeStyle=color;ctx.lineWidth=bold;ctx.stroke()}
 function strokeCached(item,saved,color,bold){
   if(!saved)return stroke(item,color,bold)
   ctx.strokeStyle=color;ctx.lineWidth=bold;ctx.stroke(saved)
 }
 function paint(){
   if(!visible||!w||!h)return
   cx=w*.5;cy=h*.49;r=Math.min(h*.467,w*.47)*zoom
   nav.setFrame(cx,cy,r/zoom)
   projection.translate([cx,cy]).scale(r).rotate([-lon,-lat,0])
   ctx.clearRect(0,0,w,h)
   const d=detail.resolve({zoom,width:w,height:h,moving})
   const aura=ctx.createRadialGradient(cx,cy,r*.96,cx,cy,r*1.24)
   aura.addColorStop(0,'#42b5ff54');aura.addColorStop(.33,'#2495de22');aura.addColorStop(1,'#2c92bc00')
   if(d.atmosphere){ctx.save();ctx.globalAlpha=d.atmosphere;dot(cx,cy,r*1.24,aura);ctx.restore()}
   const intel=view==='intel',now=Date.now()
   // Only during camera motion, and only at broad scales, use a simplified
   // derivative of the same coastline. The settled frame restores full detail.
   const preview=moving&&r<=1800&&previewLand&&previewBorders
   const drawLand=preview?previewLand:land,drawBorders=preview?previewBorders:borders
   const key=[cx,cy,r,lon,lat]
   const coast=(view!=='earth'||!sphere||tools.borders)?cachedPath(drawLand,key,moving):null
   const boundaries=tools.borders?cachedPath(drawBorders,key,moving):null
   if(view==='earth'&&sphere){
    sphere(ctx,w,h,cx,cy,r,lon,lat,tools.sunTime,moving,d.atmosphere)
    imagery.paint(ctx,{w,h,cx,cy,r,lon,lat,zoom,moving,solar:tools.sunTime!=null,tileMinZoom:d.settings.imagery==='high'?3:d.settings.imagery==='low'?15:5,showTiles:d.settings.imagery!=='off'})
    if(d.grid!=='off')stroke(grids[d.grid],d.grid==='high'?'#b7eeff60':d.grid==='low'?'#b7eeff24':'#b7eeff40',.75)
    if(tools.borders&&borders){
      strokeCached(drawLand,coast,'#bcf0ff8c',.85)
      strokeCached(drawBorders,boundaries,'#102134ab',2.1)
      if(boundaries)strokeCached(drawBorders,boundaries,'#d7f3ffdc',.9)
      else restroke('#d7f3ffdc',.9)
    }
   }else{
   const sea=ctx.createRadialGradient(cx-.32*r,cy-.5*r,0,cx,cy,r)
   sea.addColorStop(0,'#1c5275');sea.addColorStop(.78,'#0b2b47');sea.addColorStop(1,'#0c375a')
   dot(cx,cy,r,sea)
   if(d.grid!=='off')stroke(grids[d.grid],d.grid==='high'?'#95d0ec6b':d.grid==='low'?'#95d0ec14':'#95d0ec26',d.grid==='high'?1:.7)
   if(land){
     const fill=ctx.createLinearGradient(cx,cy-r,cx,cy+r)
     fill.addColorStop(0,'#62b2bf');fill.addColorStop(.46,'#318796');fill.addColorStop(1,'#154d66')
     ctx.beginPath();if(!coast)path(drawLand);ctx.fillStyle=intel?'#16405a':fill
     if(coast)ctx.fill(coast);else ctx.fill()
     ctx.strokeStyle=intel?'#5ea1cb99':'#7ed6d9a6';ctx.lineWidth=.75
     if(coast)ctx.stroke(coast);else ctx.stroke()
     if(tools.borders)strokeCached(drawBorders,boundaries,'#092b4694',.85)
   }
   const shade=ctx.createRadialGradient(cx-.32*r,cy-.38*r,.4*r,cx,cy,r)
   shade.addColorStop(0,'#0c234300');shade.addColorStop(.87,'#061a3291');shade.addColorStop(1,'#5db8ec35')
   dot(cx,cy,r,shade)
   }
   ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='#86d7fdaf';ctx.lineWidth=1.15;ctx.stroke()
   if(selected&&shapes.has(selected)){
     const feature=shapes.get(selected)
     ctx.beginPath();path(feature)
     ctx.fillStyle='#56e9c529';ctx.fill()
     restroke('#052b3bb0',3.3)
     restroke('#75ffe4',1.65)
   }
   if(overlay){
     if(overlay.paint){
       ctx.save()
       try{overlay.paint(ctx,{projection,w,h,cx,cy,r,lon,lat,zoom,moving})}finally{ctx.restore()}
     }
     for(const line of d.routes?(overlay.routes||[]):[]){
       if(!Array.isArray(line.path)||line.path.length<2)continue
       const route={type:'LineString',coordinates:line.path}
       const width=Math.max(1,Math.min(14,line.width||2))
       ctx.save();ctx.globalAlpha=d.routes;ctx.lineJoin='round';ctx.lineCap='round'
       if(line.dashed)ctx.setLineDash([6,7])
       stroke(route,'#031526bd',width+2.5)
       restroke(line.color||'#60f6c9',width)
       ctx.restore()
     }
   }else if(d.routes&&!overlay&&routes.length){
     ctx.save();ctx.globalAlpha=d.routes
     const lines={type:'MultiLineString',coordinates:routes}
     stroke(lines,'#032b47aa',4)
     restroke('#65d7ffcf',1.8)
     ctx.setLineDash([2,8]);restroke('#edffff',1.8)
     ctx.restore()
   }
   const measurementLines=tools.pathMode?tools.pathLines:null
   if(tools.pathMode?measurementLines.length>0:tools.pins.length===2){
     const path=tools.pathMode?{type:'MultiLineString',coordinates:measurementLines}:{type:'LineString',coordinates:tools.pins.map(a=>[a.lon,a.lat])}
     ctx.save()
     stroke(path,'#041624cf',4)
     ctx.setLineDash([6,4]);restroke('#ffe49e',2)
     ctx.restore()
   }
   let pts=[]
   const sinLat=Math.sin(lat*rad),cosLat=Math.cos(lat*rad)
   for(const point of (overlay?overlay.points||[]:rows)){
    if(!Number.isFinite(point.lon)||!Number.isFinite(point.lat))continue
    const latitude=point.lat*rad,delta=(point.lon-lon)*rad
    const sin=Math.sin(latitude),cos=Math.cos(latitude),forward=cos*Math.cos(delta)
    if(sin*sinLat+forward*cosLat<.015)continue
    // Same north-up orthographic projection as the D3 path, but without a
    // second trig rotation or allocating marker objects outside the viewport.
    const x=cx+r*cos*Math.sin(delta),y=cy-r*(sin*cosLat-forward*sinLat)
    if(x<0||y<0||x>w||y>h)continue
    const a=overlay?{...point,name:point.label||point.name,city:point.label||point.name,color:point.color||'#76f2d1'}:point
    const signal=a.newsPlace?{label:a.city,level:0}:overlay?{label:a.label||a.name||'',level:0}:a.rows?{label:a.city+' · '+Math.round(a.value),level:a.value/100}:intel?mapSignal(a,now):{label:a.city,level:0}
    const order=a.newsPlace?(a.newsPlace==='city'?-90:1):overlay?(a.selected||a.id===tools.hovered?-120:1):intel?10-9*signal.level:a.color?10:priority.indexOf(a.id)
    pts.push({a,x,y,...signal,order:overlay?order:a.id===focusId?-100:order<0?99:order,color:a.color||palette[a.state]})
   }
   pts.sort((a,b)=>a.order-b.order)
   const total=pts.length
   // Only count neighbours in ordinary display cells. Avoid conflating
   // publisher scopes, operational overlays or model scores with totals.
   const clusters=!overlay&&!intel&&!pts.some(p=>p.a.newsPlace||p.a.rows)?new Map():null
   pts=thinPoints(pts,d,p=>p.a.selected||p.a.id===focusId||p.a.id===tools.hovered,clusters)
   if(clusters)for(const [leader,count] of clusters){
     if(leader.label)leader.label+='  +'+count
   }
   targets=[]
   const used=[],compact=w<470,rails=window.innerWidth>550
   const full=box.classList.contains('enlarged')
   const blocked=rails&&!box.classList.contains('tools-folded')?(full?94:68):0
   ctx.font='550 '+(compact?12:13)+'px Inter, sans-serif';ctx.textBaseline='middle'
   for(const p of pts){
     if(!p.label||((p.a.kind==='plane'||p.a.kind==='ship')&&!p.a.selected&&p.a.id!==tools.hovered))continue
     if((p.order===99&&zoom<1.6&&!tools.pins.length&&d.labelLevel!=='high')||used.length>=d.cap||used.some(u=>Math.hypot(p.x-u.x,p.y-u.y)<d.labelGap))continue
     const tw=ctx.measureText(p.label).width+16,th=24
     const side=p.x<cx?-1:1
     for(const [dir,dy] of [[side,-23],[side,24],[-side,-26],[-side,28],[side,-52],[side,55]]){
       const edge=p.x+dir*(compact?19:32),left=edge-(dir<0?tw:0),top=p.y+dy-th/2
       if(left<3||left+tw>w-5||top<2||top+th>h-8||(rails&&(left<blocked||left+tw>w-blocked)&&Math.abs(top+th/2-h*.5)<158)||(top+th>h-24))continue
       if(full&&((!rails&&top<57)||(left+tw>w-203&&top<(rails?65:104))))continue
       if(used.some(q=>left<q.left+q.tw+4&&left+tw>q.left-4&&top<q.top+th+3&&top+th>q.top-3))continue
       if(pts.some(q=>q.x>left-4&&q.x<left+tw+4&&q.y>top-4&&q.y<top+th+4))continue
       ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(edge,p.y+dy);ctx.lineWidth=.9;ctx.strokeStyle=p.color+'bd';ctx.stroke()
       ctx.fillStyle='#081a2cdd';ctx.beginPath();ctx.roundRect(left,top,tw,th,5);ctx.fill()
       ctx.fillStyle=p.a.color||p.a.state==='open'?p.color:'#edf6ff';ctx.fillText(p.label,left+8,top+th/2+.5)
       used.push({...p,left,top,tw,th});break
     }
   }
   for(const p of [...pts].reverse()){
     const {x,y,a,color}=p
     if(overlay){
       const size=Math.max(2,Math.min(16,a.size||5))
       ctx.save()
       if(a.selected||a.id===tools.hovered){
         dot(x,y,size+8,'#122535ac')
         ctx.beginPath();ctx.arc(x,y,size+7,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.stroke()
       }
       if((a.kind==='plane'||a.kind==='ship')&&Number.isFinite(a.heading)){
         ctx.translate(x,y)
         if(Number.isFinite(a.heading))ctx.rotate(a.heading*rad)
         ctx.scale(size/10,size/10)
         ctx.beginPath()
         const icon=a.kind==='plane'?[[0,-12],[2,-9],[2,-3],[11,3],[11,5],[2,3],[1.5,8],[5,11],[5,12],[0,11],[-5,12],[-5,11],[-1.5,8],[-2,3],[-11,5],[-11,3],[-2,-3],[-2,-9]]:[[0,-11],[5,-4],[5,9],[-5,9],[-5,-4]]
         for(const pt of icon)ctx.lineTo(...pt)
         ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=2;ctx.strokeStyle='#032033';ctx.stroke();ctx.fillStyle=color;ctx.fill()
       }else{
         dot(x,y,size+4,color+'35')
         dot(x,y,size+1.5,'#06182c');dot(x,y,size,color)
       }
       ctx.restore()
       continue
     }
     if(a.newsPlace){
      const size=a.newsPlace==='city'?6:4.5
      dot(x,y,size+4,color+'35');dot(x,y,size+1.5,'#06182c');dot(x,y,size,color)
      if(a.newsPlace==='city'){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,size+5,0,Math.PI*2);ctx.stroke()}
     }else if(intel){
      const size=7+13*p.level
      dot(x,y,size,color+'22')
      ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.strokeStyle=color+'a6';ctx.lineWidth=1.2;ctx.stroke()
     }else if(a.color||a.state==='open'||a.id===focusId)dot(x,y,10,color+'45')
     dot(x,y,4.9,'#07192c');dot(x,y,3.4,color)
     if(a.id===focusId||a.id===tools.hovered){ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(x,y,11,0,2*Math.PI);ctx.stroke()}
   }
   // A selected place is a navigation anchor, never an observation. Keep its
   // locator separate from layer markers, counts, hit targets and data exports.
   if(selectedPlace){
     const phi=selectedPlace.lat*rad,delta=(selectedPlace.lon-lon)*rad
     if(Math.sin(phi)*sinLat+Math.cos(phi)*cosLat*Math.cos(delta)>.015){
       const [x,y]=projection([selectedPlace.lon,selectedPlace.lat])
       ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2)
       for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
         ctx.moveTo(x+dx*10,y+dy*10);ctx.lineTo(x+dx*18,y+dy*18)
       }
       restroke('#041621e6',4);restroke('#edffff',1.8)
     }
   }
   for(const [index,pin] of tools.pins.entries()){
     const d=Math.sin(pin.lat*rad)*Math.sin(lat*rad)+Math.cos(pin.lat*rad)*Math.cos(lat*rad)*Math.cos((pin.lon-lon)*rad)
     if(d<=0)continue
     const [x,y]=projection([pin.lon,pin.lat])
     const color=index?'#ffcf7e':'#72f1cf'
     ctx.save()
     ctx.lineWidth=2;ctx.strokeStyle=color
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-16);ctx.stroke()
     dot(x,y,4.5,'#04192a');dot(x,y,2.7,color)
     dot(x,y-23,12.5,'#04192a');dot(x,y-23,10.5,color)
     ctx.font='bold 12px Inter, sans-serif';ctx.textAlign='center'
     ctx.fillStyle='#061d2d';ctx.fillText(tools.pathMode?String(index+1):index?'B':'A',x,y-22.5)
     ctx.restore()
   }
   targets=[...used,...pts]
   detail.update({radius:r,width:w,shown:pts.length,total,labels:used.length,preview:!!preview})
   if(overlay||!d.motion){motion.stop();return}
   motion.update({points:pts,labels:used,routes:d.routes?routes:[],projection,lon,lat,r,cx,cy,w,h,focusId:tools.hovered||focusId,enabled:visible,level:d.motionLevel})
 }
 function hit({x,y},touch=false){
   const label=targets.find(t=>x>=t.left&&x<t.left+t.tw&&y>=t.top&&y<t.top+t.th)
   if(label)return label
   let radius=touch?18:11,nearest
   for(const p of targets){
     const d=Math.hypot(p.x-x,p.y-y)
     if(d<radius){nearest=p;radius=d}
   }
   return nearest
 }
 const expand=document.querySelector('#expandEarth')
 function toggle(){
   nav.cancel()
   const expanded=box.classList.toggle('enlarged')
   if(expanded&&!document.querySelector('#geoList').hidden)document.querySelector('#togglePlaces').click()
   tools.expand(expanded)
   document.body.classList.toggle('earth-expanded',expanded)
   expand.title=expanded?'Luk stort kort':'Forstør kort';expand.setAttribute('aria-label',expand.title)
   expand.innerHTML=expanded?'×':expandIcon
   expand.setAttribute('aria-pressed',String(expanded))
   if(expanded){box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Jordkloden i fuld skærm')}
   else{box.removeAttribute('role');box.removeAttribute('aria-modal');box.removeAttribute('aria-label')}
   if(expanded)canvas.focus({preventScroll:true})
   else if(box.contains(document.activeElement))expand.focus({preventScroll:true})
 }
 const expandIcon=expand.innerHTML
 expand.onclick=toggle
 box.addEventListener('keydown',e=>{
   if(e.key!=='Tab'||!box.classList.contains('enlarged'))return
   const els=[...box.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(a=>a.getClientRects().length&&!a.disabled&&a.tabIndex>=0&&!a.closest('[inert]')&&getComputedStyle(a).visibility!=='hidden')
   if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1).focus()}
   else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0].focus()}
 })
 document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Escape'&&box.classList.contains('enlarged')&&!document.querySelector('dialog[open]'))toggle()})
 new ResizeObserver(size).observe(canvas)
 size()
 fetch('./world-50m.json').then(r=>r.json()).then(map=>{
   land=feature(map,map.objects.land);borders=mesh(map,map.objects.countries,(a,b)=>a!==b)
   const regions=feature(map,map.objects.countries)
   lookup=countryLookup(regions)
   for(const f of regions.features){
     const label=displayName(f,names)
     shapes.set(label,f)
     if(/^\d{1,3}$/.test(f.id))codes.set(new Intl.Locale('und-'+String(f.id).padStart(3,'0')).region,label)
   }
   if(pendingPlace){inspect(pendingPlace);pendingPlace=null}
   schedule()
   const preparePreview=()=>{
     const simplified=simplifyTopology(map)
     previewLand=feature(simplified,simplified.objects.land)
     previewBorders=mesh(simplified,simplified.objects.countries,(a,b)=>a!==b)
   }
   if('requestIdleCallback' in window)requestIdleCallback(preparePreview,{timeout:1800})
   else setTimeout(preparePreview,200)
 }).catch(()=>{canvas.setAttribute('aria-label','Kortet kunne ikke hentes. Se punkterne i listen.')})
 return {
   mode,inspect,
   plot(value){overlay=value;targets=[];schedule()},
   get view(){return nav.view},
   fly({lon,lat,zoom}){focusId='';nav.moveTo(lon,lat,zoom)},
   outline(name,place){
     selected=name;selectedPlace=place
     if(place)focusId=place.id||''
     schedule()
   },
   get satellite(){return imagery.dates},
   get detail(){return detail.settings()},
   setDetail:detail.set,
   archive:imagery.archive,
   update(items,lines=[]){rows=items;routes=lines;schedule()},
   focus(a,move=true){
     if(selectedPlace)countryInfo(null)
     focusId=a.id
     if(move)nav.moveTo(a.lon,a.lat,Math.max(zoom,1.55))
     else schedule()
   },
   holdView(){nav.hold();schedule()},
   setHome(lon,lat,zoom=1,options){
     if(options?.recenter)focusId=''
     nav.setHome(lon,lat,zoom,options)
     schedule()
   },
   resume(){visible=true;schedule()},
   close(){
     visible=false;pendingPlace=null;imagery.archive('');imagery.cancel()
     nav.cancel();motion.stop()
     if(box.classList.contains('enlarged'))toggle()
   }
 }
}
