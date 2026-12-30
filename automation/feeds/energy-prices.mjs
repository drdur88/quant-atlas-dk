// Daily physical spot assessments. The existing feed 11 only retains a short
// WTI window. Here the two crudes have the same lookback for matched spreads.
const day=86400000
const wti=['WTI','WTI · Cushing','pet/hist/RWTCD.htm','DCOILWTICO',/WTI Spot Price/i]
export const wtiSourceURL='https://www.eia.gov/dnav/'+wti[2]
export const spotMaxAge=8
const markets=[
  wti,
  ['Brent','Brent · Europa','pet/hist/RBRTED.htm','DCOILBRENTEU',/Brent Spot Price/i],
  ['HH','Henry Hub · Naturgas','ng/hist/RNGWHHDd.htm','DHHNGSP',/Henry Hub Natural Gas Spot Price/i]
]
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
function parsed(rows,today){
  const valid=new Map()
  for(const [t,raw] of rows){
    if(!Number.isFinite(t)||t>today||t<today-731*day)continue
    // Do not turn blank cells and market holidays into zeroes. Spot can be negative.
    if(!/^-?\d+(?:\.\d+)?$/.test(raw))continue
    const n=Number(raw)
    if(Number.isFinite(n))valid.set(t,n)
  }
  return [...valid].sort((a,b)=>a[0]-b[0])
}
function eia(text,check,today){
  if(!check.test(text.match(/<title>([^<]*)<\/title>/i)?.[1]||''))return []
  const rows=[]
  // EIA publishes weeks as Monday-Friday columns, with blank holiday cells.
  for(const row of text.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)?.slice(-260)||[]){
    const cells=Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>m[1].replace(/<[^>]+>|&nbsp;|&#160;/gi,' ').trim())
    const m=cells[0]?.match(/^(\d{4})\s+([A-Za-z]{3})-\s*(\d{1,2})\s+to\b/)
    if(!m||cells.length!==6)continue
    const month=months.indexOf(m[2]),start=Date.UTC(+m[1],month,+m[3])
    if(month<0||new Date(start).getUTCMonth()!==month||new Date(start).getUTCDay()!==1)continue
    for(let i=0;i<5;i++)rows.push([start+i*day,cells[i+1]])
  }
  return parsed(rows,today)
}
export function parseWtiTable(text,now){
  return eia(text,wti[4],Math.floor(now/day)*day)
}
function fred(text,key,today){
  const [header,...lines]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
  if(!['observation_date,'+key,'DATE,'+key].includes(header))return []
  const rows=[]
  for(const line of lines.slice(-560)){
    const [date,price]=line.split(',')
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue
    const time=Date.parse(date)
    if(Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date)rows.push([time,price?.trim()])
  }
  return parsed(rows,today)
}
async function load(get,[id,name,path,key,check],now){
  const today=Math.floor(now/day)*day
  const unit=id==='HH'?'USD/MMBtu':'USD/tønde'
  const url='https://www.eia.gov/dnav/'+path
  const opts={timeoutMs:10000}
  let points=[]
  try{points=eia(await get(url,opts),check,today)}catch{}
  const newest=points.at(-1)?.[0]
  if(points.length<400||now-newest>spotMaxAge*day){
    try{
      const other=fred(await get('https://fred.stlouisfed.org/graph/fredgraph.csv?id='+key,opts),key,today)
      if(other.length&&(!points.length||other.at(-1)[0]>newest||(other.at(-1)[0]===newest&&other.length>points.length))){
        return {id,name,unit,source:'EIA via FRED',url:'https://fred.stlouisfed.org/series/'+key,points:other}
      }
    }catch{}
  }
  if(points.length)return {id,name,unit,source:'EIA',url,points}
}
export async function fetchPrices(get){
  const now=Date.now()
  const rows=(await Promise.all(markets.map(m=>load(get,m,now)))).filter(Boolean)
  if(!rows.length)throw Error('Ingen gyldige spotpriser fra EIA eller FRED')
  return rows
}
