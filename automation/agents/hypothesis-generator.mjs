import {knowledge} from './knowledge.mjs'
const policy=knowledge.hypothesisGenerator
import {walkForward,errors} from './strategy-scientist.mjs'

const hour=3600000,day=24*hour
const assets=[
  ['wti','WTI','WTI','USD/tønde'],['brent','Brent','Brent','USD/tønde'],['gas','Naturgas','HH','USD/MMBtu'],
  ['btc','BTC/USD',15,'USD'],['eth','ETH/USD',92,'USD'],['sol','SOL/USDT',93,'USDT']
]
export const markets=assets.map(([id,label,code,unit])=>({id,label,code,unit,hourly:typeof code==='number'}))

// Never fill holiday gaps with flat prices, combine unmatched intervals or
// ingest an unfinished hour. For daily prices use the next quoted interval.
export function availableMarkets({status,energy}){
  const now=status.now,group=energy?.groups?.energySpot
  return markets.map(m=>{
    const f=m.hourly?status.feeds.find(s=>s.id===m.code):group?.items?.find(i=>i.id===m.code)
    const unavailable=reason=>({...m,reason})
    if(!f||f.unit!==m.unit||!Array.isArray(f.points)||
       (m.hourly?f.status!=='ok'||f.kind!=='close':f.cached!==false||!Number.isSafeInteger(group.attempted)||!Number.isSafeInteger(group.success)||
        !(group.attempted>0&&group.success>=group.attempted&&group.success<=now)))
      return unavailable('Kilden mangler eller er ikke friskmeldt.')
    const points=f.points
    if(!points.length||!points.every((p,i)=>Array.isArray(p)&&Number.isSafeInteger(p[0])&&p[0]<=now&&
      Number.isFinite(p[1])&&p[1]>0&&(!i||p[0]>points[i-1][0])))return unavailable('Priser eller tidsstempler kan ikke godkendes.')
    if(now-points.at(-1)[0]>(m.hourly?policy.maxHourlyAgeHours*hour:policy.maxDailyAgeDays*day))return unavailable('Seneste pris er for gammel til en ny test.')
    let begin=points.length-1
    while(begin>0){
      const dt=points[begin][0]-points[begin-1][0]
      if(m.hourly?dt!==hour:dt>policy.maxDailyGapDays*day)break
      begin--
    }
    const series=points.slice(begin)
    if(series.length<policy.minPrices)return unavailable('Færre end 130 sammenhængende priser.')
    const moves=series.slice(1).map(([time,v],i)=>({time,start:series[i][0],value:Math.abs(100*(v/series[i][1]-1))}))
    return {...m,source:m.hourly?f.label.split(' · ').at(-1):f.source,
      sourceUrl:m.hourly?'#marked/kildestatus/'+m.code:'#energi/priser/'+m.code+'/90',
      moves,count:series.length}
  })
}

function featureSet(asset,peer){
  const lookup=new Map(peer?.moves.map(p=>[p.time,p]))
  const rows=[]
  const avg=arr=>arr.reduce((s,r)=>s+r.value,0)/arr.length
  const {moves}=asset
  for(let i=15;i<moves.length;i++){
    const {time,start,value}=moves[i],match=lookup.get(time)
    rows.push({origin:time,x:[value,avg(moves.slice(i-5,i)),peer?
      (match?.start===start?match.value:null):avg(moves.slice(i-15,i-5))],
      time:moves[i+2]?.time,actual:moves[i+2]?.value})
  }
  return {rows:rows.slice(0,-2),latest:rows.at(-1)}
}

export function generate(asset,universe){
  const peers=universe.filter(other=>other.id!==asset.id&&other.hourly===asset.hourly&&other.moves)
  const candidates=[]
  for(const peer of [null,...peers]){
    const {rows,latest}=featureSet(asset,peer)
    const cut=Math.floor(rows.length*policy.holdoutStart)
    // Select the third feature using an inner time split. Skip one origin at
    // the boundary so the very last validation label is already observable.
    const development=rows.slice(0,cut-1)
    if(development.filter(r=>r.x[2]==null).length>development.length*policy.maxMissingFraction)continue
    const validation=walkForward(development,Math.floor(rows.length*policy.innerStart))
    const {mae}=errors(validation)
    const name=peer?peer.label+' i samme interval':'De ti ældre udsving'
    candidates.push({peer:peer?.id??null,name,rows,latest,cut,mae})
  }
  candidates.sort((a,b)=>a.mae-b.mae)
  const best=candidates[0]
  const third=best.peer?'udsvinget i '+peers.find(x=>x.id===best.peer).label:'gennemsnittet af ti ældre udsving'
  const question='Kan de seneste udsving i '+asset.label+' og '+third+
    ' forudsige størrelsen af et senere udsving bedre end den historiske median?'
  return {...best,question,alternatives:candidates.map(({peer,name,mae})=>({peer,name,mae})),
    names:['Seneste udsving','De fem foregående',best.name]}
}
