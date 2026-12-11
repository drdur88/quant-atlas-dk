// Caller selects spot instruments with the same USD quote. All output rates are fractions.
const START = 60, HOUR = 3600000
const sum = a => a.reduce((s, x) => s + x, 0)
const dot = (a, b) => sum(a.map((v, i) => v * b[i]))
const clamp = (x, low, high) => Math.max(low, Math.min(high, x))

// Trim asynchronous tails. A missing common hour breaks the series, never interpolate it.
function align(series) {
  if (!Array.isArray(series) || ![2,3].includes(series.length) ||
      new Set(series.map(s => s.id)).size !== series.length)
    throw Error('Vælg to eller tre forskellige kursserier.')
  const maps = series.map(({id, points, unit, kind}) => {
    if (id == null || [27,28,33,50,53,93,94].includes(Number(id)) ||
        (unit && unit !== 'USD') || (kind && kind !== 'close'))
      throw Error('Brug kun spotkurser med USD som fælles prisvaluta.')
    if (!Array.isArray(points)) throw Error('Kursserien mangler.')
    const map = new Map()
    let last = -Infinity
    for (const [t,p] of points) {
      if (!Number.isSafeInteger(t) || t <= last || Math.abs(t)>8.64e15 || !(p>0) || !Number.isFinite(p))
        throw Error('Kontrollér tidsstempler og kurser i porteføljen.')
      map.set(t,p)
      last = t
    }
    return map
  })
  const dates = [...maps[0].keys()].filter(t => maps.every(m => m.has(t)))
  let first = dates.length-1
  while (first > 0 && dates[first]-dates[first-1] === HOUR) first--
  const times = dates.slice(first)
  if (times.length < 80) throw Error('Der kræves mindst 80 sammenhængende fælles timekurser.')
  return {times, price:maps.map(m => times.map(t => m.get(t)))}
}

function estimate(price, end, n) {
  const centered = price.map(p => {
    const r = Array.from({length:n}, (_, k) => p[end-k]/p[end-k-1]-1)
    const avg = sum(r)/n
    return r.map(x => x-avg)
  })
  const cov = centered.map(a => centered.map(b => dot(a,b)/(n-1)))
  const volatility = cov.map((row,i) => Math.sqrt(row[i]))
  const correlation = cov.map((row,i) => row.map((x,j) => {
    if (i===j) return 1
    const product=volatility[i]*volatility[j]
    return product>0 ? clamp(x/product,-1,1) : null
  }))
  // Shrink the sample covariance 20% toward its diagonal for optimization only.
  const risk = cov.map((row,i) => row.map((v,j) => i===j ? v : .8*v))
  return {volatility,correlation,risk}
}

function inverse(volatility, cap) {
  // Water filling preserves inverse-volatility ratios between all unsaturated assets.
  const w=volatility.map(()=>0)
  let open=w.map((_,i)=>i), remaining=1
  while (open.length && remaining>0) {
    const flat=open.filter(i=>volatility[i]===0)
    const group=flat.length ? flat : open
    const scores=group.map(i=>flat.length ? 1 : 1/volatility[i])
    const total=sum(scores)
    const tentative=scores.map(v=>v/total*remaining)
    const fixed=group.filter((_,i)=>tentative[i]>=cap)
    const fill=fixed.length ? fixed : group
    for (const i of fill) w[i]=fixed.length ? cap : tentative[group.indexOf(i)]
    open=open.filter(i=>!fill.includes(i))
    remaining=1-sum(w)
  }
  return w
}

// For up to three assets the exact constrained solution lies in the interior
// or on a one-dimensional edge. Solve each quadratic and compare feasible minima.
function minvar(C, cap) {
  const n=C.length, equal=C.map(()=>1/n)
  const quadratic=(a,b)=>dot(a,C.map(row=>dot(row,b)))
  let best=equal, score=quadratic(best,best)
  function consider(w) {
    if (w.some(v=>!Number.isFinite(v)||v<0||v>cap)) return
    const next=quadratic(w,w)
    if (next<score) { score=next; best=w }
  }
  function edge(i,j,base) {
    const free=1-sum(base), lo=Math.max(0,free-cap), hi=Math.min(cap,free)
    if (lo>hi) return
    const direction=base.map((_,k)=>Number(k===i)-Number(k===j))
    base[j]=free
    const denom=quadratic(direction,direction)
    const x=clamp(denom>0 ? -quadratic(direction,base)/denom : free/2,lo,hi)
    base[i]=x
    base[j]=free-x
    consider(base)
  }
  if (n===2) edge(0,1,[0,0])
  else {
    const u=[1,0,-1], v=[0,1,-1], z=[0,0,1]
    const a=quadratic(u,u), b=quadratic(u,v), d=quadratic(v,v)
    const e=-quadratic(u,z), f=-quadratic(v,z), det=a*d-b*b
    if (det>0) {
      const x=(d*e-b*f)/det, y=(a*f-b*e)/det
      consider([x,y,1-x-y])
    }
    for (let k=0;k<3;k++) for (const bound of [0,cap])
      edge((k+1)%3,(k+2)%3,C.map((_,i)=>i===k?bound:0))
  }
  return best
}

function account(n) {
  return {equity:1, peak:1, holding:Array(n).fill(0), cost:0, turnover:0}
}
function advance(acct, targets, gross, f, trade, settle) {
  const before=acct.equity
  let available=before, turnover=0, charge=0
  if (trade) {
    // Solve A + f*sum(abs(A*w - h)) = E for post-fee wealth A.
    const amount=a=>sum(targets.map((w,j)=>Math.abs(a*w-acct.holding[j])))
    if (f>0) {
      let low=0, high=before
      for (let k=0;k<55;k++) {
        const mid=(low+high)/2
        if (mid+f*amount(mid)>before) high=mid
        else low=mid
      }
      available=low
    }
    const volume=amount(available)
    charge=f*volume
    turnover=volume/before
    acct.holding=targets.map(w=>w*available)
  }
  const weights=acct.holding.map(h=>h/available)
  acct.holding=acct.holding.map((h,j)=>h*gross[j])
  const value=sum(acct.holding)
  if (settle) { charge+=f*value; turnover+=1 }
  acct.equity=value*(settle?1-f:1)
  if (!(acct.equity>0) || !Number.isFinite(acct.equity)) throw Error('Ugyldig porteføljeværdi.')
  acct.peak=Math.max(acct.peak,acct.equity)
  acct.cost+=charge
  acct.turnover+=turnover
  return {weights,fee:charge,turnover,drawdown:acct.equity/acct.peak-1}
}

export function runPortfolio(series, options={}) {
  const {method='minvar',lookback=30,cap=75,fee=10,rebalance=12}=options
  if (!['minvar','inverse','equal'].includes(method)||![20,30,40].includes(lookback)||
      ![50,60,75,100].includes(cap)||![1,6,12,24].includes(rebalance)||
      !Number.isFinite(fee)||fee<0||fee>=10000)
    throw Error('Kontrollér indstillingerne for porteføljen.')
  const {times,price}=align(series)
  const n=price.length, equal=price.map(()=>1/n), f=fee/10000
  const portfolio=account(n), benchmark=account(n)
  const rows=[{time:times[START],equity:1,benchmark:1,drawdown:0,benchmarkDD:0,
    weights:price.map(()=>0),targets:price.map(()=>0),fee:0,benchmarkFee:0,
    turnover:0,rebalance:false,decisionTime:null,entryTime:null}]
  let targets, estimateAtTrade, asOf, maxDD=0
  for (let i=START+1;i<times.length;i++) {
    const trade=(i-START-1)%rebalance===0, settle=i===times.length-1
    if (trade) {
      // Decision through i-2, execution at i-1, return from i-1 to i.
      asOf=times[i-2]
      estimateAtTrade=estimate(price,i-2,lookback)
      targets=method==='equal'?equal:method==='inverse'?
        inverse(estimateAtTrade.volatility,cap/100):minvar(estimateAtTrade.risk,cap/100)
    }
    const gross=price.map(p=>p[i]/p[i-1])
    const r=advance(portfolio,targets,gross,f,trade,settle)
    const b=advance(benchmark,equal,gross,f,trade,settle)
    maxDD=Math.min(maxDD,r.drawdown)
    rows.push({time:times[i],equity:portfolio.equity,benchmark:benchmark.equity,
      ...r,benchmarkDD:b.drawdown,benchmarkFee:b.fee,targets:[...targets],
      rebalance:trade,decisionTime:asOf,entryTime:times[i-1]})
  }
  return {rows,asOf,correlation:estimateAtTrade.correlation,volatility:estimateAtTrade.volatility,
    stats:{total:portfolio.equity-1,buyHold:benchmark.equity-1,maxDD,cost:portfolio.cost,
      turnover:portfolio.turnover,benchmarkCost:benchmark.cost}}
}
