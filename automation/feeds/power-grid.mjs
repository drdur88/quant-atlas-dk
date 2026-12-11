// Energinet, CC BY 4.0. See the sign convention and Bornholm note at
// https://api.energidataservice.dk/meta/dataset/ElectricityProdex5MinRealtime
const dataset='ElectricityProdex5MinRealtime'
const url='https://www.energidataservice.dk/tso-electricity/'+dataset
const step=300000,quarter=3*step,week=7*86400000
const names={wind:'Vindkraft',solar:'Solkraft',production:'Elproduktion',netImport:'Nettoimport',consumption:'Beregnet elforbrug inkl. tab'}
const sum=(...values)=>values.every(Number.isFinite)?values.reduce((a,b)=>a+b,0):NaN
function national(a,b){
  const wind=sum(a.OnshoreWindPower,a.OffshoreWindPower,b.OnshoreWindPower,b.OffshoreWindPower)
  const solar=sum(a.SolarPower,b.SolarPower)
  const production=sum(wind,solar,a.ProductionLt100MW,a.ProductionGe100MW,b.ProductionLt100MW,b.ProductionGe100MW)
  // Great Belt is internal. BornholmSE4 is already part of ExchangeSweden.
  const netImport=sum(a.ExchangeGermany,a.ExchangeSweden,a.ExchangeNorway,a.ExchangeNetherlands,a.ExchangeGreatBritain,b.ExchangeGermany,b.ExchangeSweden)
  return {wind,solar,production,netImport,consumption:production+netImport}
}
export async function fetchGrid(get,now=Date.now()){
  // Fetch one week plus an overlap to allow for an incomplete latest quarter.
  const response=JSON.parse(await get('https://api.energidataservice.dk/dataset/'+dataset+'?limit=4050&sort=Minutes5UTC%20DESC'))
  if(response?.dataset!=='ElectricityProdex5MinRealtime'||!Array.isArray(response.records))throw Error('Energinet: Ukendt format')
  const byTime=new Map()
  for(const row of response.records||[]){
    if(!['DK1','DK2'].includes(row?.PriceArea)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00Z?$/.test(row.Minutes5UTC))continue
    const time=Date.parse(row.Minutes5UTC.replace(/Z?$/,'Z'))
    if(!Number.isFinite(time)||time%step||time>now||time<now-week-quarter)continue
    if(!byTime.has(time))byTime.set(time,{})
    byTime.get(time)[row.PriceArea]=row
  }
  const slots=new Map()
  for(const [t,{DK1,DK2}] of byTime){
    if(DK1&&DK2)slots.set(t,national(DK1,DK2))
  }
  const items=Object.entries(names).map(([id,name])=>({id,name,unit:'MW',source:'Energinet',intervalMs:quarter,url,points:[]}))
  // Timestamp = start of a completed UTC quarter. Do not interpolate absent areas or intervals.
  const end=Math.floor(now/quarter)*quarter
  for(let t=end-week;t<end;t+=quarter){
    for(const {id,points} of items){
      const value=sum(slots.get(t)?.[id],slots.get(t+step)?.[id],slots.get(t+2*step)?.[id])/3
      if(Number.isFinite(value))points.push([t,Math.round(value*100)/100])
    }
  }
  const valid=items.filter(a=>a.points.length)
  if(!valid.length)throw Error('Energinet: Ingen komplette danske kvarterstal')
  return valid
}
