// Project through the same spherical clipping and great-circle resampling as
// the chart. The glints describe corridors, never individual vessel positions.
function pathsFor(routes,projection,w,h){
  if(!routes.length)return []
  const paths=[]
  let path,first,px,py,visible
  const stream=projection.stream({
    lineStart(){first=true},
    lineEnd(){},
    point(x,y){
      if(first)path.moveTo(x,y)
      else{
        path.lineTo(x,y)
        if(Math.max(px,x)>=0&&Math.min(px,x)<=w&&Math.max(py,y)>=0&&Math.min(py,y)<=h)visible=true
      }
      first=false;px=x;py=y
    }
  })
  routes.forEach((route,index)=>{
    path=new Path2D()
    visible=false
    stream.lineStart()
    for(const [lon,lat] of route)stream.point(lon,lat)
    stream.lineEnd()
    if(visible)paths.push({path,index})
  })
  return paths
}

function beaconsFor(points,focusId,max=4){
  const chosen=[]
  const focused=points.find(p=>p.a.id===focusId)
  if(focused)chosen.push(focused)
  for(const p of points){
    if(chosen.length>=max)break
    if(p===focused||!(p.a.state==='open'||(!p.a.state&&p.level>=.6)))continue
    if(chosen.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>35))chosen.push(p)
  }
  return chosen
}

const tail=[[15,2,'#bdfaff72'],[7,3,'#9cebffc2'],[.1,8,'#85e8ff48'],[.1,4,'#edffff']]

// Keep decorative frames off the expensive terrain canvas. Geometry and label
// masks change only when the map itself redraws, e.g. after a zoom or resize.
export function createMotion(canvas){
  if(!window.IntersectionObserver||!window.Path2D)return {update(){},stop(){}}
  const surface=document.createElement('canvas')
  surface.className='globe-motion'
  surface.hidden=true
  surface.setAttribute('aria-hidden','true')
  surface.style.cssText='position:absolute;z-index:1;pointer-events:none'
  canvas.after(surface)
  const ctx=surface.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let paths=[],beacons=[],rects=[],markers=[],width,height
  let active=false,visible=false,frame=0,last=0,elapsed=0
  const observer=new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting
    sync()
  })

  function draw(newView=false){
    if(paths.length||newView)ctx.clearRect(0,0,width,height)
    else for(const {x,y} of beacons)ctx.clearRect(x-23,y-23,46,46)
    if(paths.length){
      ctx.lineCap='round'
      ctx.lineJoin='round'
      // Stagger the short comet tails, leaving the static line visible.
      for(const {path,index} of paths){
        const period=157+index%3*17
        const phase=(index*67+elapsed*.021)%period
        for(const [length,weight,shade] of tail){
          ctx.setLineDash([length,period-length])
          ctx.lineDashOffset=length-phase
          ctx.lineWidth=weight
          ctx.strokeStyle=shade
          ctx.stroke(path)
        }
      }
      ctx.setLineDash([])
      for(const p of markers)ctx.clearRect(p.x-5,p.y-5,10,10)
    }
    beacons.forEach(({x,y,color},i)=>{
      const t=(elapsed/2850+i*.31)%1
      ctx.strokeStyle=color
      ctx.lineWidth=1.6-t*.7
      ctx.globalAlpha=.78*(1-t)**2
      ctx.beginPath()
      ctx.arc(x,y,6+15*t,0,Math.PI*2)
      ctx.stroke()
    })
    ctx.globalAlpha=1
    for(const {left,top,tw,th} of rects)ctx.clearRect(left-1,top-1,tw+2,th+2)
  }
  function tick(now){
    if(!canvas.isConnected){stop();return}
    if(now-last>=32){
      elapsed+=Math.min(now-last,100)
      last=now
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  function sync(){
    const run=active&&visible&&!document.hidden&&!reduced.matches
    surface.hidden=!run
    if(run&&!frame){
      last=performance.now()
      draw(true)
      frame=requestAnimationFrame(tick)
    }else if(!run&&frame){
      cancelAnimationFrame(frame)
      frame=0
    }
  }
  function stop(){
    if(!active)return
    active=visible=false
    observer.disconnect()
    document.removeEventListener('visibilitychange',sync)
    reduced.removeEventListener('change',sync)
    paths=[];beacons=[];rects=[];markers=[]
    sync()
  }
  function update({points,routes,projection,labels=[],w,h,focusId,enabled,level='medium'}){
    if(!enabled||!w||!h||!ctx)return stop()
    paths=pathsFor(level==='low'?[]:routes,projection,w,h)
    beacons=beaconsFor(points,focusId,level==='low'?1:level==='high'?8:4)
    if(!paths.length&&!beacons.length)return stop()
    rects=labels;markers=points
    const scale=Math.min(2,canvas.width/w,Math.sqrt(2000000/(w*h)))
    const W=Math.round(w*scale),H=Math.round(h*scale)
    if(surface.width!==W||surface.height!==H||width!==w||height!==h){
      surface.width=W;surface.height=H
      width=w;height=h
      surface.style.width=w+'px';surface.style.height=h+'px'
      ctx.setTransform(W/w,0,0,H/h,0,0)
    }
    surface.style.left=canvas.offsetLeft+'px'
    surface.style.top=canvas.offsetTop+'px'
    if(!active){
      active=true
      document.addEventListener('visibilitychange',sync)
      reduced.addEventListener('change',sync)
      observer.observe(canvas)
    }else if(frame)draw(true)
  }
  return {update,stop}
}
