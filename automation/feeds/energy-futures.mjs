// Yahoo's delayed, rolling NYMEX series. A change of underlying delivery
// month can move the price. Use unadjusted daily closes, never intraday quotes.
const specs = [
  ['TTF','TTF-naturgas · futures','EUR/MWh'],
  ['RB','RBOB-benzin · futures','USD/gallon'],
  ['HO','NY Harbor ULSD · futures','USD/gallon']
]
const day = 86400000
function parse(text,[id,name,unit],now) {
  const symbol = id+'=F'
  const result = JSON.parse(text)?.chart?.result?.[0]
  const meta = result?.meta
  const closes = result?.indicators?.quote?.[0]?.close
  if (meta?.symbol!==symbol || meta.instrumentType!=='FUTURE' || meta.exchangeName!=='NYM' ||
      meta.currency!==unit.slice(0,3) || meta.dataGranularity!=='1d' ||
      !Array.isArray(result.timestamp) || !Array.isArray(closes)) throw Error('Ugyldig futureserie')
  const rows = new Map()
  result.timestamp.forEach((seconds,i)=>{
    const close = closes[i]
    if (!Number.isSafeInteger(seconds) || !Number.isFinite(close)) return
    const t = Math.floor(seconds*1000/day)*day
    // Daily bars carry the session date. The current trading day can change.
    if (t+day>now || t<now-370*day || [0,6].includes(new Date(t).getUTCDay())) return
    rows.set(t,+close.toFixed(5))
  })
  const points = [...rows].sort(([a],[b])=>a-b)
  if (!points.length || points.at(-1)[0]<now-14*day) throw Error('Ingen nyere lukkekurser')
  return {id,name,unit,source:'Yahoo Finance · NYMEX',url:'https://finance.yahoo.com/quote/'+encodeURIComponent(symbol)+'/history/',points}
}

export async function fetchEnergyFutures(get) {
  const now=Date.now()
  const settled=await Promise.allSettled(specs.map(async spec=>{
    for(const host of ['query2','query1']){
      try {
        const url='https://'+host+'.finance.yahoo.com/v8/finance/chart/'+spec[0]+'=F?interval=1d&range=1y'
        return parse(await get(url,{headers:{Accept:'application/json'},timeoutMs:8500}),spec,now)
      } catch(error) {
        if(host==='query1')throw error
      }
    }
  }))
  const items=settled.filter(r=>r.status==='fulfilled').map(r=>r.value)
  if(!items.length)throw Error('Ingen tilgængelige energifutures')
  return items
}
