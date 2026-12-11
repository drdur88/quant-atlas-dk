// The horizontal scale uses elapsed time, including market closures. Never
// synthesize prices between a missing pair of power-market observations.
export function plot(el,points,{unit='',intraday=false,now=Date.now(),color='#5ee5c1',labelA='',labelB=''}={}){
 const rows=(points||[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]))
 const last=rows.length-1
 el.replaceChildren()
 if(last<0){
  const msg=document.createElement('p')
  msg.textContent='Ingen observationer i perioden.'
  msg.style.cssText='display:grid;place-items:center;height:100%;margin:0;color:#b9ccdb'
  el.append(msg)
  return ()=>msg.remove()
 }
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom;cursor:crosshair;outline-offset:3px;border-radius:4px'
 canvas.tabIndex=0
 canvas.setAttribute('role','slider')
 canvas.setAttribute('aria-label','Aflæs graf i '+unit+'. Brug piletaster, Home og End.')
 canvas.setAttribute('aria-valuemin','0')
 canvas.setAttribute('aria-valuemax',String(last))
 const tip=document.createElement('div')
 tip.style.cssText='position:absolute;z-index:2;max-width:95%;pointer-events:none;background:#071726f5;border:1px solid #45667b;border-radius:8px;box-shadow:0 6px 20px #0003;padding:8px 11px;font:500 13px/1.5 Inter,sans-serif;color:#c0d4e3;font-variant-numeric:tabular-nums'
 const stamp=document.createElement('div'),amount=document.createElement('strong'),peer=document.createElement('strong')
 const peerColor='#ffce80'
 amount.style.cssText='display:block;color:white;font-size:14px;font-weight:600'
 peer.style.cssText=amount.style.cssText+'color:'+peerColor
 tip.append(stamp,amount)
 if(labelB)tip.append(peer)
 tip.hidden=true
 el.append(canvas,tip)
 const start=rows[0][0],stop=rows[last][0],span=stop-start
 const values=rows.flatMap(([,a,b])=>Number.isFinite(b)?[a,b]:[a]),min=Math.min(...values),max=Math.max(...values)
 const intervals=rows.slice(1).map(([t],i)=>t-rows[i][0]).filter(n=>n>0).sort((a,b)=>a-b)
 const gap=intraday?(intervals[Math.floor(intervals.length/2)]||900000)*1.6:Infinity
 const zone=intraday?'Europe/Copenhagen':'UTC'
 const date=opts=>new Intl.DateTimeFormat('da-DK',{timeZone:zone,...opts})
 const day=date({day:'numeric',month:'short'}),month=date({month:'short',year:'2-digit'})
 const time=date({hour:'2-digit',minute:'2-digit'}),full=date({day:'numeric',month:'short',year:'numeric',...(intraday?{hour:'2-digit',minute:'2-digit',timeZoneName:'short'}:{})})
 const fmt=new Intl.NumberFormat('da-DK',{minimumFractionDigits:2,maximumFractionDigits:4})
 const short=t=>intraday&&span<86400000*2?time.format(t).replace('.',':'):span>86400000*190?month.format(t):day.format(t)
 const target=(max-min||Math.max(Math.abs(min)*.08,.04))/4.5
 const scale=10**Math.floor(Math.log10(target))
 const step=scale*([1,1.5,2,2.5,3,4,5,6,8,10].find(d=>d*scale>=target)||10)
 const low=min===max?min-2*step:Math.floor(min/step)*step
 const high=min===max?max+2*step:Math.ceil(max/step)*step
 const label=new Intl.NumberFormat('da-DK',{maximumFractionDigits:Math.min(8,Math.max(0,1-Math.floor(Math.log10(step))))})
 const ticks=Array.from({length:Math.round((high-low)/step)+1},(_,i)=>low+i*step)
 const tickValue=v=>label.format(Math.abs(v)<step*.00001?0:v)
 const left=6,top=14
 const current=Math.max(0,rows.findLastIndex(([t])=>t<=now))
 let w,h,right,bottom,selected=current,active=false
 const x=t=>left+(span?(t-start)/span:.5)*(right-left)
 const y=v=>top+(high-v)/(high-low)*(bottom-top)
 function setValue(){
  const [t,v,b]=rows[selected]
  stamp.textContent=full.format(t)
  amount.textContent=(labelB?labelA+' · ':'')+fmt.format(v)+' '+unit
  if(labelB)peer.textContent=labelB+' · '+(Number.isFinite(b)?fmt.format(b)+' '+unit:'Ingen måling')
  canvas.setAttribute('aria-valuenow',String(selected))
  canvas.setAttribute('aria-valuetext',[stamp,amount,peer].map(n=>n.textContent).filter(Boolean).join(', '))
 }
 function line(x1,y1,x2,y2,stroke,width=1){
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
 }
 function dot(x1,y1,r,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x1,y1,r,0,Math.PI*2);ctx.fill()
 }
 function draw(){
  if(!w||!h)return
  ctx.clearRect(0,0,w,h)
  ctx.font='500 12px Inter, sans-serif';ctx.textBaseline='middle'
  right=w-Math.max(44,...ticks.map(v=>ctx.measureText(tickValue(v)).width+16))
  bottom=h-31
  if(right<=left||bottom<=top)return
  ctx.textAlign='right'
  for(const v of ticks){
   const b=y(v)
   line(left,b,right,b,Math.abs(v)<step*.00001?'#6489a3':'#b8daff21')
   ctx.fillStyle='#b4c9d9';ctx.fillText(tickValue(v),w-1,b)
  }
  ctx.fillStyle='#b4c9d9'
  const n=span?Math.min(last,Math.max(1,Math.floor((right-left)/86))):0
  let prev=''
  for(let i=0;i<=n;i++){
   const idx=n?Math.round(last*i/n):0,t=rows[idx][0],txt=short(t)
   ctx.textAlign=!n?'center':i===0?'left':i===n?'right':'center'
   if(txt!==prev)ctx.fillText(txt,x(t),h-10)
   prev=txt
  }
  if(intraday&&now>start&&now<stop){
   const mark=x(now)
   ctx.fillStyle='#94c2ff0c';ctx.fillRect(mark,top,right-mark,bottom-top)
   ctx.setLineDash([4,4]);line(mark,top,mark,bottom,'#a8cceb99');ctx.setLineDash([])
   ctx.fillStyle='#d5e7f8';ctx.textAlign=mark>right-28?'right':'left';ctx.fillText('Nu',mark+(mark>right-28?-5:5),top)
  }
  const shade=ctx.createLinearGradient(0,top,0,bottom)
  shade.addColorStop(0,'#52dabb48');shade.addColorStop(1,'#52dabb02')
  ctx.lineJoin='round';ctx.lineCap='round'
  let a=0
  for(let i=0;i<=last;i++){
   const [t,v]=rows[i]
   if(i===a){ctx.beginPath();ctx.moveTo(x(t),y(v))}
   else ctx.lineTo(x(t),y(v))
   if(i===last||rows[i+1][0]-t>gap){
    if(i===a)dot(x(t),y(v),2.3,color)
    else{
     ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
     ctx.lineTo(x(t),bottom);ctx.lineTo(x(rows[a][0]),bottom);ctx.closePath()
     ctx.fillStyle=shade;ctx.fill()
    }
    a=i+1
   }
  }
  if(labelB){
   ctx.setLineDash([6,4]);ctx.strokeStyle=peerColor;ctx.lineWidth=2
   let start=-1
   for(let i=0;i<=last;i++){
    const [t,,b]=rows[i]
    if(!Number.isFinite(b))continue
    if(start===-1){ctx.beginPath();ctx.moveTo(x(t),y(b));start=i}
    else ctx.lineTo(x(t),y(b))
    if(i===last||!Number.isFinite(rows[i+1][2])||rows[i+1][0]-t>gap){
     if(i===start)dot(x(t),y(b),2.3,peerColor)
     else ctx.stroke()
     start=-1
    }
   }
   ctx.setLineDash([])
  }
  const [t,v,b]=rows[active?selected:current],px=x(t),py=y(v)
  if(active){
   ctx.setLineDash([3,3]);line(px,top,px,bottom,'#c8ddeb99');line(left,py,right,py,'#c8ddeb66');ctx.setLineDash([])
   if(Number.isFinite(b))dot(px,y(b),3.5,peerColor)
  }
  ctx.globalAlpha=.18;dot(px,py,7,color);ctx.globalAlpha=1
  dot(px,py,4,'#0c2032');dot(px,py,active?3.5:3,color)
  tip.hidden=!active
  if(active){
   const tw=tip.offsetWidth,th=tip.offsetHeight
   tip.style.left=Math.max(0,Math.min(w-tw,px+tw+13>w?px-tw-12:px+12))+'px'
   tip.style.top=Math.max(0,Math.min(h-th,py-th-12<0?py+12:py-th-12))+'px'
  }
 }
 function resize(){
  w=el.clientWidth;h=el.clientHeight
  const dpr=Math.min(3,window.devicePixelRatio||1)
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  ctx.setTransform(dpr,0,0,dpr,0,0);draw()
 }
 function choose(i){selected=Math.min(last,Math.max(0,i));active=true;setValue();draw()}
 function pointer(e){
  if(!right)return
  const t=start+span*(e.clientX-canvas.getBoundingClientRect().left-left)/(right-left)
  let lo=0,hi=last
  while(lo<hi){const mid=(lo+hi)>>1;if(rows[mid][0]<t)lo=mid+1;else hi=mid}
  if(lo&&Math.abs(rows[lo-1][0]-t)<Math.abs(rows[lo][0]-t))lo--
  if(!active||lo!==selected)choose(lo)
 }
 function hide(){active=false;draw()}
 canvas.onpointermove=canvas.onpointerdown=pointer
 canvas.onpointerleave=e=>{if(e.pointerType!=='touch')hide()}
 canvas.onpointercancel=canvas.onblur=hide
 canvas.onfocus=()=>choose(selected)
 canvas.onkeydown=e=>{
  const keys={ArrowRight:selected+1,ArrowUp:selected+1,ArrowLeft:selected-1,ArrowDown:selected-1,Home:0,End:last,PageUp:selected+10,PageDown:selected-10}
  if(e.key==='Escape')hide()
  else if(Object.hasOwn(keys,e.key)){e.preventDefault();choose(keys[e.key])}
 }
 setValue();resize()
 const observer=new ResizeObserver(resize);observer.observe(el)
 return ()=>{observer.disconnect();canvas.remove();tip.remove()}
}
