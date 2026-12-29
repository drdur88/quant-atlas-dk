// A temporary lower-complexity view of the existing quantized TopoJSON.
// Preserve shared arc endpoints, closed-arc vertex minimum, topology references and source
// coordinates. Never use this derivative for country lookup or saved data.
export function simplifyTopology(topology,tolerance=.12){
  if(!topology?.transform||!Array.isArray(topology.arcs)||!Number.isFinite(tolerance)||tolerance<=0)return topology
  const [sx,sy]=topology.transform.scale
  const tolerance2=tolerance*tolerance
  function simplify(arc){
    if(arc.length<5)return arc
    let x=0,y=0
    const points=arc.map(([dx,dy])=>[x+=dx,y+=dy])
    const keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1
    const stack=[[0,points.length-1]]
    while(stack.length){
      const [start,end]=stack.pop(),a=points[start],b=points[end]
      const vx=(b[0]-a[0])*sx,vy=(b[1]-a[1])*sy,den=vx*vx+vy*vy
      let max=tolerance2,index=-1
      for(let i=start+1;i<end;i++){
        const px=(points[i][0]-a[0])*sx,py=(points[i][1]-a[1])*sy
        const t=den?Math.max(0,Math.min(1,(px*vx+py*vy)/den)):0
        const d=(px-t*vx)**2+(py-t*vy)**2
        if(d>max){max=d;index=i}
      }
      if(index!==-1){keep[index]=1;stack.push([start,index],[index,end])}
    }
    const selected=points.filter((_,i)=>keep[i]);const closed=points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1]
    // Tiny island rings are kept intact; do not turn an area into a line.
    if(closed&&selected.length<4)return arc
    let prevX=0,prevY=0
    return selected.map(([qx,qy])=>{const delta=[qx-prevX,qy-prevY];prevX=qx;prevY=qy;return delta})
  }
  return {...topology,arcs:topology.arcs.map(simplify)}
}

// One exact settled projection, not a second simplified dataset. Object identity
// and the full camera/viewport key invalidate all paths; no rounded coordinates.
// A moving frame uses the original direct painter to avoid allocation churn.
export function projectedPathCache(build, Path=globalThis.Path2D){
  let key='',cache=new WeakMap()
  return (item,view,moving=false)=>{
    if(moving||typeof Path!=='function'||!item)return null
    const next=view.join(',')
    if(key!==next){key=next;cache=new WeakMap()}
    let saved=cache.get(item)
    if(!saved){saved=new Path();build(item,saved);cache.set(item,saved)}
    return saved
  }
}
