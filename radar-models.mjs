// One time series per fit. Train on observations before the five-step detection
// window, including when replaying an older snapshot. Never use a pooled clock.
export const ALERT_SCORE = 65
// The arena evaluates each of these indices against the same fixed threshold.
export const arenaNames = ['Samlet score','Robust z','CUSUM','Isolation Forest','Local Outlier Factor']
const WINDOW = 5, HISTORY = 64, MIN_POINTS = 25
const TREES = 24, NEIGHBOURS = 5
const weights = [.35, .20, .20, .25]
const methods = ['Afvigelse i seneste trin', 'Skift i niveau · CUSUM', 'Isolation Forest', 'Local Outlier Factor']
const features = ['Seneste ændring', 'Vedvarende skift', 'Udsving over fem trin']
const mean = xs => xs.reduce((sum, v) => sum + v, 0) / xs.length
const median = xs => {
  const sorted = xs.slice().sort((x,y) => x-y)
  return (sorted[(sorted.length-1)>>1] + sorted[sorted.length>>1]) / 2
}
const percent = fraction => Math.min(1, Math.max(0, fraction))*100
const da = x => x.toLocaleString('da-DK', {maximumFractionDigits:2})

function series(feed) {
  const observations = new Map()
  for (const p of Array.isArray(feed?.points) ? feed.points : []) {
    if (Array.isArray(p) && Number.isFinite(p[0]) && Math.abs(p[0]) <= 8.64e15 &&
        Number.isFinite(p[1]) && Math.abs(p[1]) < 1e100) observations.set(p[0],p[1])
  }
  return [...observations].sort((a,b) => a[0]-b[0])
}

// The most recent five standardized differences enter a pair of finite-window
// cumulative sums. Clipping each step limits the effect of a lone outlier.
function vector(steps) {
  let up=0, down=0
  for (const step of steps) {
    const z = Math.max(-3,Math.min(3,step))
    up = Math.max(0,up+z-.5)
    down = Math.min(0,down+z+.5)
  }
  return [steps.at(-1), (up >= -down ? up : down)/Math.sqrt(WINDOW),
    Math.sqrt(mean(steps.map(v => v*v)))]
}

// Mean unsuccessful BST search length for an external node of size n.
const pathCost = [0,0]
for (let n=2; n<=HISTORY; n++) pathCost[n] = pathCost[n-1]+2/n

function isolationForest(rows) {
  // Repeatable samples without replacement, and an independent threshold
  // between the observed min and max on a randomly chosen varying coordinate.
  let seed=7717
  const random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296
  const size=Math.min(32,rows.length), depthLimit=Math.ceil(Math.log2(size))
  function grow(sample,depth) {
    const stop = depth+pathCost[sample.length]
    if (sample.length<=1 || depth>=depthLimit) return stop
    const lo=sample[0].slice(), hi=lo.slice(), cols=[]
    for (let j=0; j<lo.length; j++) {
      for (const row of sample) {
        lo[j]=Math.min(lo[j],row[j])
        hi[j]=Math.max(hi[j],row[j])
      }
      if (hi[j]>lo[j]) cols.push(j)
    }
    if (!cols.length) return stop
    const j=cols[Math.floor(random()*cols.length)]
    const split=lo[j]+random()*(hi[j]-lo[j])
    const left=[],right=[]
    for (const row of sample) (row[j]<=split ? left:right).push(row)
    if (!right.length) return stop
    return {j,split,left:grow(left,depth+1),right:grow(right,depth+1)}
  }
  const trees=Array.from({length:TREES},()=>{
    const sample=rows.slice()
    for (let i=0; i<size; i++) {
      const j=i+Math.floor(random()*(sample.length-i))
      const a=sample[i]
      sample[i]=sample[j]
      sample[j]=a
    }
    return grow(sample.slice(0,size),0)
  })
  return query=>{
    let total=0
    for (let node of trees) {
      while (typeof node!=='number') node=query[node.j]<=node.split ? node.left : node.right
      total+=node
    }
    return 2**(-total/TREES/pathCost[size])
  }
}

// Novelty LOF: fit reachability distances and densities only on prior rows.
// Include all ties at the kth distance. Bound densities for identical points.
function localOutlierFactor(rows) {
  function near(q,exclude=-1) {
    const distances=rows.map((r,i)=>i===exclude ? Infinity :
      Math.sqrt((q[0]-r[0])**2+(q[1]-r[1])**2+(q[2]-r[2])**2))
    const radius=distances.slice().sort((x,y)=>x-y)[NEIGHBOURS-1]
    const ids=[]
    distances.forEach((v,i)=>{if(v<=radius)ids.push(i)})
    return {ids,distances,radius}
  }
  const neighbours=rows.map(near)
  const density=({ids,distances})=>1/Math.max(1e-9,mean(ids.map(i=>Math.max(distances[i],neighbours[i].radius))))
  const fitted=neighbours.map(density)
  return query=>{
    const n=near(query)
    return mean(n.ids.map(i=>fitted[i])) / density(n)
  }
}

function fit(points) {
  const tail=points.slice(-HISTORY-WINDOW-1)
  const changes=tail.slice(1).map((p,i)=>p[1]-tail[i][1])
  const reference=changes.slice(0,-WINDOW)
  const center=median(reference)
  const mad=1.4826*median(reference.map(x=>Math.abs(x-center)))
  const mu=mean(reference)
  const sd=Math.sqrt(mean(reference.map(x=>(x-mu)**2)))
  const floor=Math.max(1e-100,...tail.slice(0,-WINDOW).map(p=>Math.abs(p[1])))*1e-12
  const scale=mad>floor ? mad : Math.max(sd,floor)
  const scaleMethod=mad>floor ? 'MAD' : sd>floor ? 'standardafvigelse' : 'numerisk minimum'
  const z=x=>(x-center)/scale
  const standard=x=>Math.max(-12,Math.min(12,z(x)))
  const train=reference.map(standard)
  const rows=[]
  for (let i=WINDOW; i<=train.length; i++) rows.push(vector(train.slice(i-WINDOW,i)))
  const forest=isolationForest(rows), lof=localOutlierFactor(rows)
  const previous=tail.at(-2)[1]
  const recent=changes.slice(-WINDOW,-1).map(standard)
  const project=value=>vector([...recent,standard(value-previous)])
  function evaluate(input) {
    const isolation=forest(input), local=lof(input)
    // Fixed, monotone display scales. These are unitless indices, not p-values.
    const scores=[percent(Math.abs(input[0])/4), percent(Math.abs(input[1])/3),
      percent((isolation-.50)/.20), percent((local-1)/1.25)]
    const score=scores.reduce((result,s,i)=>result+s*weights[i],0)
    return {score,scores,isolation,local}
  }
  const [time,value]=tail.at(-1)
  const input=project(value), result=evaluate(input)
  const details={time,value,previous,change:value-previous,z:z(value-previous),median:center,
    referenceCount:reference.length,scale,scaleMethod,score:result.score,flag:result.score>=ALERT_SCORE}
  return {details,rows,input,result,project,evaluate}
}

// Prefix-only score for the arena. All five-step inputs and the outcome
// definition are frozen before the following observation is available.
export function arenaScore(observations){
  if(observations.length<MIN_POINTS)return null
  const {details,input,result}=fit(observations)
  return {
    time:details.time, value:details.value, median:details.median, scale:details.scale,
    turbulent:input[2]>=1.5, scores:[result.score,...result.scores]
  }
}

export function arenaPoints(feed,through){
  return series(feed).filter(([time])=>time<=through)
}

function summary(feed,fit) {
  return {id:feed.id,label:feed.label,unit:feed.unit,status:feed.status,
    changeUnit:feed.unit==='%' ? 'procentpoint' : feed.unit,...fit.details}
}

export function scanFeeds(feeds) {
  const result=[]
  for (const feed of feeds||[]) {
    const points=series(feed)
    if (points.length>=MIN_POINTS) result.push(summary(feed,fit(points)))
  }
  return result.sort((a,b)=>b.score-a.score || b.time-a.time || a.id-b.id)
}

// Exact, single-baseline Shapley values. There are only 2^3 coalitions.
// The model is fixed. Missing features are set to their historical medians.
function decompose({rows,input,evaluate}) {
  const baseline=input.map((_,j)=>median(rows.map(row=>row[j])))
  const scores=Array.from({length:8},(_,mask)=>{
    const x=input.map((v,j)=>mask&(1<<j) ? v : baseline[j])
    return evaluate(x).score
  })
  const contributions=features.map((name,j)=>{
    const bit=1<<j
    let value=0
    for (let mask=0;mask<8;mask++) {
      if(mask&bit)continue
      const weight=mask===0 || mask===(7^bit) ? 1/3 : 1/6
      value+=weight*(scores[mask|bit]-scores[mask])
    }
    return {name,value}
  })
  return {base:scores[0],contributions}
}

function alternative({details,project,evaluate}) {
  const target=details.previous+details.median
  let best=null
  for (let i=1;i<=32;i++) {
    const value=details.value+(target-details.value)*i/32
    const {score}=evaluate(project(value))
    if (details.flag && score<ALERT_SCORE) return {value,score}
    if (score<(best?.score??details.score)-1e-8) best={value,score}
  }
  return best
}

function compare(points) {
  const trials=[]
  for (let t=Math.max(MIN_POINTS-1,points.length-49);t<points.length-1;t++) {
    const {details,result}=fit(points.slice(0,t+1))
    const next=points[t+1][1]-points[t][1]
    trials.push({scores:[result.score,...result.scores],event:Math.abs(next-details.median)>=2*details.scale})
  }
  const samples=trials.length,events=trials.filter(t=>t.event).length
  const rows=samples<12 ? [] : ['Samlet score',...methods].map((name,i)=>{
    const ranked=trials.slice().sort((a,b)=>b.scores[i]-a.scores[i])
    const cutoff=ranked[Math.ceil(samples/5)-1].scores[i]
    // Include numerical ties from identical rows at different training sizes.
    const selected=ranked.filter(t=>t.scores[i]>=cutoff-1e-10)
    const hits=selected.filter(t=>t.event).length
    return {name,selected:selected.length,hits,rate:hits/selected.length}
  })
  const description=samples<12 ? 'Der kræves mindst 12 historiske testtrin ud over de første 25 observationer.' :
    'Hvert trin bruger kun de daværende og tidligere observationer i dette udtræk. Vi ser på den højeste femtedel af scorerne pr. model, inklusive ligheder. Et træf er en efterfølgende ændring mindst to skalaenheder fra referencens median. Rangeringen er lavet bagefter. Revisioner og overlappende vinduer begrænser testen.'
  return {samples,events,rows,description}
}

export function explainFeed(feed) {
  const points=series(feed)
  if (points.length<MIN_POINTS) return null
  const model=fit(points)
  const {input,details,result}=model
  const explanations=[
    (details.scaleMethod==='numerisk minimum' ? 'Referenceændringerne er konstante.' :
      'Ændringen ligger '+da(Math.abs(details.z))+' skalaenheder fra medianen.')+' Fire enheder giver 100 point.',
    'Over fem trin ophobes afvigelser i samme retning. Det stærkeste aktive signal er '+da(input[1])+'. Tre enheder i hver retning giver 100 point.',
    'De 24 træer isolerer usædvanlige observationer med færre delinger. Rå score '+da(result.isolation)+' på en skala fra 0 til 1. Intervallet 0,50–0,70 svarer til 0–100 point.',
    'Tætheden hos de fem nærmeste naboer sammenholdes med punktets egen. Forholdet er '+da(result.local)+'. Intervallet 1–2,25 svarer til 0–100 point.'
  ]
  const models=methods.map((name,i)=>({name,score:result.scores[i],weight:weights[i],explanation:explanations[i]}))
  const description='De sidste fem ændringer sammenlignes med de '+details.referenceCount+' foregående. Et trin er én observation. Skalaen er '+
    (details.scaleMethod==='MAD' ? '1,4826 gange medianen af de absolutte afvigelser fra medianen' :
      details.scaleMethod==='standardafvigelse' ? 'standardafvigelsen, fordi MAD er tæt på nul' :
      'et numerisk minimum, fordi referencen er konstant. Afvigelsens størrelse er derfor usikker')+
    '. Vægtene er 35, 20, 20 og 25 %. En score på mindst 65 udløser en markering. Scoren er et indeks. Shapley-bidragene forklarer forskellen fra de tre historiske medianinput, som kan være indbyrdes afhængige. De viser ingen årsag. Alternativet tester op til 32 trin mod medianændringen og ændrer kun den sidste observation.'
  return {...summary(feed,model),...decompose(model),models,counterfactual:alternative(model),description,comparison:compare(points)}
}
