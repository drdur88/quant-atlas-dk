// Regional markers locate aggregates. They are not individual tank locations.
const week = 7 * 86400000
function dateOnly(t) { return new Date(t).toISOString().slice(0, 10) }
function validPair(date, previousDate, value, previous) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Date.parse(date) - Date.parse(previousDate) === week &&
    [value,previous].every(x => Number.isFinite(x) && x >= 0)
}
export async function fetchOil(get) {
  const url = 'https://ir.eia.gov/wpsr/table4.csv'
  const [header,...rows] = (await get(url)).replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(line => line.split(',').map(col => col.replaceAll('"','').trim()))
  const toISO = s => s.replace(/^(\d\d)\/(\d\d)\/(\d\d)$/, '20$3-$1-$2')
  const date = toISO(header[1]), previousDate = toISO(header[2])
  const items = [
    ['us','Commercial (Excluding SPR)','USA uden strategisk reserve',38.5,-100],
    ['padd1','East Coast (PADD 1)','USA · Østkysten',37.5,-77.4],
    ['padd2','Midwest (PADD 2)','USA · Midtvesten',42,-90],
    ['padd3','Gulf Coast (PADD 3)','USA · Golfkysten',29.8,-94.5],
    ['padd4','Rocky Mountain (PADD 4)','USA · Rocky Mountains',42.9,-107.6],
    ['padd5','West Coast (PADD 5)','USA · Vestkysten',37.7,-121.4],
    ['cushing','Cushing','Cushing, Oklahoma',35.98,-96.77],
    ['spr','SPR','USA · Strategisk reserve',30.2,-90.5]
  ].flatMap(([key,label,area,lat,lon]) => {
    const row = rows.find(r => r[0] === label)
    if (!row?.[1] || !row[2]) return []
    const value = Number(row[1]), previous = Number(row[2])
    if (!validPair(date, previousDate, value, previous)) return []
    return [{id:'oil-'+key,name:'Råolie · '+area,lat,lon,date,previousDate,url,value,previous,unit:'mio. tønder'}]
  })
  if (!items.length) throw Error('EIA: Ingen gyldige olietal')
  return items
}
export async function fetchGas(get) {
  const url = 'https://ir.eia.gov/ngs/wngsr.json'
  const {series,current_week:date,week_ago:previousDate} = JSON.parse((await get(url)).replace(/^\uFEFF/, ''))
  const items = [
    [48,'USA · 48 sammenhængende stater',39,-96],
    [31,'USA · Øst',41.7,-76.3],
    [32,'USA · Midtvesten',45.3,-93.3],
    [33,'USA · Sydcentrale stater',32,-99.2],
    [34,'USA · Bjergstaterne',39.3,-111.1],
    [35,'USA · Stillehavskysten',44.3,-122.6]
  ].flatMap(([region,area,lat,lon]) => {
    const s = series.find(r => r.series_id?.toLowerCase() === 'png.nw2_epg0_swo_r'+region+'_bcf.w')
    const value = s?.data.find(p=>p[0]===date)?.[1], previous = s?.data.find(p=>p[0]===previousDate)?.[1]
    if (!validPair(date,previousDate,value,previous)) return []
    return [{id:'gas-us-'+region,name:'Naturgas · '+area,lat,lon,date,previousDate,url,value,previous,unit:'mia. kubikfod'}]
  })
  if (!items.length) throw Error('EIA: Ingen gyldige gastal')
  return items
}
const areas = [
  ['eu','EU samlet',50.85,4.35],['dk','Danmark',56.25,9.5],
  ['de','Tyskland',51.2,10.5],['fr','Frankrig',46.6,2.4],
  ['it','Italien',44.3,11.3],['es','Spanien',40.3,-3.6],
  ['at','Østrig',47.62,14.2],['nl','Nederlandene',52.6,5.7]
]
export async function fetchEuGas(get, codes=areas.map(a=>a[0])) {
  const results = await Promise.allSettled(areas.filter(a=>codes.includes(a[0])).map(async ([code,country,lat,lon])=>{
    const url = 'https://gas.kyos.com/gas/'+code
    const page = await get(url)
    if(page.match(/^\s*country:\s*"([A-Z]+)"/m)?.[1] !== code.toUpperCase()) throw Error('Land afviger')
    const {date,value,inventory} = JSON.parse(page.match(/^\s*current:\s*(\[.*\]),?\s*$/m)[1])[0]
    const history = JSON.parse(page.match(/^\s*history:\s*(\{.*\}),?\s*$/m)[1]).fullness.data
    const previousDate = dateOnly(Date.parse(date)-week)
    const previous = history.find(p=>dateOnly(p.ts)===previousDate)?.now
    if (!validPair(date,previousDate,value,previous)) throw Error('Ufuldstændig lagerhistorik')
    return {id:'gas-eu-'+code,name:'Gaslagre · '+country,country,lat,lon,date,previousDate,url,value,previous,unit:'%',inventoryTWh:inventory}
  }))
  const items = results.filter(r=>r.status==='fulfilled').map(r=>r.value)
  if(!items.length) throw Error('KYOS: Ingen gyldige gastal')
  return items
}
