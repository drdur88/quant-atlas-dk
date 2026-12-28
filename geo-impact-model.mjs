// PortWatch counts passages, not unique vessels. The unit of comparison is a
// complete seven-day block. Earlier windows never contain the selected week.
export const day = 86400000
export const weeks = 12
export const firstIndex = (weeks+1)*7-1
export const duration = firstIndex+120
export const limit = 2.5
export const categories = ['Containerskibe','Tørlastskibe','Stykgodsskibe','Ro-ro-skibe','Tankskibe']
export const markets = {
  11:'WTI-olie · USD/tønde',
  14:'VIX · point',
  28:'USD/NOK',
  33:'USD/JPY',
  50:'EUR/USD'
}
export const isCount = v => Number.isSafeInteger(v) && v>=0
const isPrice = v => Number.isFinite(v) && v>0
const sum = a => a.reduce((x,y)=>x+y,0)
const average = a => sum(a)/a.length
export function breakdown(v){
  return Array.isArray(v)&&v.length===categories.length&&v.every(isCount)&&isCount(sum(v))
}
export function daily(v){
  return breakdown(v)?sum(v):isCount(v)?v:null
}
export function dayKey(t){
  return new Date(t).toISOString().slice(0,10)
}
export function parseDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null
  const t=Date.parse(date)
  return Number.isFinite(t)&&dayKey(t)===date?t:null
}
export function validate(data){
  if(data?.version!==1||parseDate(data.end)===null||!data.series||!data.prices)throw Error('Ugyldig tidsserie')
  const entries=Object.entries(data.series)
  if(!entries.length||entries.some(([id,days])=>!/^chokepoint\d+$/.test(id)||!Array.isArray(days)||days.length!==duration||
    days.some(v=>v!==null&&daily(v)===null)))throw Error('Ugyldige passagetal')
  for(const [id,prices] of Object.entries(data.prices)){
    if(!Object.hasOwn(markets,id)||!Array.isArray(prices)||prices.length!==duration||
      prices.some(v=>v!==null&&!isPrice(v)))throw Error('Ugyldige markedspriser')
  }
  return data
}

function block(days,end){
  const values=days.slice(end-6,end+1)
  const totals=values.map(daily).filter(isCount)
  const types=values.every(breakdown)&&values.length===7?categories.map((_,i)=>sum(values.map(v=>v[i]))):null
  return {total:totals.length===7?sum(totals):null,types,count:totals.length}
}
export const change = (a,b) => Number.isFinite(a)&&isPrice(b)?100*(a/b-1):null

export function explain(days,end){
  if(!Array.isArray(days)||!Number.isInteger(end)||end<firstIndex||end>=days.length)throw Error('Ugyldig uge')
  const past=Array.from({length:weeks+1},(_,i)=>block(days,end-7*(weeks-i)))
  const current=past.at(-1),reference=past.slice(0,-1).filter(w=>w.total!==null)
  const previous=past.at(-2).total
  const complete=reference.length===weeks
  const typical=complete?average(reference.map(w=>w.total)):null
  const sigma=complete?Math.sqrt(sum(reference.map(w=>(w.total-typical)**2))/(weeks-1)):null
  const delta=current.total===null||!complete?null:current.total-typical
  // Deliberately suppress alarms for thin, missing or flat baselines.
  const reason=current.total===null?'Den valgte uge er ufuldstændig.':
    !complete?'Der mangler dage i de 12 foregående uger.':
    typical<5?'Færre end fem passager i gennemsnit pr. uge.':
    !sigma?'Ingen variation i referenceperioden.':null
  const score=reason?null:delta/sigma
  const flag=score!==null&&Math.abs(score)>=limit
  // Counts are integers and equality is still an alert. Report the smallest
  // one-week change that actually takes the reading inside the threshold.
  let correction=null
  if(flag){
    const sign=Math.sign(score)
    const boundary=typical+sign*limit*sigma
    const target=sign>0?Math.ceil(boundary)-1:Math.floor(boundary)+1
    if(target>=0&&Math.abs((target-typical)/sigma)<limit)correction=target-current.total
  }
  const drivers=!complete||!past.every(w=>w.types)?[]:categories.map((name,i)=>{
    const actual=current.types[i],base=average(reference.map(w=>w.types[i]))
    return {name,actual,base,diff:actual-base}
  }).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff))
  return {past,current:current.total,previous,complete:reference.length,count:sum(past.map(w=>w.count)),
    typical,sigma,delta,reason,score,flag,correction,drivers}
}

// Last available close on or before each week-end, never more than three
// days earlier. Missing prices and zero passage denominators drop that pair.
function close(prices,i){
  for(let j=i;j>=i-3;j--)if(isPrice(prices[j]))return {price:prices[j],i:j}
  return null
}
export function correlation(pairs){
  if(pairs.length<8)return null
  const a=average(pairs.map(p=>p.x)),b=average(pairs.map(p=>p.y))
  let xy=0,xx=0,yy=0
  for(const {x,y} of pairs){
    xy+=(x-a)*(y-b);xx+=(x-a)**2;yy+=(y-b)**2
  }
  if(!(xx>1e-18&&yy>1e-18))return null
  return Math.min(1,Math.max(-1,xy/Math.sqrt(xx*yy)))
}
export function marketComparison(report,prices=[],end){
  const rows=report.past.map((w,i)=>{
    const index=end-7*(weeks-i),a=close(prices,index),b=close(prices,index-7)
    return {x:change(w.total,report.past[i-1]?.total),y:change(a?.price,b?.price),a,b}
  }).slice(1)
  const pairs=rows.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))
  return {...rows.at(-1),r:correlation(pairs),pairs:pairs.length}
}
