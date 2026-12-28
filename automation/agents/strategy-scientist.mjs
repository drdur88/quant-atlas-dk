import {knowledge} from './knowledge.mjs'
const policy=knowledge.strategyScientist
// Fixed, nonnegative combination of the historical median and three features.
// Fit by projected gradient on mean squared error, with a small L2 penalty.
// The convex constraint makes SHAP exact without clipping negative outputs.
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2]
const median=a=>{
  const s=a.slice().sort((x,y)=>x-y),n=s.length
  return (s[Math.floor(n/2)]+s[Math.floor((n-1)/2)])/2
}
function project(v){
  const pos=v.map(x=>Math.max(0,x))
  if(pos.reduce((s,x)=>s+x,0)<=1)return pos
  const sorted=pos.slice().sort((a,b)=>b-a)
  let cutoff=sorted[0]-1
  for(let i=1;i<sorted.length&&sorted[i]>cutoff;i++)cutoff=(cutoff*i+sorted[i])/(i+1)
  return pos.map(x=>Math.max(0,x-cutoff))
}

export function fitStrategy(data,features){
  if(data.length<policy.minTrainingRows)throw Error('For kort træningsperiode')
  const baseline=median(data.map(r=>r.actual))
  const center=features.map((_,j)=>{
    const col=data.map(r=>r.x[j]).filter(Number.isFinite)
    if(!col.length)throw Error('Mangler træningsdata')
    return mean(col)
  })
  // Peer holidays are filled from the training period only. Preserve the count.
  const fill=x=>x.map((v,j)=>v??center[j])
  const background=data.map(r=>fill(r.x))
  const gram=[[0,0,0],[0,0,0],[0,0,0]],rhs=[0,0,0]
  for(let i=0;i<data.length;i++){
    const a=background[i].map(v=>v-baseline)
    for(let j=0;j<3;j++){
      rhs[j]+=a[j]*(data[i].actual-baseline)
      for(let k=0;k<3;k++)gram[j][k]+=a[j]*a[k]
    }
  }
  const trace=gram[0][0]+gram[1][1]+gram[2][2]
  const penalty=policy.penaltyFraction*trace
  let weights=[0,0,0]
  for(let step=0;step<policy.gradientSteps&&trace>0;step++){
    weights=project(weights.map((w,j)=>w+(rhs[j]-dot(gram[j],weights)-penalty*w)/(trace+penalty)))
  }
  const predict=row=>baseline+dot(weights,row.map(v=>v-baseline))
  const x=fill(features)
  return {prediction:predict(x),baseline,features:x,weights,center,background,intercept:predict(center)}
}

// A forecast at t concerns the move from t+1 to t+2. The outcome of the
// immediately preceding origin is still unknown. Purge it at each refit.
export function walkForward(rows,start,end=rows.length){
  const result=[]
  for(let i=start;i<end;i++){
    const r=rows[i]
    const train=rows.slice(0,i).filter(p=>p.time<=r.origin)
    const {prediction,baseline}=fitStrategy(train,r.x)
    result.push({origin:r.origin,time:r.time,actual:r.actual,prediction,baseline,imputed:r.x[2]==null})
  }
  return result
}
export function errors(rows){
  const mae=mean(rows.map(r=>Math.abs(r.prediction-r.actual)))
  const reference=mean(rows.map(r=>Math.abs(r.baseline-r.actual)))
  return {mae,reference,gain:reference-mae}
}
