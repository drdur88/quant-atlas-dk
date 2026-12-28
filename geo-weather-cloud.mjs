// MODIS daytime cloud fraction (Aqua). Geographic GIBS WMTS matrix 1 spans
// 144° per tile. The eastern and southern padding is intentionally discarded.
// https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_Cloud_Fraction.xml
const palette=new Map([
  0x660077,0x660177,0x660277,0x660377,0x660477,0x660577,0xb70f8d,0xb7108d,0xb7118d,0xb7128d,0xb7138d,0xb7148d,
  0x000064,0x000164,0x000264,0x000364,0x000464,0x000564,0x000664,0x0000aa,0x0001aa,0x0002aa,0x0003aa,0x0004aa,0x0005aa,
  0x0000ff,0x0001ff,0x0002ff,0x0003ff,0x0004ff,0x0005ff,0x0088ee,0x0188ee,0x0288ee,0x0388ee,0x0488ee,0x0588ee,0x0688ee,
  0x005000,0x015000,0x025000,0x035000,0x045000,0x055000,0x008800,0x018800,0x028800,0x038800,0x048800,0x058800,
  0x00dc00,0x01dc00,0x02dc00,0x03dc00,0x04dc00,0x05dc00,0x06dc00,0xffff00,0xffff01,0xffff02,0xffff03,0xffff04,0xffff05,
  0xf0be40,0xf0be41,0xf0be42,0xf0be43,0xf0be44,0xf0be45,0xbb8800,0xbb8801,0xbb8802,0xbb8803,0xbb8804,0xbb8805,0xbb8806,
  0x7a5a03,0x7a5a04,0x7a5a05,0x7a5a06,0x7a5a07,0x7a5a08,0x6e0000,0x6e0001,0x6e0002,0x6e0003,0x6e0004,0x6e0005,
  0xaa0000,0xaa0001,0xaa0002,0xaa0003,0xaa0004,0xaa0005,0xaa0006,0xff0000,0xff0001,0xff0002,0xff0003,0xff0004,0xff0005
].map((rgb,pct)=>[rgb,pct]))
export const cloudValue=(r,g,b,a)=>a===255?palette.get((r<<16)+(g<<8)+b)??-1:-1
export const cloudDate=(value,now=Date.now())=>{
  const yesterday=new Date(now-86400000).toISOString().slice(0,10)
  return typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&value>='2002-07-03'&&value<=yesterday
    &&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().startsWith(value)?value:yesterday
}
const base='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/MODIS_Aqua_Cloud_Fraction_Day/default/'
const rad=Math.PI/180
const W=1280,H=640
let cached
export async function clouds(day,signal){
  if(day!==cloudDate(day))throw Error('Ugyldig satellitdato.')
  if(cached?.day===day)return cached
  const grid=new Int8Array(W*H).fill(-1)
  let valid=0,unverified=0
  async function fetchTile(n){
    const row=Math.floor(n/3),col=n%3
    const response=await fetch(base+day+'/2km/1/'+row+'/'+col+'.png',{credentials:'omit',signal,referrerPolicy:'no-referrer'})
    const actual=response.headers.get('layer-time-actual')
    if(!response.ok||(actual&&!actual.startsWith(day)))throw Error('Ingen måling.')
    const bitmap=await createImageBitmap(await response.blob())
    try{
      if(bitmap.width!==512||bitmap.height!==512)throw Error('Ukendt format.')
      const tile=document.createElement('canvas')
      tile.width=tile.height=512
      const ctx=tile.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(bitmap,0,0)
      const rgba=ctx.getImageData(0,0,512,512).data
      for(let y=0;y<512&&y+row*512<H;y++){
        for(let x=0;x<512&&x+col*512<W;x++){
          const i=(y*512+x)*4
          const v=cloudValue(rgba[i],rgba[i+1],rgba[i+2],rgba[i+3])
          if(v>=0){grid[(y+row*512)*W+x+col*512]=v;valid++}
        }
      }
    if(!actual)unverified++
    }finally{bitmap.close()}
  }
  const tiles=await Promise.allSettled(Array.from({length:6},(_,n)=>fetchTile(n)))
  signal.throwIfAborted()
  if(!valid)throw Error('Ingen satellitdata.')
  const record={day,grid,partial:tiles.some(t=>t.status==='rejected'),unverified}
  if(!record.partial)cached=record
  return record
}

export function fractionAt(grid,lon,lat){
  const u=Math.min(W-1,Math.floor(((lon+540)%360)*W/360))
  const v=Math.min(H-1,Math.floor((90-lat)*H/180))
  return grid[v*W+u]
}

// Invert QuantAtlas's orthographic camera for each visible sample. Reuse
// stationary frames. A lower resolution during gestures keeps the globe fluid.
export function cloudPainter(grid){
  const canvas=document.createElement('canvas'),out=canvas.getContext('2d')
  let previous=''
  return (ctx,{w,h,cx,cy,r,lon,lat,moving})=>{
    const left=Math.max(0,cx-r),top=Math.max(0,cy-r)
    const sw=Math.min(w,cx+r)-left,sh=Math.min(h,cy+r)-top
    const scale=Math.min(1,Math.sqrt((moving?45000:530000)/(sw*sh)))
    const width=Math.ceil(sw*scale),height=Math.ceil(sh*scale)
    const key=[w,h,cx,cy,r,lon,lat,width,height].join()
    if(key!==previous){
      previous=key
      canvas.width=width;canvas.height=height
      const image=out.createImageData(width,height),pixels=image.data
      const c=Math.cos(lat*rad),s=Math.sin(lat*rad)
      for(let j=0;j<height;j++){
        const y=(cy-top-(j+.5)*sh/height)/r
        for(let i=0;i<width;i++){
          const x=(left+(i+.5)*sw/width-cx)/r,zz=1-y*y-x*x
          if(zz<=0)continue
          const z=Math.sqrt(zz)
          const value=fractionAt(grid,lon+Math.atan2(x,z*c-y*s)/rad,Math.asin(Math.max(-1,Math.min(1,y*c+z*s)))/rad)
          const k=(j*width+i)*4
          if(value<0){
            pixels[k]=9;pixels[k+1]=20;pixels[k+2]=36;pixels[k+3]=104
          }else{
            pixels[k]=240;pixels[k+1]=248;pixels[k+2]=255;pixels[k+3]=Math.round(1.49*value)
          }
        }
      }
      out.putImageData(image,0,0)
    }
    ctx.drawImage(canvas,left,top,sw,sh)
  }
}
