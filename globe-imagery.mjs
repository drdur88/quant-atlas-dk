// NASA GIBS WMTS, geographic (EPSG:4326), 512px tiles, upper-left origin.
// See https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml
// Daily images are VIIRS observations. Static relief is only a navigation aid.
const base='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/'
const rad=Math.PI/180
const day=86400000
const iso=t=>new Date(t).toISOString().slice(0,10)
export function archiveDates(input,now=Date.now()){
  const days=String(input).split(',')
  if(days.length>2||days[0]===days[1])return []
  const valid=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&s>='2018-02-24'&&s<=iso(now)&&Number.isFinite(Date.parse(s))&&iso(Date.parse(s))===s
  return days.every(valid)?days:[]
}
export function tileURL(date,z,row,col){
  const source=date?'VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/'+date+'/250m/':'BlueMarble_ShadedRelief_Bathymetry/default/500m/'
  return base+source+z+'/'+row+'/'+col+'.jpeg'
}

// Reproject into the same orthographic camera as the overlays. Longitudes
// wrap at the antimeridian. Matrix 0 and 1 include unused border pixels.
export function samplingGrid({w,h,cx,cy,r,lon,lat},daily){
  const x0=Math.max(0,Math.floor(cx-r)),y0=Math.max(0,Math.floor(cy-r))
  const sw=Math.min(w,Math.ceil(cx+r))-x0,sh=Math.min(h,Math.ceil(cy+r))-y0
  const factor=Math.min(1.3,Math.sqrt(1050000/(sw*sh)))
  const width=Math.ceil(sw*factor),height=Math.ceil(sh*factor)
  const east=(lon+180+360)%360,cos=Math.cos(lat*rad),sin=Math.sin(lat*rad)
  const xy=new Float32Array(2*width*height)
  for(let j=0,k=0;j<height;j++){
    const y=(cy-y0-(j+.5)*sh/height)/r
    for(let i=0;i<width;i++,k+=2){
      const x=(x0+(i+.5)*sw/width-cx)/r,zz=1-y*y-x*x
      if(zz<=0){xy[k]=-1;continue}
      const z=Math.sqrt(zz)
      xy[k]=(east+Math.atan2(x,z*cos-y*sin)/rad+360)%360
      xy[k+1]=90-Math.asin(Math.max(-1,Math.min(1,y*cos+z*sin)))/rad
    }
  }
  let level=Math.max(0,Math.min(daily?8:7,Math.round(Math.log2(r*factor*Math.PI/320))))
  // A pole or the limb may span a large number of source tiles. Bound
  // network traffic for the entire view, including near the date line.
  const tileIndex=new Uint8Array(width*height),pixel=new Uint32Array(width*height)
  for(;;level--){
    const span=288/2**level
    const keys=new Map()
    for(let i=0;i<width*height;i++){
      const u=xy[2*i]
      if(u<0)continue
      const x=Math.min(u,359.999999)/span,y=Math.min(xy[2*i+1],179.999999)/span
      const col=Math.floor(x),row=Math.floor(y),key=row*512+col
      if(!keys.has(key))keys.set(key,keys.size+1)
      if(keys.size>14)break
      tileIndex[i]=keys.get(key)
      pixel[i]=(Math.floor((y-row)*512)*512+Math.floor((x-col)*512))*4
    }
    if(keys.size<=14)return {level,tiles:[...keys.keys()].map(n=>[Math.floor(n/512),n%512]),tileIndex,pixel,width,height,x0,y0,sw,sh}
  }
}

async function fetchTile(url,date,signal){
  const resp=await fetch(url,{credentials:'omit',signal,referrerPolicy:'no-referrer'})
  const actual=resp.headers.get('layer-time-actual')
  if(!resp.ok||(date&&actual&&!actual.startsWith(date)))throw Error('Missing observation')
  const bitmap=await createImageBitmap(await resp.blob())
  try{
    if(bitmap.width!==512||bitmap.height!==512)throw Error('Invalid tile')
    const tile=document.createElement('canvas')
    tile.width=tile.height=512
    const ctx=tile.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(bitmap,0,0)
    const data=ctx.getImageData(0,0,512,512).data
    tile.width=tile.height=0
    return {pixels:data,dateVerified:!date||!!actual}
  }finally{bitmap.close()}
}
function raster(grid,pixels,daily){
  const {width,height,tileIndex,pixel}=grid
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height)
  const out=image.data
  let valid=0,blank=0
  for(let i=0;i<tileIndex.length;i++){
    if(!tileIndex[i])continue
    const tile=pixels[tileIndex[i]-1],k=pixel[i],d=i*4
    // Do not fill clouds, polar darkness or empty swaths with observations
    // from another date. GIBS uses black for gaps in this JPEG product.
    if(!tile||(daily&&tile[k]+tile[k+1]+tile[k+2]<10)){
      blank++
      out[d]=13;out[d+1]=24;out[d+2]=36
    }else{
      valid++
      out[d]=tile[k];out[d+1]=tile[k+1];out[d+2]=tile[k+2]
    }
    out[d+3]=255
  }
  ctx.putImageData(image,0,0)
  return {canvas,valid,blank}
}

export function createImagery(box,redraw){
  const $=id=>document.getElementById(id)
  const bar=$('satBar'),status=$('satStatus'),split=$('satSplit'),range=$('satDivider')
  const open=$('openArchive')
  const source=$('earthSource').querySelector('a')
  const baseURL=source.href,baseTitle=source.textContent
  function credit(kind){
    if(source.dataset.image===kind)return
    source.dataset.image=kind
    source.href=kind==='base'?baseURL:'https://worldview.earthdata.nasa.gov/'
    source.textContent=kind==='base'?baseTitle:kind==='viirs'?'NASA GIBS · VIIRS på NOAA-20':'NASA GIBS · Blue Marble'
  }
  const cache=new Map()
  let dates=[],pending,previous='',job,images=[],grid
  const dialog=document.createElement('dialog')
  dialog.id='archiveDialog'
  dialog.setAttribute('aria-labelledby','archiveTitle')
  dialog.innerHTML=`<form>
    <div><h2 id="archiveTitle">Satellitarkiv</h2><button type="button" aria-label="Luk satellitvalg">×</button></div>
    <p>Se et døgn fra rummet, eller træk skillelinjen mellem to datoer. Drej og zoom som på den almindelige globus.</p>
    <label>Dato A · UTC<input type="date" id="satDateA" min="2018-02-24" required></label>
    <label><input id="satCompare" type="checkbox"> Sammenlign to datoer</label>
    <label hidden>Dato B · UTC<input type="date" id="satDateB" min="2018-02-24" disabled required></label>
    <p>Skyer kan skjule landskabet. Mørke felter kan betyde manglende dækning. Datoen gælder kun satellitbilledet. Markeder og kortlag beholder deres egne datoer.</p>
    <small>NASA GIBS · VIIRS på NOAA-20 · Kræver netadgang. <a href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA Worldview ↗</a></small>
    <button class="primary" type="submit">Vis på jordkloden</button></form>`
  document.body.append(dialog)
  const first=$('satDateA'),second=$('satDateB'),compare=$('satCompare')
  const toggle=()=>{
    second.disabled=second.parentElement.hidden=!compare.checked
    second.setCustomValidity('')
  }
  compare.onchange=toggle
  first.oninput=second.oninput=()=>second.setCustomValidity('')
  open.onclick=()=>{
    const now=Date.now()
    first.max=second.max=iso(now)
    first.value=dates[0]||iso(now-2*day)
    second.value=dates[1]||iso(Date.parse(first.value)-365*day)
    if(second.value<second.min)second.value=iso(now-2*day)
    compare.checked=dates.length===2
    toggle()
    dialog.showModal()
  }
  $('openArchiveFull').onclick=()=>open.click()
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(compare.checked&&first.value===second.value){
      second.setCustomValidity('Vælg to forskellige datoer.')
      second.reportValidity()
      return
    }
    dialog.close()
    archive(first.value+(compare.checked?','+second.value:''))
  }
  function cancel(){
    clearTimeout(pending)
    job?.abort()
    job=null;previous='';images=[];grid=null
    split.hidden=true
    credit('base')
  }
  function archive(value){
    const wanted=archiveDates(value)
    if(wanted.length){
      document.querySelector('#viewModes [data-view="earth"]').click()
      if($('globeSun').getAttribute('aria-pressed')==='true')$('globeSun').click()
      if($('globeSpin').getAttribute('aria-pressed')==='true')$('globeSpin').click()
      if(!$('geoList').hidden)$('togglePlaces').click()
    }
    cancel()
    dates=wanted
    bar.hidden=!dates.length
    open.classList.toggle('active',!!dates.length)
    $('satEnd').hidden=!dates.length
    $('earthTip').hidden=!!dates.length
    range.value='50'
    status.textContent=dates.length?'Henter satellitbilleder fra NASA…':''
    redraw()
  }
  $('satEnd').onclick=()=>archive('')
  range.oninput=redraw
  async function load(view,controller){
    const {signal}=controller
    const timeout=setTimeout(()=>controller.abort(),20000)
    try{
      const data=samplingGrid(view,!!dates.length)
      const wanted=dates.length?dates:['']
      const tiles=wanted.map(()=>[])
      let failures=0,unverified=0
      const tasks=wanted.flatMap((date,d)=>data.tiles.map(([row,col],i)=>({date,d,i,url:tileURL(date,data.level,row,col)})))
      async function worker(){
        while(tasks.length&&!signal.aborted){
          const {date,d,i,url}=tasks.shift()
          try{
            const value=cache.get(url)||await fetchTile(url,date,signal)
            if(signal.aborted)return
            cache.delete(url);cache.set(url,value)
            while(cache.size>28)cache.delete(cache.keys().next().value)
            tiles[d][i]=value.pixels
            if(!value.dateVerified)unverified++
          }catch{failures++/* Missing observations are never substituted. */}
        }
      }
      await Promise.all(Array.from({length:4},worker))
      if(job!==controller)return
      if(signal.aborted)throw Error('Timeout')
      const next=tiles.map(t=>raster(data,t,!!dates.length))
      // In a two-date comparison one valid observation is still useful.
      // raster() leaves a missing date entirely neutral; never borrow the
      // other date's image (or static relief) for a missing comparison side.
      if(next.every(n=>!n.valid))throw Error('Empty image')
      grid=data;images=next
      credit(dates.length?'viirs':'relief')
      const missing=next.some(n=>n.blank>n.valid*.001)
      const absent=dates.filter((_,i)=>!next[i].valid)
      status.textContent=absent.length?'NASA · VIIRS · Ingen billeddata for '+absent.join(' / ')+' (mørk side).':dates.length?'NASA · VIIRS · '+(dates.length===1?'Valgt UTC-dato '+dates[0]+' · ':'')+(missing?'Mørke felter uden billede':'Satellitbillede'):'NASA · Blue Marble · Terræn og havdybde'+(missing?' · Felter uden billeddata':'')
      if(failures)status.textContent+=' · '+failures+' af '+(wanted.length*data.tiles.length)+' kortfelter kunne ikke hentes eller blev afvist.'
      if(unverified)status.textContent+=' · Dato fra forespørgsel; '+unverified+' kortfelter uden læsbar svardato.'
      if(dates.length===2){
        $('satLeft').textContent=dates[0]
        $('satRight').textContent=dates[1]
        split.hidden=false
      }
      redraw()
    }catch{
      if(job===controller)status.textContent='Intet billede fra NASA'+(dates.length?' for '+dates.join(' / '):'')+'. Viser grundkortet fra 2004.'
    }finally{clearTimeout(timeout)}
  }
  function paint(ctx,view){
    const daily=dates.length>0
    if(!daily&&(view.showTiles===false||view.zoom<(view.tileMinZoom??5)||view.solar||location.protocol==='file:')){
      if(previous)cancel()
      bar.hidden=true
      return
    }
    $('satEnd').hidden=!daily
    bar.hidden=false
    const key=[view.w,view.h,view.r,view.lon,view.lat,...dates].join('|')
    if(view.moving){
      if(previous)cancel()
      status.textContent='Grundkort · Slip for at hente detaljer'
      return
    }
    if(key!==previous){
      cancel();previous=key
      status.textContent='Grundkort · Henter detaljer fra NASA…'
      job=new AbortController()
      pending=setTimeout(()=>load(view,job),180)
    }
    if(!grid||!images.length)return
    const {x0,y0,sw,sh}=grid
    ctx.save()
    ctx.beginPath();ctx.arc(view.cx,view.cy,view.r,0,2*Math.PI);ctx.clip()
    ctx.drawImage(images[0].canvas,x0,y0,sw,sh)
    if(images.length===2){
      const x=x0+sw*Number(range.value)/100
      ctx.beginPath();ctx.rect(x,y0,x0+sw-x,sh);ctx.clip()
      ctx.drawImage(images[1].canvas,x0,y0,sw,sh)
      ctx.fillStyle='#e3fff6';ctx.fillRect(x,y0,2,sh)
    }
    ctx.restore()
  }
  return {paint,archive,cancel,get dates(){return dates.join(',')}}
}
