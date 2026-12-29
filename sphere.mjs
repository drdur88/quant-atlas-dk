// Orthographic ray/sphere intersection. The screen basis points east, north
// and towards the viewer. Undo the camera latitude before adding longitude.
const radians=Math.PI/180

// Approximate solar coordinates and equation of time (US Naval Observatory).
// https://aa.usno.navy.mil/faq/sun_approx
// Rotate the equatorial Sun vector into the globe's east/north/viewer basis.
// Longitude is positive eastward. The input is a UTC instant, not local hours.
export function sunDirection(time,lon,lat){
  const days=(time-Date.UTC(2000,0,1,12))/86400000
  const anomaly=(357.529+.98560028*days)*radians
  const mean=(280.459+.98564736*days)*radians
  const ecliptic=mean+(1.915*Math.sin(anomaly)+.020*Math.sin(2*anomaly))*radians
  const tilt=(23.439-.00000036*days)*radians
  const x=Math.cos(ecliptic),y=Math.sin(ecliptic)*Math.cos(tilt),z=Math.sin(ecliptic)*Math.sin(tilt)
  const meridian=mean+((days%1)*360+lon)*radians
  const east=y*Math.cos(meridian)-x*Math.sin(meridian)
  const horizontal=x*Math.cos(meridian)+y*Math.sin(meridian)
  const s=Math.sin(lat*radians),c=Math.cos(lat*radians)
  return [east,z*c-horizontal*s,z*s+horizontal*c]
}
const studio=[-.475,.43,.768,0]
const vertex=`
attribute vec2 position;
void main(){ gl_Position=vec4(position,0.,1.); }`
const fragment=`
precision highp float;
uniform vec2 center;
uniform float radius;
uniform vec3 camera; // longitude in turns, sin(latitude), cos(latitude)
uniform vec4 lamp; // screen-space direction and solar mode flag
uniform float atmosphere;
uniform sampler2D earth;
uniform sampler2D night;
void main(){
  vec2 p=(gl_FragCoord.xy-center)/radius;
  float d=length(p);
  float coverage=clamp((1.0-d)*radius+0.5,0.0,1.0);
  if(coverage<=0.0){ gl_FragColor=vec4(0.0);return; }
  float z=sqrt(max(0.0,1.0-dot(p,p)));
  float north=p.y*camera.z+z*camera.y;
  float forward=z*camera.z-p.y*camera.y;
  float u=0.5+camera.x+atan(p.x,forward)*0.15915494309;
  float v=0.5-asin(clamp(north,-1.0,1.0))*0.31830988618;
  vec2 uv=vec2(u,v);
  // A small negative LOD bias retains coastlines in the minified texture.
  vec3 day=texture2D(earth,uv,-0.36).rgb;
  float elevation=dot(vec3(p,z),lamp.xyz);
  float light=clamp(elevation,0.0,1.0);
  float limb=1.0-z;
  float haze=limb*limb;
  float rim=haze*haze*haze*haze;
  float lit=1.0;
  vec3 color=day*(0.40+0.74*light);
  if(lamp.w>0.5){
    // Position twilight by solar elevation. The light mask is a historical
    // VIIRS composite, colorized for display, not a time series.
    lit=smoothstep(-0.15,0.13,elevation);
    float dusk=4.0*lit*(1.0-lit);
    vec3 gain=mix(vec3(0.10,0.19,0.29),vec3(0.76),lit)+0.40*light;
    color=day*gain+vec3(0.23,0.099,0.036)*dusk*(0.62+haze);
    float lights=texture2D(night,uv,-0.28).r;
    float glow=texture2D(night,uv,1.35).r;
    vec3 cities=vec3(1.0,0.74,0.41)*lights+vec3(0.88,0.44,0.12)*glow;
    color+=cities*(1.0-lit)*(0.55+0.45*z);
  }
  // Estimate the reflective ocean from the deep blues of Blue Marble.
  // This is a material effect only. It never feeds any market or map layer.
  float water=clamp((day.b-day.r)*20.0,0.0,1.0)*clamp(1.12-day.r*4.0,0.0,1.0);
  float spec=clamp(2.0*z*light-lamp.z,0.0,1.0);
  spec*=spec;spec*=spec;spec*=spec;spec*=spec;
  color+=water*lit*(vec3(0.004,0.088,0.144)*(0.5+0.5*light)
       +vec3(0.11,0.19,0.20)*spec*(0.35+0.65*light));
  color+=vec3(0.009,0.036,0.079)+vec3(0.017,0.046,0.048)*lit;
  color+=atmosphere*vec3(0.107,0.345,0.59)*haze*(0.52+0.33*lit+0.15*light);
  color+=atmosphere*vec3(0.40,0.57,0.69)*rim*(0.48+0.52*lit);
  gl_FragColor=vec4(color*coverage,coverage);
}`
function gpu(image){
  const surface=document.createElement('canvas')
  const gl=surface.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true})
  if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<image.width) return null
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return null
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const pos=gl.getAttribLocation(program,'position')
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  const tex=gl.TEXTURE_2D
  function texture(unit,source,format){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(tex,gl.createTexture())
    gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.REPEAT)
    gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texImage2D(tex,0,format,format,gl.UNSIGNED_BYTE,source)
    gl.generateMipmap(tex)
    return gl.getError()===gl.NO_ERROR
  }
  if(!texture(0,image,gl.RGBA))return null
  // A complete black fallback keeps even WebGL 1 renderers usable before
  // downloading the optional image, and when its request fails.
  const blank=document.createElement('canvas')
  blank.width=blank.height=1
  if(!texture(1,blank,gl.LUMINANCE))return null
  gl.uniform1i(gl.getUniformLocation(program,'night'),1)
  const [center,radius,camera,lamp,atmosphere]=['center','radius','camera','lamp','atmosphere'].map(name=>gl.getUniformLocation(program,name))
  let lost=false,uploaded=false
  surface.addEventListener('webglcontextlost',()=>{lost=true})
  return function draw(ctx,w,h,cx,cy,r,lon,lat,light,moving,night,air=1){
    if(lost||gl.isContextLost())return false
    if(light[3]&&night&&!uploaded){
      // WebGL 1 needs power-of-two dimensions for wrapping and mipmaps.
      const source=resample(night,4096)
      const ok=texture(1,source,gl.LUMINANCE)
      source.width=source.height=0
      if(!ok)return false
      uploaded=true
    }
    const scale=Math.min(2,ctx.getTransform().a,Math.sqrt(3000000/(w*h)),4096/Math.max(w,h))
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale))
    if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H}
    gl.viewport(0,0,W,H)
    gl.uniform2f(center,cx*scale,H-cy*scale)
    gl.uniform1f(radius,r*scale)
    gl.uniform3f(camera,(lon%360)/360,Math.sin(lat*radians),Math.cos(lat*radians))
    gl.uniform4fv(lamp,light)
    gl.uniform1f(atmosphere,air)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(gl.isContextLost())return false
    ctx.drawImage(surface,0,0,W/scale,H/scale)
    return true
  }
}

function resample(image,width){
  const source=document.createElement('canvas')
  source.width=width;source.height=width/2
  const ctx=source.getContext('2d',{willReadFrequently:true})
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,0,0,width,width/2)
  return source
}

// The software renderer works on a bounded number of pixels. Night data
// uses the otherwise unused alpha channel, so no second copy is retained.
function software(image){
  const surface=document.createElement('canvas')
  const out=surface.getContext('2d',{willReadFrequently:true})
  const levels=new Map()
  function texture(width,night){
    let level=levels.get(width)
    if(!level){
      const tmp=resample(image,width)
      const data=tmp.getContext('2d').getImageData(0,0,width,width/2).data
      level={data,night:false}
      levels.set(width,level)
      tmp.width=tmp.height=0
    }
    if(night&&!level.night){
      const tmp=resample(night,width)
      const ctx=tmp.getContext('2d')
      // Read strips instead of materializing another 32 MB buffer on mobile.
      for(let y=0;y<width/2;y+=128){
        const strip=ctx.getImageData(0,y,width,128).data
        const base=4*y*width
        for(let i=0;i<strip.length;i+=4)level.data[base+i+3]=strip[i]
      }
      tmp.width=tmp.height=0;level.night=true
    }
    return level.data
  }
  let frame,last=''
  return function draw(ctx,w,h,cx,cy,r,lon,lat,light,moving,night,airAmount=1){
    const left=Math.max(0,cx-r),top=Math.max(0,cy-r)
    const sw=Math.min(w,cx+r)-left,sh=Math.min(h,cy+r)-top
    const scale=Math.min(1.5,Math.sqrt((moving?90000:540000)/(sw*sh)))
    const W=Math.ceil(sw*scale),H=Math.ceil(sh*scale)
    if(!frame||frame.width!==W||frame.height!==H){
      surface.width=W;surface.height=H;frame=out.createImageData(W,H)
    }
    const key=[w,h,cx,cy,r,lon,lat,scale,moving,...light,!!night,airAmount].join('/')
    if(last!==key){
      const width=r*scale<220?1024:r*scale<460?2048:image.naturalWidth
      const height=width/2,pixels=texture(width,night)
      const dst=frame.data,s=Math.sin(lat*radians),c=Math.cos(lat*radians)
      const [lx,ly,lz,solar]=light
      const u0=width*(.5+(lon%360)/360)+width,k=height/Math.PI
      dst.fill(0)
      for(let j=0;j<H;j++){
        const y=(cy-top-(j+.5)/scale)/r,y2=1-y*y
        if(y2<=0)continue
        const reach=r*Math.sqrt(y2),end=Math.min(W,Math.ceil((cx+reach-left)*scale))
        for(let i=Math.max(0,Math.floor((cx-reach-left)*scale));i<end;i++){
          const x=(left+(i+.5)/scale-cx)/r,z2=y2-x*x
          if(z2<0)continue
          const z=Math.sqrt(z2),u=u0+k*Math.atan2(x,z*c-y*s)-(moving?0:.5)
          const v=Math.max(0,Math.min(height-1,height/2-k*Math.asin(Math.max(-1,Math.min(1,y*c+z*s)))-(moving?0:.5)))
          const x0=Math.floor(u),y0=Math.floor(v),src=(y0*width+(x0&(width-1)))*4,d=(j*W+i)*4
          let pr=pixels[src],pg=pixels[src+1],pb=pixels[src+2],pv=pixels[src+3]
          if(!moving){
            // Interpolate across the date line, but clamp the two pole rows.
            const right=(y0*width+((x0+1)&(width-1)))*4,down=y0+1===height?0:4*width
            const fx=u-x0,fy=v-y0,a=(1-fx)*(1-fy),b=fx*(1-fy),e=(1-fx)*fy,f=fx*fy
            pr=pr*a+pixels[right]*b+pixels[src+down]*e+pixels[right+down]*f
            pg=pg*a+pixels[right+1]*b+pixels[src+down+1]*e+pixels[right+down+1]*f
            pb=pb*a+pixels[right+2]*b+pixels[src+down+2]*e+pixels[right+down+2]*f
            if(night)pv=pv*a+pixels[right+3]*b+pixels[src+down+3]*e+pixels[right+down+3]*f
          }
          const elevation=lx*x+ly*y+lz*z,sun=Math.max(0,elevation)
          const haze=(1-z)*(1-z),rim=haze*haze*haze*haze
          let red=.40+.74*sun,green=red,blue=red,dusk=0,lit=1,cities=0
          if(solar){
            // Same smoothstep, tint and atmospheric glow as the shader.
            const t=Math.max(0,Math.min(1,(elevation+.15)/.28))
            lit=t*t*(3-2*t)
            dusk=4*lit*(1-lit)*(.62+haze)
            red=.10+.66*lit+.4*sun
            green=.19+.57*lit+.4*sun
            blue=.29+.47*lit+.4*sun
            if(night)cities=pv*(1-lit)*(.55+.45*z)
          }
          const water=Math.max(0,Math.min(1,(pb-pr)/12.75))*Math.max(0,Math.min(1,1.12-pr/63.75))*lit
          let spec=Math.max(0,Math.min(1,2*z*sun-lz))
          spec*=spec;spec*=spec;spec*=spec;spec*=spec
          spec*=water*(.35+.65*sun)
          const sea=water*(.5+.5*sun),air=airAmount*haze*(.52+.33*lit+.15*sun),edge=airAmount*rim*(.48+.52*lit)
          dst[d]=pr*red+2+4*lit+27*air+102*edge+59*dusk+1*sea+28*spec+1.65*cities
          dst[d+1]=pg*green+9+12*lit+88*air+145*edge+25*dusk+22*sea+48*spec+1.04*cities
          dst[d+2]=pb*blue+20+12*lit+150*air+176*edge+9*dusk+37*sea+51*spec+.48*cities
          dst[d+3]=255*Math.min(1,z2*r*scale*.5+.5)
        }
      }
      out.putImageData(frame,0,0);last=key
    }
    ctx.drawImage(surface,left,top,W/scale,H/scale)
  }
}

export async function createSphere(onReady){
  const image=new Image()
  image.src='./earth-texture.jpg'
  await image.decode()
  let accelerated,backup,night,requested=false
  async function loadNight(){
    requested=true
    const lights=new Image()
    lights.src='./earth-night.jpg'
    try{await lights.decode()}catch{return}
    night=lights
    onReady?.()
  }
  try{accelerated=gpu(image)}catch{accelerated=null}
  return function draw(ctx,w,h,cx,cy,r,lon,lat,sunTime,moving=false,air=1){
    if(!(w>0&&h>0&&r>0))return
    const lamp=Number.isFinite(sunTime)?[...sunDirection(Math.floor(sunTime/1000)*1000,lon,lat),1]:studio
    if(lamp[3]&&!requested)loadNight()
    if(accelerated){
      try{if(accelerated(ctx,w,h,cx,cy,r,lon,lat,lamp,moving,night,air))return}catch{}
      accelerated=null
    }
    backup??=software(image)
    backup(ctx,w,h,cx,cy,r,lon,lat,lamp,moving,night,air)
  }
}
