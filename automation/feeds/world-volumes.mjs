// Volume covers the provider's selected futures series, not every delivery month.
// Keep delayed snapshots distinct from completed daily history.
const specs=[
  ['CL','WTI-råolie','Energi','NYMEX','tønde'],
  ['NG','Naturgas','Energi','NYMEX','MMBtu'],
  ['GC','Guld','Metaller','COMEX','troy ounce'],
  ['SI','Sølv','Metaller','COMEX','troy ounce'],
  ['HG','Kobber','Metaller','COMEX','pund'],
  ['ZC','Majs','Landbrug','CBOT','bushel'],
  ['ZW','Hvede','Landbrug','CBOT','bushel'],
  ['ZS','Sojabønner','Landbrug','CBOT','bushel']
]
const day=86400000
const validVolume=n=>Number.isSafeInteger(n)&&n>0
const exchange={NYMEX:'NYM',COMEX:'CMX',CBOT:'CBT'}
function parse(text,spec,now){
  const [id,name,group,venue,measure]=spec,symbol=id+'=F'
  const data=JSON.parse(text)?.chart?.result?.[0],meta=data?.meta,q=data?.indicators?.quote?.[0]
  if(meta?.symbol!==symbol||meta.instrumentType!=='FUTURE'||meta.dataGranularity!=='1d'||
    meta.exchangeName!==exchange[venue]||!Array.isArray(data.timestamp)||!Array.isArray(q?.volume))throw Error('Ugyldig futureserie')
  const factor=meta.currency==='USX'?.01:meta.currency==='USD'?1:null
  const toUSD=n=>Number.isFinite(n)&&factor?+(n*factor).toFixed(6):null
  const history=new Map()
  for(let i=0;i<data.timestamp.length;i++){
    const time=data.timestamp[i],v=q.volume[i]
    if(!Number.isSafeInteger(time)||!validVolume(v))continue
    // US futures daily timestamps refer to the session date. Publish only after midnight UTC.
    const date=Math.floor(time*1000/day)*day
    if(date+day>now||date<now-45*day||[0,6].includes(new Date(date).getUTCDay()))continue
    history.set(date,[date,v,toUSD(q.close?.[i])])
  }
  const rows=[...history.values()].sort((a,b)=>a[0]-b[0])
  // Yahoo can temporarily copy yesterday's volume into a not-yet-final historical bar.
  if(rows.length>1&&rows.at(-1)[1]===rows.at(-2)[1])rows.pop()
  const points=rows.map(([t,v])=>[t,v])
  const time=meta.regularMarketTime*1000
  let latest=null
  if(Number.isSafeInteger(time)&&time<=now+60000&&time>=now-7*day&&validVolume(meta.regularMarketVolume)&&
    time>=(points.at(-1)?.[0]??0)){
    latest={time,volume:meta.regularMarketVolume,price:toUSD(meta.regularMarketPrice),
      contract:String(meta.shortName||symbol).replace(/[<>&"']/g,'').slice(0,70)}
  }
  if(!points.length&&!latest)throw Error('Mangler volumen')
  return {id,name,group,symbol,venue,unit:'kontrakter',source:'Yahoo Finance',
    url:'https://finance.yahoo.com/quote/'+encodeURIComponent(symbol)+'/history/',
    points,price:rows.at(-1)?.[2]??null,currency:'USD',priceUnit:'USD/'+measure,latest}
}
export async function fetchVolumes(get){
  let retries=2
  const now=Date.now()
  const results=await Promise.allSettled(specs.map(async spec=>{
    const load=async host=>parse(await get('https://'+host+'.finance.yahoo.com/v8/finance/chart/'+spec[0]+'=F?interval=1d&range=1mo',
      {headers:{Accept:'application/json','User-Agent':'QuantAtlas/1.0 (+https://quant-atlas-dk.doriansorian.chatgpt.site)'}}),spec,now)
    try{return await load('query1')}catch(e){
      if(retries<=0||Date.now()-now>6500)throw e
      retries--
      return load('query2')
    }
  }))
  return results.filter(r=>r.status==='fulfilled').map(r=>r.value)
}
