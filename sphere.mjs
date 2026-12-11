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
const studio=[-.385,.395,.834,0]
const vertex=`
attribute vec2 position;
void main(){ gl_Position=vec4(position,0.,1.); }`
const fragment=`
precision highp float;
uniform vec2 center;
uniform float radius;
uniform vec3 camera; // longitude in turns, sin(latitude), cos(latitude)
uniform vec4 lamp; // screen-space direction and solar mode flag
uniform sampler2D earth;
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
  vec3 day=texture2D(earth,vec2(u,v)).rgb;
  vec3 n=vec3(p,z);
  float elevation=dot(n,lamp.xyz);
  float light=clamp(elevation,0.0,1.0);
  float limb=1.0-z;
  float haze=limb*limb;
  vec3 color;
  if(lamp.w>0.5){
    // Soft twilight around the geometric terminator. Retain the same
    // terrain after dark with a cool tint so coasts remain readable.
    float lit=smoothstep(-0.15,0.13,elevation);
    float dusk=4.0*lit*(1.0-lit);
    vec3 gain=mix(vec3(0.24,0.35,0.46),vec3(0.76),lit)+0.43*light;
    color=day*gain+vec3(0.008,0.034,0.076);
    color+=vec3(0.18,0.085,0.032)*dusk*(0.62+haze);
  }else{
    color=day*(0.39+0.80*light)+vec3(0.008,0.034,0.076);
  }
  color+=vec3(0.085,0.32,0.55)*haze*(0.7+0.3*light);
  color+=vec3(0.20,0.38,0.44)*haze*haze*haze*haze;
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
  gl.bindTexture(tex,gl.createTexture())
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.REPEAT)
  gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.generateMipmap(tex)
  if(gl.getError()!==gl.NO_ERROR)return null
  const [center,radius,camera,lamp]=['center','radius','camera','lamp'].map(name=>gl.getUniformLocation(program,name))
  let lost=false
  surface.addEventListener('webglcontextlost',()=>{lost=true})
  return function draw(ctx,w,h,cx,cy,r,lon,lat,light){
    if(lost||gl.isContextLost())return false
    const scale=Math.min(2,ctx.getTransform().a,Math.sqrt(3000000/(w*h)),4096/Math.max(w,h))
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale))
    if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H}
    gl.viewport(0,0,W,H)
    gl.uniform2f(center,cx*scale,H-cy*scale)
    gl.uniform1f(radius,r*scale)
    gl.uniform3f(camera,(lon%360)/360,Math.sin(lat*radians),Math.cos(lat*radians))
    gl.uniform4fv(lamp,light)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(gl.isContextLost())return false
    ctx.drawImage(surface,0,0,W/scale,H/scale)
    return true
  }
}

// A bounded software path for browsers without accelerated WebGL. Rasterize
// only the visible disc and reuse its image buffer as the user drags.
function software(image){
  const surface=document.createElement('canvas')
  const out=surface.getContext('2d',{willReadFrequently:true})
  // Use smaller copies of the power-of-two texture for the distant globe.
  // Only allocate the full 4096px image if someone actually zooms in.
  const levels=new Map()
  function texture(width){
    if(!levels.has(width)){
      const tmp=document.createElement('canvas')
      tmp.width=width;tmp.height=width/2
      const source=tmp.getContext('2d',{willReadFrequently:true})
      source.imageSmoothingQuality='high'
      source.drawImage(image,0,0,width,width/2)
      levels.set(width,source.getImageData(0,0,width,width/2).data)
      tmp.width=tmp.height=0
    }
    return levels.get(width)
  }
  let frame,last=''
  return function draw(ctx,w,h,cx,cy,r,lon,lat,light,moving){
    const left=Math.max(0,cx-r),top=Math.max(0,cy-r)
    const sw=Math.min(w,cx+r)-left,sh=Math.min(h,cy+r)-top
    const scale=Math.min(1.5,Math.sqrt((moving?90000:280000)/(sw*sh)))
    const W=Math.ceil(sw*scale),H=Math.ceil(sh*scale)
    if(!frame||frame.width!==W||frame.height!==H){
      surface.width=W;surface.height=H;frame=out.createImageData(W,H)
    }
    const key=[w,h,cx,cy,r,lon,lat,scale,...light].join('/')
    if(last!==key){
      const width=r*scale<220?1024:r*scale<460?2048:image.naturalWidth
      const height=width/2,pixels=texture(width)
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
          const z=Math.sqrt(z2),u=(u0+k*Math.atan2(x,z*c-y*s))&(width-1)
          const v=Math.max(0,Math.min(height-1,Math.floor(height/2-k*Math.asin(Math.max(-1,Math.min(1,y*c+z*s))))))
          const src=(v*width+u)*4,d=(j*W+i)*4
          const elevation=lx*x+ly*y+lz*z,sun=Math.max(0,elevation)
          const haze=(1-z)*(1-z),rim=haze*haze*haze*haze
          const air=haze*(.7+.3*sun)
          let red=.39+.8*sun,green=red,blue=red,dusk=0
          if(solar){
            // Same smoothstep, tint and atmospheric glow as the shader.
            const t=Math.max(0,Math.min(1,(elevation+.15)/.28))
            const lit=t*t*(3-2*t),power=.43*sun
            dusk=4*lit*(1-lit)*(.62+haze)
            red=.24+.52*lit+power
            green=.35+.41*lit+power
            blue=.46+.30*lit+power
          }
          dst[d]=pixels[src]*red+2+22*air+51*rim+46*dusk
          dst[d+1]=pixels[src+1]*green+9+82*air+97*rim+22*dusk
          dst[d+2]=pixels[src+2]*blue+19+140*air+112*rim+8*dusk
          dst[d+3]=255*Math.min(1,z2*r*scale*.5+.5)
        }
      }
      out.putImageData(frame,0,0);last=key
    }
    ctx.drawImage(surface,left,top,W/scale,H/scale)
  }
}

export async function createSphere(){
  const image=new Image()
  image.src='./earth-texture.jpg'
  await image.decode()
  let accelerated,backup
  try{accelerated=gpu(image)}catch{accelerated=null}
  return function draw(ctx,w,h,cx,cy,r,lon,lat,sunTime,moving=false){
    if(!(w>0&&h>0&&r>0))return
    const lamp=Number.isFinite(sunTime)?[...sunDirection(Math.floor(sunTime/1000)*1000,lon,lat),1]:studio
    if(accelerated){
      try{if(accelerated(ctx,w,h,cx,cy,r,lon,lat,lamp))return}catch{}
      accelerated=null
    }
    backup??=software(image)
    backup(ctx,w,h,cx,cy,r,lon,lat,lamp,moving)
  }
}
