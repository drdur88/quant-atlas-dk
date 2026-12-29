// Bounded spherical polygon measurement. No inference about terrain, routes,
// property lines or either side of an arbitrary giant polygon.
export const MEAN_RADIUS_KM=6371.0088
const rad=Math.PI/180
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>a.map(x=>x/Math.hypot(...a))
const vec=({lon,lat})=>[Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)]
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const det=(a,b)=>a[0]*b[1]-a[1]*b[0]
const tol=1e-10
const orient=(a,b,c)=>det(sub(b,a),sub(c,a))/Math.hypot(...sub(b,a))
const sign=v=>Math.abs(v)<=tol?0:Math.sign(v)
const inside=(a,b,p)=>a.every((x,i)=>p[i]>=Math.min(x,b[i])-tol&&p[i]<=Math.max(x,b[i])+tol)
function intersects(a,b,c,d){
 const x=sign(orient(a,b,c)),y=sign(orient(a,b,d)),z=sign(orient(c,d,a)),w=sign(orient(c,d,b))
 return x*y<0&&z*w<0||!x&&inside(a,b,c)||!y&&inside(a,b,d)||!z&&inside(c,d,a)||!w&&inside(c,d,b)
}
const bad=reason=>({valid:false,reason})
// Require a conservative cap: each vertex must lie under 85° from the
// normalized mean. This rejects antipodes, large/ambiguous regions and some
// otherwise valid hemisphere polygons. Gnomonic projection of every short
// great-circle edge in this cap is a straight line. No longitude unwrap needed.
export function sphericalArea(points){
 if(!Array.isArray(points)||points.length<3||points.length>12||
    !points.every(p=>p&&Number.isFinite(p.lon)&&Number.isFinite(p.lat)&&Math.abs(p.lon)<=180&&Math.abs(p.lat)<=90))return bad('points')
 const v=points.map(vec),n=v.length
 // Treat vertices closer than one metre as duplicate, including closing
 // repetition; the tool closes last→first itself.
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)
  if(Math.hypot(...sub(v[i],v[j]))<=1/(MEAN_RADIUS_KM*1000))return bad('duplicate')
 const sum=v.reduce((s,a)=>s.map((x,i)=>x+a[i]),[0,0,0])
 if(Math.hypot(...sum)<1e-8)return bad('extent')
 const center=unit(sum)
 if(v.some(a=>dot(center,a)<=Math.sin(5*rad)))return bad('extent')
 const x=unit(cross(Math.abs(center[2])<.9?[0,0,1]:[1,0,0],center)),y=cross(center,x)
 const p=v.map(a=>[dot(a,x)/dot(a,center),dot(a,y)/dot(a,center)])
 for(let i=0;i<n;i++){
  const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n]
  // Reject collinear or effectively collinear consecutive turns, including
  // backtracking; users may remove redundant vertices with Undo.
  const ab=sub(b,a),bc=sub(c,b)
  if(Math.abs(det(ab,bc))/(Math.hypot(...ab)*Math.hypot(...bc))<=tol)return bad('flat')
  for(let j=i+1;j<n;j++){
   if(j===i+1||(i===0&&j===n-1))continue
   if(intersects(b,c,p[j],p[(j+1)%n]))return bad('intersection')
  }
 }
 // Signed solid angle of center/a/b triangles. The center need not be
 // inside a concave polygon; signed triangles cancel outside the boundary.
 let angle=0,perimeter=0
 for(let i=0;i<n;i++){
  const a=v[i],b=v[(i+1)%n]
  angle+=2*Math.atan2(dot(center,cross(a,b)),1+dot(center,a)+dot(a,b)+dot(b,center))
  perimeter+=Math.atan2(Math.hypot(...cross(a,b)),dot(a,b))*MEAN_RADIUS_KM
 }
 angle=Math.abs(angle)
 // Reject an ill-conditioned tiny result (<~41 m²) or a hemisphere or more.
 if(!Number.isFinite(angle)||angle<=1e-12||angle>=2*Math.PI)return bad('flat')
 return {valid:true,km2:angle*MEAN_RADIUS_KM**2,perimeter}
}
