import {knowledge} from './knowledge.mjs'
const policy=knowledge.chiefMaintainer
// Nearest-neighbour classifier for the outcome of the next scheduled read.
// The label is always strictly later than its features. A score ranks safe
// recovery attempts, never authorizes one or changes market observations.
function sequence(rows,at){
  const valid=new Map()
  for(const row of Array.isArray(rows)?rows:[]){
    if(Array.isArray(row)&&Number.isSafeInteger(row[0])&&row[0]>0&&row[0]<=at&&
      (row[1]===0||row[1]===1))valid.set(row[0],row[1])
  }
  return [...valid].sort(([a],[b])=>a-b).slice(-policy.recoveryHistoryLength)
}
function describe(rows){
  const y=rows.map(r=>r[1]),last=y.at(-1)
  let streak=0
  while(streak<y.length&&y[y.length-streak-1]===last)streak++
  const rate=n=>y.slice(-n).reduce((a,b)=>a+b,0)/Math.min(n,y.length)
  return [last,Math.min(8,streak)/8,rate(4),rate(15)]
}
function score(examples,x){
  const near=examples.filter(row=>row.x[0]===x[0])
    .map(row=>({y:row.y,d:row.x.reduce((d,v,i)=>d+(v-x[i])**2,0)}))
    .sort((a,b)=>a.d-b.d)
  if(near.length<8)return null
  // Include all ties at the boundary, not just the first repository IDs.
  const limit=near[Math.min(20,near.length-1)].d
  let weight=2,total=1
  for(const row of near){
    if(row.d>limit)break
    const w=1/(1+row.d)
    weight+=w
    total+=w*row.y
  }
  return total/weight
}
export function fitRecovery(previous,snapshot){
  const examples=[],scores=new Map()
  const at=Math.min(previous?.now??0,snapshot?.now??0)
  const history=previous?.reliability??{}
  for(const rows of Object.values(history)){
    const past=sequence(rows,at)
    for(let i=4;i<past.length;i++){
      examples.push({x:describe(past.slice(0,i)),y:past[i][1]})
    }
  }
  for(const feed of Array.isArray(snapshot?.feeds)?snapshot.feeds:[]){
    if(!['ok','error','stale'].includes(feed?.status))continue
    const past=sequence(history[feed.id],at)
    if(feed.attempted>at&&feed.attempted<=snapshot.now&&Number.isSafeInteger(feed.attempted)){
      past.push([feed.attempted,Number(feed.status!=='error'&&feed.success>=feed.attempted)])
    }
    if(past.length<4)continue
    const value=score(examples,describe(past))
    if(value!==null)scores.set(feed.id,value)
  }
  return {examples:examples.length,estimates:scores.size,estimate:id=>scores.get(id)??null}
}
