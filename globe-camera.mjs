// Orthographic navigation. All input paths use CSS pixels, independent of DPR.
const rad = Math.PI / 180
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180
const minZoom = 1, maxZoom = 96

export function locationAt(view, point, frame) {
  const scale = frame.radius * view.zoom
  const x = (point.x - frame.cx) / scale, y = (frame.cy - point.y) / scale
  const square = 1 - x*x - y*y
  if (square < 0) return null
  const z = Math.sqrt(square)
  const c = Math.cos(view.lat*rad), s = Math.sin(view.lat*rad)
  return {
    lon: wrap(view.lon + Math.atan2(x, z*c - y*s)/rad),
    lat: Math.asin(clamp(y*c+z*s,-1,1))/rad
  }
}

// Solve for the camera angles that keep a geographic anchor under the pointer.
// Near a pole or the limb a north-up solution may not exist. Fall back smoothly
// to the closest reachable point instead of flipping the camera.
export function anchoredZoom(view, zoom, point, frame, anchor) {
  const next = {...view, zoom:clamp(zoom,minZoom,maxZoom)}
  if (!anchor || !point || !frame.radius) return next
  const scale = frame.radius*next.zoom
  const x = (point.x-frame.cx)/scale, y = (frame.cy-point.y)/scale
  const z2 = 1-x*x-y*y
  if (z2 < .001) return next
  const z = Math.sqrt(z2)
  const tilt = Math.atan2(y,z)
  const phi = Math.asin(clamp(Math.sin(anchor.lat*rad)/Math.hypot(y,z),-1,1))
  const candidates = [phi,Math.PI-phi,-Math.PI-phi].map(v=>wrap((v-tilt)/rad))
  const possible = candidates.filter(v=>Math.abs(v)<=90)
  const lat = (possible.length ? possible : candidates).sort((a,b)=>Math.abs(view.lat-a)-Math.abs(view.lat-b))[0]
  next.lat = clamp(lat,-90,90)
  const forward = z*Math.cos(next.lat*rad)-y*Math.sin(next.lat*rad)
  const desired = anchor.lon-Math.atan2(x,forward)/rad
  const adjustment = wrap(desired-view.lon)
  if (Math.abs(adjustment)>65) return {...view,zoom:next.zoom}
  next.lon = wrap(view.lon+adjustment)
  return next
}

export function camera(canvas, hooks) {
  const box=canvas.parentElement
  const $=id=>box.querySelector('#'+id)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const pointers=new Map()
  const speedButton=$('globeSpin'), value=$('zoomValue'), level=$('zoomLevel')
  let view={lon:-17,lat:29,zoom:1}, home={...view}
  let frame={cx:0,cy:0,radius:0}, animation=0, spinning=false, visible=true, destination=null
  let gesture=null, tap=null, inspectTimer=0, timer=0, pressing=null, wheelTarget=null
  const local=e=>{
    const rect=canvas.getBoundingClientRect()
    return {x:e.clientX-rect.left,y:e.clientY-rect.top}
  }
  const geo=p=>locationAt(view,p,frame)
  function apply(v) {
    view={lon:wrap(v.lon),lat:clamp(v.lat,-90,90),zoom:clamp(v.zoom,minZoom,maxZoom)}
    const s=Number(view.zoom.toFixed(1)).toLocaleString('da-DK')+'×'
    if (value.textContent!==s)value.textContent=s
    if (level.getAttribute('aria-valuetext')!==s)level.setAttribute('aria-valuetext',s)
    level.value=String(Math.log(view.zoom)/Math.log(maxZoom)*100)
    box.classList.toggle('is-zoomed',view.zoom>1.001)
    hooks.change(view)
  }
  function stop({keepTap=false}={}) {
    clearTimeout(inspectTimer)
    if(!keepTap)tap=null
    cancelAnimationFrame(animation)
    animation=0
    wheelTarget=null
    destination=null
    if (spinning) {
      spinning=false
      speedButton.setAttribute('aria-pressed','false')
      speedButton.title='Drej globussen automatisk'
      speedButton.querySelector('span').textContent='Rotér'
    }
  }
  function animate(step) {
    cancelAnimationFrame(animation)
    let last=performance.now(), start=last
    function tick(now) {
      animation=0
      const dt=clamp(now-last,0,64)
      last=now
      if (step(dt,Math.max(0,now-start))) animation=requestAnimationFrame(tick)
    }
    animation=requestAnimationFrame(tick)
  }
  // The expanded canvas is fixed to the viewport even if the original
  // document position was scrolled off screen before entering fullscreen.
  const inViewport=()=>visible||box.classList.contains('enlarged')
  function moveTo(lon,lat,zoom=view.zoom) {
    stop()
    hooks.leave()
    const start=view, dx=wrap(lon-start.lon)
    const duration=reduce.matches||!inViewport()?0:clamp(220+2.6*Math.abs(dx)+1.5*Math.abs(lat-start.lat),260,690)
    if (!duration) return apply({lon,lat,zoom})
    destination={lon,lat,zoom}
    animate((_,elapsed)=>{
      const t=clamp(elapsed/duration,0,1)
      const u=t*t*(3-2*t)
      const travel=Math.min(1,Math.hypot(dx,lat-start.lat)/65)
      const z= Math.exp((1-u)*Math.log(start.zoom)+u*Math.log(zoom))
      apply({lon:start.lon+dx*u,lat:start.lat+(lat-start.lat)*u,
        zoom:z**(1-travel*Math.sin(Math.PI*u)**2)})
      if(t===1)destination=null
      return t<1
    })
  }
  function rotate() {
    const start=!spinning
    stop()
    if (!start) return
    hooks.leave()
    spinning=true
    speedButton.setAttribute('aria-pressed','true')
    speedButton.title='Sæt rotation på pause'
    speedButton.querySelector('span').textContent='Pause'
    animate(dt=>{
      if(!inViewport() || document.hidden){stop();return false}
      if(!document.querySelector('dialog[open]') && $('mapSearch')?.hidden!==false)
        apply({...view,lon:view.lon+dt*.007/view.zoom})
      return true
    })
  }
  speedButton.onclick=rotate
  function reset(){
    hooks.reset()
    moveTo(home.lon,home.lat,home.zoom)
  }
  $('homeEarth').onclick=reset
  level.oninput=()=>{stop();hooks.leave();apply({...view,zoom:maxZoom**(Number(level.value)/100)})}
  function zoomBy(factor){
    stop();hooks.leave()
    apply({...view,zoom:view.zoom*factor})
  }
  function endPress(){
    if(!pressing)return
    const {button,id}=pressing
    pressing=null
    if(button.hasPointerCapture(id))button.releasePointerCapture(id)
    button.classList.remove('held')
    stop()
  }
  for(const [button,direction] of [[$('zoomIn'),1],[$('zoomOut'),-1]]){
    button.onpointerdown=e=>{
      if(e.button!==0||pressing||pointers.size)return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      pressing={id:e.pointerId,button}
      button.classList.add('held')
      zoomBy(1.25**direction)
      animate((dt,elapsed)=>{
        if(elapsed<275)return true
        apply({...view,zoom:view.zoom*Math.exp(direction*dt*.0014)})
        return direction===1?view.zoom<maxZoom:view.zoom>minZoom
      })
    }
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(pressing?.id===e.pointerId)endPress()
    }
    button.oncontextmenu=e=>e.preventDefault()
    button.onclick=e=>{if(!e.detail)zoomBy(1.25**direction)}
  }
  canvas.addEventListener('wheel',e=>{
    if(!frame.radius || !e.deltaY || pointers.size || pressing)return
    const p=local(e),anchor=geo(p)
    const expanded=box.classList.contains('enlarged')
    if(!expanded && !e.ctrlKey && (!anchor || (view.zoom===1 && !wheelTarget && e.deltaY>0)))return
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1)
    const goal=clamp((wheelTarget??view.zoom)*Math.exp(-clamp(delta*(e.ctrlKey ? .009 : .0026),-.55,.55)),1,maxZoom)
    stop();hooks.leave()
    wheelTarget=goal
    const from=view
    if(reduce.matches){wheelTarget=null;apply(anchoredZoom(from,goal,p,frame,anchor));return}
    animate((_,elapsed)=>{
      const t=clamp(elapsed/145,0,1)
      apply(anchoredZoom(from,goal+(from.zoom-goal)*(1-t)**3,p,frame,anchor))
      if(t===1)wheelTarget=null
      return t<1
    })
  },{passive:false})
  function cancelHold(){
    clearTimeout(timer)
    $('holdRing').hidden=true
  }
  function beginHold(p){
    if(!geo(p)&&!hooks.hit(p))return
    const ring=$('holdRing')
    ring.style.left=canvas.offsetLeft+p.x+'px'
    ring.style.top=canvas.offsetTop+p.y+'px'
    ring.hidden=false
    timer=setTimeout(()=>{
      cancelHold()
      if(!gesture || pointers.size!==1 || gesture.moved)return
      gesture.held=true
      tap=null
      hooks.pin(hooks.hit(p)?.a || geo(p))
    },520)
  }
  function pinch(){
    const [a,b]=pointers.values()
    return {mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},span:Math.max(4,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  function startDrag(p,fromPinch=false){
    gesture={p,from:view,last:p,time:performance.now(),vx:0,vy:0,moved:fromPinch}
    if(!fromPinch)beginHold(p)
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(e.button!==0 || !frame.radius || pressing || pointers.size>=2)return
    // Only another canvas touch can complete the previous double tap.
    stop({keepTap:true})
    hooks.leave()
    canvas.setPointerCapture(e.pointerId)
    const p=local(e)
    pointers.set(e.pointerId,p)
    if(pointers.size===1)startDrag(p)
    else {
      cancelHold();tap=null
      const {mid,span}=pinch()
      gesture={span,anchor:geo(mid),from:view,moved:true}
    }
  }
  canvas.onpointermove=e=>{
    const p=local(e)
    if(!pointers.has(e.pointerId)){
      if(!pointers.size && e.pointerType!=='touch' && !spinning && !animation) {
        const hit=hooks.hit(p)
        canvas.style.cursor=hit?'pointer':'grab'
        hooks.hover(p,hit?.a,geo(p))
      }
      return
    }
    const g=gesture
    pointers.set(e.pointerId,p)
    if(pointers.size===2){
      const {mid,span}=pinch()
      apply(anchoredZoom(g.from,g.from.zoom*span/g.span,mid,frame,g.anchor))
      return
    }
    if(!g || g.held)return
    const dx=p.x-g.p.x,dy=p.y-g.p.y
    if(!g.moved && Math.hypot(dx,dy)<(e.pointerType==='touch'?8:4))return
    cancelHold()
    g.moved=true
    canvas.style.cursor='grabbing'
    const now=performance.now(),dt=Math.max(8,now-g.time),scale=1/(frame.radius*g.from.zoom*rad)
    const horizontal=scale/Math.max(.32,Math.cos(g.from.lat*rad))
    g.vx=g.vx*.48+.52*(p.x-g.last.x)*horizontal/dt
    g.vy=g.vy*.48+.52*(p.y-g.last.y)*scale/dt
    g.time=now;g.last=p
    apply({lon:g.from.lon-dx*horizontal,lat:g.from.lat+dy*scale,zoom:g.from.zoom})
  }
  function release(e){
    if(!pointers.has(e.pointerId))return
    pointers.delete(e.pointerId)
    cancelHold()
    if(pointers.size){startDrag(pointers.values().next().value,true);return}
    const g=gesture
    gesture=null
    canvas.style.cursor='grab'
    if(!g||e.type!=='pointerup')return
    if(g.held){hooks.reveal();return}
    if(g.moved){
      tap=null
      if(!reduce.matches && performance.now()-g.time<85 && Math.hypot(g.vx,g.vy)>.006){
        const vx=clamp(g.vx,-.32,.32),vy=clamp(g.vy,-.22,.22)
        animate((dt,elapsed)=>{
          const k=Math.exp(-elapsed/175)
          apply({...view,lon:view.lon-vx*k*dt,lat:view.lat+vy*k*dt})
          return k>.015
        })
      }
      return
    }
    const p=local(e),target=hooks.hit(p,e.pointerType==='touch')?.a, point=geo(p)
    if(hooks.measuring() && (target||point)){hooks.pin(target||point);hooks.reveal();tap=null;return}
    if(target){hooks.select(target.id,true);tap=null;return}
    if(!point)return
    const now=performance.now()
    if(tap&&now-tap.time<350&&Math.hypot(tap.x-p.x,tap.y-p.y)<24){
      tap=null
      moveTo(point.lon,point.lat,e.shiftKey?view.zoom/2:Math.min(maxZoom,view.zoom*2))
    }else{
      tap={...p,time:now}
      inspectTimer=setTimeout(()=>{tap=null;hooks.inspect(point)},350)
    }
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
  canvas.onpointerleave=()=>{if(!pointers.size)hooks.leave()}
  canvas.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const key=e.key
    if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','+','-','=','Home',' ','Enter','p','P','l','L'].includes(key))return
    e.preventDefault()
    if(key===' '){if(!e.repeat)rotate();return}
    stop();hooks.leave()
    if(key==='Home')reset()
    else if(key.toLowerCase()==='l'){if(!e.repeat)hooks.inspect(view)}
    else if(['p','P','Enter'].includes(key)){if(!e.repeat){hooks.pin(view);hooks.reveal()}}
    else if(['+','=','-'].includes(key))zoomBy(key==='-' ? .8 : 1.25)
    else {
      const offset=(e.shiftKey?2:12)/view.zoom
      apply({...view,lon:view.lon+(key==='ArrowRight'?1:key==='ArrowLeft'?-1:0)*offset,
        lat:view.lat+(key==='ArrowUp'?1:key==='ArrowDown'?-1:0)*offset})
    }
  }
  function cancel() {
    stop();endPress();cancelHold()
    for(const id of pointers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    pointers.clear()
    gesture=null
    canvas.style.cursor='grab'
    hooks.leave()
  }
  // Finish a requested flight before a panel or layer takes over. A drag,
  // wheel gesture or automatic rotation has no destination and simply stops.
  function hold(){
    if(destination)apply(destination)
    cancel()
  }
  window.addEventListener('blur',cancel)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
  reduce.addEventListener('change',cancel)
  new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting
    if(!inViewport())hold()
  }).observe(canvas)
  apply(view)
  return {
    moveTo,stop,cancel,hold,
    get view(){return view},
    get moving(){return !!animation||!!pointers.size},
    setFrame(cx,cy,radius){frame={cx,cy,radius}},
    setHome(lon,lat,zoom=1,{recenter=false}={}){
      // A layer's reset target is independent of the current camera.
      // Clear active gestures, pending taps and rotation without applying a
      // new camera position unless the caller explicitly requests it.
      home={lon,lat,zoom}
      hold()
      if(recenter)reset()
    }
  }
}
