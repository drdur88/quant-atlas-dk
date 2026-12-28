// The last value is the observation. The preceding 20 form a sample (n - 1).
export function sampleSignal(points){
  if(points.length<21)return null
  const values=points.slice(-21).map(p=>p[1])
  if(!values.every(Number.isFinite))return null
  const last=values.pop()
  const mean=values.reduce((sum,value)=>sum+value,0)/values.length
  const sigma=Math.sqrt(values.reduce((sum,value)=>sum+(value-mean)**2,0)/(values.length-1))
  const z=sigma<1e-12*Math.max(1,Math.abs(mean))?null:(last-mean)/sigma
  return {mean,sigma,z}
}
