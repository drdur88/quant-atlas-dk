// Orthographic ray/sphere intersection. The screen basis points east, north
// and towards the viewer. Undo the camera latitude before adding longitude.
const radians=Math.PI/180
const vertex=`
attribute vec2 position;
void main(){ gl_Position=vec4(position,0.,1.); }`
const fragment=`
precision highp float;
uniform vec2 center;
uniform float radius;
uniform vec3 camera; // longitude in turns, sin(latitude), cos(latitude)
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
  float light=clamp(dot(n,vec3(-0.385,0.395,0.834)),0.0,1.0);
  float limb=1.0-z;
  float haze=limb*limb;
  vec3 color=day*(0.39+0.80*light)+vec3(0.008,0.034,0.076);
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
  const [center,radius,camera]=['center','radius','camera'].map(name=>gl.getUniformLocation(program,name))
  let lost=false
  surface.addEventListener('webglcontextlost',()=>{lost=true})
  return function draw(ctx,w,h,cx,cy,r,lon,lat){
    if(lost||gl.isContextLost())return false
    const scale=Math.min(2,ctx.getTransform().a,Math.sqrt(3000000/(w*h)),4096/Math.max(w,h))
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale))
    if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H}
    gl.viewport(0,0,W,H)
    gl.uniform2f(center,cx*scale,H-cy*scale)
    gl.uniform1f(radius,r*scale)
    gl.uniform3f(camera,(lon%360)/360,Math.sin(lat*radians),Math.cos(lat*radians))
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
  const width=2048,height=width/2
  surface.width=width;surface.height=height
  out.drawImage(image,0,0,width,height)
  const pixels=out.getImageData(0,0,width,height).data
  let frame,last=''
  return function draw(ctx,w,h,cx,cy,r,lon,lat){
    const left=Math.max(0,cx-r),top=Math.max(0,cy-r)
    const sw=Math.min(w,cx+r)-left,sh=Math.min(h,cy+r)-top
    const scale=Math.min(1.5,Math.sqrt(280000/(sw*sh)))
    const W=Math.ceil(sw*scale),H=Math.ceil(sh*scale)
    if(!frame||frame.width!==W||frame.height!==H){
      surface.width=W;surface.height=H;frame=out.createImageData(W,H)
    }
    const key=[w,h,cx,cy,r,lon,lat].join('/')
    if(last!==key){
      const dst=frame.data,s=Math.sin(lat*radians),c=Math.cos(lat*radians)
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
          const light=Math.max(0,-.385*x+.395*y+.834*z),power=.39+.8*light
          const haze=(1-z)*(1-z),rim=haze*haze*haze*haze
          dst[d]=pixels[src]*power+2+18*haze+51*rim
          dst[d+1]=pixels[src+1]*power+9+68*haze+97*rim
          dst[d+2]=pixels[src+2]*power+19+116*haze+112*rim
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
  return function draw(ctx,w,h,cx,cy,r,lon,lat){
    if(!(w>0&&h>0&&r>0))return
    if(accelerated){
      try{if(accelerated(ctx,w,h,cx,cy,r,lon,lat))return}catch{}
      accelerated=null
    }
    backup??=software(image)
    backup(ctx,w,h,cx,cy,r,lon,lat)
  }
}
