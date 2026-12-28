import {knowledge} from './knowledge.mjs'
const policy=knowledge.quantAuditor
import {isDeepStrictEqual} from 'node:util'
import {runLab} from '../../lab-engine.mjs'
import {score} from '../../energy-model.mjs'

const hour=3600000
const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=policy.comparisonTolerance*Math.max(1,Math.abs(a),Math.abs(b))
const point=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])

// Independent of sampleSignal. Pairwise squared differences give sample
// variance without subtracting the mean calculated by the production code.
function reference(points){
  const values=points.slice(-policy.zLookback-1,-1).map(p=>p[1])
  let mean=0, sum=0
  for(const [i,x] of values.entries()){
    mean+=(x-mean)/(i+1)
    for(let j=0;j<i;j++)sum+=(x-values[j])**2
  }
  const sigma=Math.sqrt(sum/(policy.zLookback*(policy.zLookback-1)))
  const z=sigma<1e-12*Math.max(1,Math.abs(mean))?null:(points.at(-1)[1]-mean)/sigma
  return {mean,sigma,z}
}

// The last interval settles fees. Compare the earlier rows in full, then
// perturb both unknown prices around the last decision and compare only
// information that should already be fixed at that decision time.
export function checkBacktest(points,strategy,run=runLab){
  const options={strategy,lookback:policy.zLookback,fee:10}
  const full=run(points,options).rows
  const prefix=points.slice(0,Math.max(policy.minBacktestRows,Math.floor(points.length*0.8)))
  const earlier=run(prefix,options).rows
  const altered=prefix.map(([t,v],i)=>[t,i===prefix.length-2?v*1.3:i===prefix.length-1?v*0.8:v])
  const replay=run(altered,options).rows
  const decision=({decisionTime,entryTime,signal,position,features,explanation})=>
    ({decisionTime,entryTime,signal,position,features,explanation})
  const consistent=earlier.length>1&&full.length===points.length-60&&earlier.length===prefix.length-60&&
    full.slice(1).every((r,i)=>r.decisionTime===points[i+59][0]&&r.entryTime===points[i+60][0]&&
      r.time===points[i+61][0]&&Number.isFinite(r.signal)&&r.position>=0&&r.position<=1)&&
    isDeepStrictEqual(earlier.slice(0,-1),full.slice(0,earlier.length-1))&&
    isDeepStrictEqual(decision(earlier.at(-1)),decision(full[earlier.length-1]))&&
    isDeepStrictEqual(decision(earlier.at(-1)),decision(replay.at(-1)))
  return {consistent,rows:full}
}

export function auditQuant({snapshot,energy,now=Date.now()}){
  const metrics={signals:0,energyScores:0,comparisons:0,backtests:0}
  const findings=[]
  const report=(severity,code,feedId,message,action)=>findings.push({
    agent:'Quant Auditor',severity,code,...(Number.isInteger(feedId)?{feedId}:{}),message,action
  })
  const at=Number.isFinite(snapshot?.now)?Math.min(snapshot.now,now):now
  const feeds=Array.isArray(snapshot?.feeds)?snapshot.feeds.filter(Boolean):[]
  for(const f of feeds){
    const s=f.insight
    if(!['normal','high','low','flat'].includes(s?.state)&&s?.z==null)continue
    const points=Array.isArray(f.points)?f.points.slice(-policy.zLookback-1):[]
    const invalid=points.length!==policy.zLookback+1||points.some((p,i)=>!point(p)||p[0]>at||
      (i>0&&(p[0]<=points[i-1][0]||(f.kind==='close'&&p[0]-points[i-1][0]!==hour))))
    if(invalid||f.status!=='ok'||f.seriesType==='reference'){
      report('critical','unsafe-signal',f.id,'Et signal bygger på utilgængelige, ufuldstændige eller fremtidige data.',
        'Kontrollér status, lukketid og de seneste 21 observationer, før signalet vises.')
      continue
    }
    metrics.signals++
    const {mean,sigma,z}=reference(points)
    // Either side of an exact boundary can differ by one rounding step.
    const cutoff=z!==null&&Math.abs(Math.abs(z)-policy.zThreshold)<1e-10?s.z:z
    const state=z===null?'flat':cutoff>=policy.zThreshold?'high':cutoff<=-policy.zThreshold?'low':'normal'
    if(!close(s.mean,mean)||s.state!==state||(z===null?s.z!=null:!close(s.z,z)||!close(s.sigma,sigma))){
      report('critical','signal-mismatch',f.id,'Det publicerede signal afviger fra en uafhængig beregning.',
        'Kontrollér middelværdi, stikprøvespredning og signalgrænser ud fra de 20 foregående observationer.')
    }
  }

  for(const group of Object.values(energy?.groups??{})){
    for(const item of Array.isArray(group?.items)?group.items:[]){
      if(!Array.isArray(item?.points)||!item.points.every(point))continue
      const points=item.points.filter(p=>p[0]<=at).slice(-policy.zLookback-1)
      if(points.length<policy.zLookback+1)continue
      const feedId=({WTI:11,DK1:23})[item.id]
      const {z}=reference(points)
      const actual=score(item.points,at)
      metrics.energyScores++
      if(!(actual===null&&z===null)&&!close(actual,z)){
        report('critical','energy-score',feedId,'En z-score i Energi afviger fra beregningen ved udtrækkets tidspunkt.',
          'Udelad fremtidige leveringspriser og kontrollér stikprøvens standardafvigelse.')
      }
      const f=feeds.find(f=>f.id===feedId)
      if(f?.status!=='ok'||!Array.isArray(f.points)||f.points.length<policy.zLookback+1||!f.points.slice(-policy.zLookback-1).every(point))continue
      if(f.points.at(-1)[0]!==points.at(-1)[0]||item.unit!==f.unit)continue
      metrics.comparisons++
      if(!points.every(([t,v],i)=>t===f.points.at(i-policy.zLookback-1)[0]&&close(v,f.points.at(i-policy.zLookback-1)[1]))){
        report('warning','energy-inputs',feedId,'Marked og Energi bruger forskellige observationer for samme slutdato.',
          'Sammenlign kildernes revisioner og hentetider, før de to signaler sammenholdes.')
      }
    }
  }

  // Quant Lab uses uninterrupted, positive prices from these instruments.
  let error=0, baseline=0, forecasts=0
  for(const f of feeds){
    if(f.status!=='ok'||![15,92,93,28,53,33,50,27].includes(f.id)||!Array.isArray(f.points))continue
    const p=f.points.slice(-150)
    let start=p.length
    while(start>0){
      const row=p[start-1]
      if(!point(row)||row[0]>at||row[1]<=0)break
      if(start<p.length){
        const dt=p[start][0]-row[0]
        if(f.kind==='close'?dt!==hour:dt<=0||dt>7*24*hour)break
      }
      start--
    }
    const available=p.slice(start)
    if(available.length<policy.minBacktestRows)continue
    for(const strategy of ['trend','momentum','ridge']){
      metrics.backtests++
      try{
        const {consistent,rows}=checkBacktest(available,strategy)
        if(!consistent){
          report('critical','lab-lookahead',f.id,'Strategien '+strategy+' bestod ikke kontrollen for fremtidige oplysninger.',
            'Kontrollér rækkefølgen af signal, handel og afkast samt træningsvinduet i Quant Lab.')
        }else if(strategy==='ridge'){
          // Walk-forward forecasts target the gross return after entry.
          // Pool absolute errors by interval, with a zero-return benchmark.
          for(let i=1;i<rows.length;i++){
            const realized=rows[i].price/rows[i-1].price-1
            error+=Math.abs(rows[i].signal-realized)
            baseline+=Math.abs(realized)
            forecasts++
          }
        }
      }catch{
        report('critical','lab-execution',f.id,'Quant Lab kunne ikke gennemføre kontrollen af '+strategy+'.',
          'Genskab testen med de seneste sammenhængende kurser og kontrollér beregningerne.')
      }
    }
  }
  metrics.ridgeForecasts=forecasts
  if(forecasts){
    metrics.ridgeMaeBps=Number((10000*error/forecasts).toFixed(3))
    metrics.zeroMaeBps=Number((10000*baseline/forecasts).toFixed(3))
  }
  return {findings,metrics}
}
