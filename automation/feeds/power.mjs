// Day-ahead delivery intervals. Negative wholesale prices and tomorrow's
// published prices are valid. Keep hourly and quarter-hour products separate.
const hour=3600000, day=24*hour, quarter=hour/4
const zones=['DK1','DK2']
const localDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Copenhagen',year:'numeric',month:'2-digit',day:'2-digit'})
const isoTime=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/
const offsetTime=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/
const primary='https://api.energidataservice.dk/dataset/DayAheadPrices?limit=2000&filter='+encodeURIComponent(JSON.stringify({PriceArea:zones}))+'&sort=TimeUTC%20DESC'
const dayAheadRequests=new WeakMap()
function series(id,rows,intervalMs,now){
  const hourly=intervalMs===hour
  const points=[...rows].sort(([a],[b])=>a-b)
  if(!points.some(([t])=>t<=now&&now<t+intervalMs))return null
  return {id,name:id==='DK1'?'Vestdanmark':'Østdanmark',unit:'DKK/MWh',intervalMs,points,
    source:hourly?'Elprisen lige nu':'Energinet',
    url:hourly?'https://www.elprisenligenu.dk/elpris-api':'https://www.energidataservice.dk/dataset/DayAheadPrices'}
}

async function hourlyPrices(get,id,today,now){
  const rows=new Map()
  // Only request the next delivery day once publication is plausible.
  const dates=[today-day,today]
  if(now>=today+10*hour)dates.push(today+day)
  await Promise.all(dates.map(async d=>{
    const date=new Date(d).toISOString().slice(0,10)
    const url='https://www.elprisenligenu.dk/api/v1/prices/'+date.replace('-','/')+'_'+id+'.json'
    try{
      const data=JSON.parse(await get(url,{timeoutMs:8000}))
      if(!Array.isArray(data))return
      for(const row of data){
        if(!offsetTime.test(row?.time_start)||!offsetTime.test(row.time_end)||!Number.isFinite(row.DKK_per_kWh))continue
        const t=Date.parse(row.time_start),price=row.DKK_per_kWh*1000
        if(!Number.isFinite(t)||t%hour||Date.parse(row.time_end)-t!==hour||localDay.format(t)!==date||!Number.isFinite(price))continue
        rows.set(t,Number(price.toFixed(6)))
      }
    }catch{ /* Tomorrow may not be published yet. */ }
  }))
  return series(id,rows,hour,now)
}

export async function fetchQuarterPower(get,now=Date.now(),currency='DKK'){
  if(!['DKK','EUR'].includes(currency))throw Error('Unsupported currency')
  const field='DayAheadPrice'+currency
  // Markedsblik and Energi share the same daily auction results and the same API quota.
  const checked=Date.now()
  let batch=dayAheadRequests.get(get)
  if(!batch||batch.expires<=checked){
    batch={expires:checked+15*60000,response:get(primary,{timeoutMs:12000}).then(JSON.parse)}
    dayAheadRequests.set(get,batch)
  }
  const data=await batch.response
  if(data?.dataset!=='DayAheadPrices'||!Array.isArray(data.records))throw Error('nodata')
  const today=Date.parse(localDay.format(now)),first=new Date(today-7*day).toISOString().slice(0,10),last=new Date(today+day).toISOString().slice(0,10)
  const prices={DK1:new Map(),DK2:new Map()}
  for(const row of data.records){
    if(!zones.includes(row?.PriceArea)||!Number.isFinite(row[field])||!isoTime.test(row.TimeUTC))continue
    const t=Date.parse(row.TimeUTC.replace(/Z?$/,'Z'))
    if(!Number.isFinite(t)||t%quarter)continue
    const date=localDay.format(t)
    if(date>=first&&date<=last)prices[row.PriceArea].set(t,row[field])
  }
  return zones.map(id=>series(id,prices[id],quarter,now)).filter(Boolean).map(v=>({...v,unit:currency+'/MWh'}))
}

export async function fetchPower(get,now=Date.now()){
  let main=[]
  try{main=await fetchQuarterPower(get,now)}catch{ /* The energy page also offers a separate hourly source. */ }
  if(main.length===zones.length)return main
  const today=Date.parse(localDay.format(now))
  const alternate=(await Promise.all(zones.map(id=>hourlyPrices(get,id,today,now)))).filter(Boolean)
  if(alternate.length>main.length)return alternate
  if(main.length)return main
  throw Error('Ingen aktuelle danske elpriser')
}
