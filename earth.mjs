import {mapSignal} from './insights.mjs'
import {geoOrthographic,geoPath,geoGraticule10,feature,mesh} from './globe-geo.mjs'

const rad=Math.PI/180
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const palette={open:'#60f6c9',break:'#ffbf64',closed:'#b2c6db'}
const priority=['XCSE','XNYS','XLON','BVMF','XJSE','XBOM','XDFM','XTKS','XHKG','XASX','XSES','XMEX','XTSE','XSHG','XKRX','XNZE','XSAU']
export function earth(canvas,select){
 const ctx=canvas.getContext('2d'),box=canvas.parentElement
 const projection=geoOrthographic().precision(.5),path=geoPath(projection,ctx)
 const graticule=geoGraticule10()
 let w,h,r,cx,cy,lon=-17,lat=29,zoom=1,land,borders,rows=[],routes=[],targets=[],drag,focusId='',frame=0,anim=0
 let view='atlas',sphere,loading
 function mode(value){
  view=value
  if(view==='earth'&&!sphere&&!loading){
   const status=document.querySelector('#earthStatus')
   status.textContent='Henter satellitbillede…'
   loading=import('./sphere.mjs').then(m=>m.createSphere()).then(draw=>{
    sphere=draw;status.textContent='Vælg et punkt for at se stedet i 3D';schedule()
   }).catch(()=>{status.textContent='Satellitbilledet er utilgængeligt. Viser Atlas.'}).finally(()=>loading=null)
  }
  schedule()
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})}
 function size(){
   w=canvas.clientWidth;h=canvas.clientHeight
   if(!w||!h)return
   const dpr=Math.min(2,devicePixelRatio||1)
   canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)
   schedule()
 }
 function dot(x,y,r,color){
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()
 }
 function stroke(item,color,bold){
   ctx.beginPath();path(item);ctx.strokeStyle=color;ctx.lineWidth=bold;ctx.stroke()
 }
 function paint(){
   if(!w||!h)return
   cx=w*.5;cy=h*.49;r=Math.min(h*.458,w*.433)*zoom
   projection.translate([cx,cy]).scale(r).rotate([-lon,-lat,0])
   ctx.clearRect(0,0,w,h)
   const aura=ctx.createRadialGradient(cx,cy,r*.96,cx,cy,r*1.24)
   aura.addColorStop(0,'#42b5ff54');aura.addColorStop(.33,'#2495de22');aura.addColorStop(1,'#2c92bc00')
   dot(cx,cy,r*1.24,aura)
   const intel=view==='intel',now=Date.now()
   if(view==='earth'&&sphere){
    sphere(ctx,w,h,cx,cy,r,lon,lat)
   }else{
   const sea=ctx.createRadialGradient(cx-.32*r,cy-.5*r,0,cx,cy,r)
   sea.addColorStop(0,'#1c5275');sea.addColorStop(.78,'#0b2b47');sea.addColorStop(1,'#0c375a')
   dot(cx,cy,r,sea)
   stroke(graticule,'#95d0ec26',.7)
   if(land){
     const fill=ctx.createLinearGradient(cx,cy-r,cx,cy+r)
     fill.addColorStop(0,'#62b2bf');fill.addColorStop(.46,'#318796');fill.addColorStop(1,'#154d66')
     ctx.beginPath();path(land);ctx.fillStyle=intel?'#16405a':fill;ctx.fill()
     ctx.strokeStyle=intel?'#5ea1cb99':'#7ed6d9a6';ctx.lineWidth=.75;ctx.stroke()
     stroke(borders,'#092b467d',.75)
   }
   const shade=ctx.createRadialGradient(cx-.32*r,cy-.38*r,.4*r,cx,cy,r)
   shade.addColorStop(0,'#0c234300');shade.addColorStop(.87,'#061a3291');shade.addColorStop(1,'#5db8ec35')
   dot(cx,cy,r,shade)
   }
   ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='#86d7fdaf';ctx.lineWidth=1.15;ctx.stroke()
   if(routes.length){
     ctx.save()
     const lines={type:'MultiLineString',coordinates:routes}
     stroke(lines,'#032b47aa',4)
     stroke(lines,'#65d7ffcf',1.8)
     ctx.setLineDash([2,8]);stroke(lines,'#edffff',1.8)
     ctx.restore()
   }
   const pts=[]
   for(const a of rows){
    const d=Math.sin(a.lat*rad)*Math.sin(lat*rad)+Math.cos(a.lat*rad)*Math.cos(lat*rad)*Math.cos((a.lon-lon)*rad)
    if(d<.015)continue
    const [x,y]=projection([a.lon,a.lat])
    if(x<0||y<0||x>w||y>h)continue
    const signal=intel?mapSignal(a,now):{label:a.city,level:0}
    const order=intel?10-9*signal.level:a.color?10:priority.indexOf(a.id)
    pts.push({a,x,y,...signal,order:a.id===focusId?-100:order<0?99:order,color:a.color||palette[a.state]})
   }
   pts.sort((a,b)=>a.order-b.order)
   targets=[]
   const used=[],compact=w<470
   ctx.font='550 '+(compact?12:13)+'px Inter, sans-serif';ctx.textBaseline='middle'
   for(const p of pts){
     if(p.order===99||used.length>=(compact?5:9)||used.some(u=>Math.hypot(p.x-u.x,p.y-u.y)<(compact?26:17)))continue
     const tw=ctx.measureText(p.label).width+16,th=24
     const side=p.x<cx?-1:1
     for(const [dir,dy] of [[side,-23],[side,24],[-side,-26],[-side,28],[side,-52],[side,55]]){
       const edge=p.x+dir*(compact?19:32),left=edge-(dir<0?tw:0),top=p.y+dy-th/2
       if(left<3||left+tw>w-5||top<2||top+th>h-8||(left<48&&top<h*.5+88&&top+th>h*.5-88)||(left<190&&top+th>h-29))continue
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
     if(intel){
      const size=7+13*p.level
      dot(x,y,size,color+'22')
      ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.strokeStyle=color+'a6';ctx.lineWidth=1.2;ctx.stroke()
     }else if(a.color||a.state==='open'||a.id===focusId)dot(x,y,10,color+'45')
     dot(x,y,4.9,'#07192c');dot(x,y,3.4,color)
     if(a.id===focusId){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,10,0,2*Math.PI);ctx.stroke()}
   }
   targets=[...used,...pts]
 }
 function moveTo(x,y,z=1){
   cancelAnimationFrame(anim)
   const now=performance.now(),start=[lon,lat,zoom],delta=((x-lon)%360+540)%360-180
   function step(t){
     const f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-(1-clamp((t-now)/530,0,1))**3
     lon=start[0]+delta*f;lat=start[1]+(y-start[1])*f;zoom=start[2]+(z-start[2])*f
     schedule();if(f<1)anim=requestAnimationFrame(step)
   }
   anim=requestAnimationFrame(step)
 }
 const zoomBy=direction=>{cancelAnimationFrame(anim);zoom=clamp(zoom*direction,1,4);schedule()}
 let home=[-17,29,1]
 const reset=()=>{focusId='';moveTo(...home)}
 const hit=e=>{
   const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top
   const label=targets.find(t=>x>=t.left&&x<t.left+t.tw&&y>=t.top&&y<t.top+t.th)
   return label||targets.filter(t=>Math.hypot(x-t.x,y-t.y)<12).sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0]
 }
 canvas.onpointerdown=e=>{
   if(drag)return
   cancelAnimationFrame(anim);canvas.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,lon,lat,id:e.pointerId,moved:false}
 }
 canvas.onpointermove=e=>{
   if(!drag){canvas.style.cursor=hit(e)?'pointer':'grab';return}
   if(drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(Math.hypot(dx,dy)>4)drag.moved=true
   if(drag.moved){
    canvas.style.cursor='grabbing';lon=drag.lon-dx*60/r;lat=clamp(drag.lat+dy*60/r,-85,85);schedule()
   }
 }
 canvas.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return
   if(!drag.moved){const p=hit(e);if(p)select(p.a.id,true)}
   drag=null;canvas.style.cursor='grab'
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','+','-','=','Home'].includes(e.key))return
   e.preventDefault();cancelAnimationFrame(anim)
   if(e.key==='Home')reset()
   else if(e.key==='-'||e.key==='+'||e.key==='=')zoomBy(e.key==='-'?.8:1.25)
   else {lon+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*12/zoom;lat=clamp(lat+(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*12/zoom,-85,85);schedule()}
 }
 document.querySelector('#zoomIn').onclick=()=>zoomBy(1.28)
 document.querySelector('#zoomOut').onclick=()=>zoomBy(1/1.28)
 document.querySelector('#homeEarth').onclick=reset
 const expand=document.querySelector('#expandEarth')
 function toggle(){
   const expanded=box.classList.toggle('enlarged')
   document.body.classList.toggle('earth-expanded',expanded)
   expand.title=expanded?'Luk stort kort':'Forstør kort';expand.setAttribute('aria-label',expand.title)
   expand.innerHTML=expanded?'×':expandIcon
   expand.setAttribute('aria-pressed',String(expanded))
   if(expanded)canvas.focus({preventScroll:true})
   else if(box.contains(document.activeElement))expand.focus({preventScroll:true})
 }
 const expandIcon=expand.innerHTML
 expand.onclick=toggle
 box.addEventListener('keydown',e=>{
   if(e.key!=='Tab'||!box.classList.contains('enlarged'))return
   const els=[...box.querySelectorAll('canvas,button,input,select')].filter(a=>a.getClientRects().length)
   if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1).focus()}
   else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0].focus()}
 })
 document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Escape'&&box.classList.contains('enlarged')&&!document.querySelector('dialog[open]'))toggle()})
 new ResizeObserver(size).observe(canvas)
 size()
 fetch('./world-50m.json').then(r=>r.json()).then(map=>{
   land=feature(map,map.objects.land);borders=mesh(map,map.objects.countries,(a,b)=>a!==b);schedule()
 }).catch(()=>{canvas.setAttribute('aria-label','Kortet kunne ikke hentes. Se punkterne i listen.')})
 return {mode,update(items,lines=[]){rows=items;routes=lines;schedule()},focus(a){focusId=a.id;moveTo(a.lon,a.lat,Math.max(zoom,1.15))},region(a,b,z=1){home=[a,b,z];reset()},close(){if(box.classList.contains('enlarged'))toggle()}}
}
