// ERS republishes the national NASS prices received by farmers in table 9.
// Restrict the large download to that table as it streams through engine.get.
export const cornSource = {
  sourceUrl: 'https://www.ers.usda.gov/data-products/feed-grains-database/feed-grains-yearbook-tables',
  attribution: 'USDA NASS via USDA ERS · Feed Grains Yearbook, tabel 9 · månedlig amerikansk producentpris'
}
const url = 'https://www.ers.usda.gov/media/5766/feed-grains-yearbook-tables-all-years.csv'
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const table = /Table 9\s*--\s*Corn and sorghum: (?:Average )?prices received by farmers, United States/i

export async function corn({get,csv}) {
  const raw = await get(url,{linesMatching:line=>table.test(line), timeoutMs:45000})
  const [header,...rows] = csv(raw)
  const columns = header.map(s=>s.toLowerCase())
  const points = new Map()
  for (const row of rows) {
    const field = key=>row[columns.indexOf(key)]?.trim() || ''
    if (!table.test(field('table_name')) || !/^corn$/i.test(field('commodity')) ||
        !/^United States$/i.test(field('geography')) || !/^monthly$/i.test(field('frequency')) ||
        !/^dollars per bushel$/i.test(field('unit')) || !/^prices? received by farmers$/i.test(field('attribute'))) continue
    const year = Number(field('year'))
    const month = months.indexOf(field('timeperiod').slice(0,3).toLowerCase())+1
    const value = Number(field('amount'))
    if (!Number.isInteger(year) || year<2000 || !month || !Number.isFinite(value) || value<=0) continue
    const date = year+'-'+String(month).padStart(2,'0')+'-01'
    if (points.has(date) && points.get(date)!==value) throw Error('Conflicting USDA prices')
    points.set(date,value)
  }
  // The monthly records use calendar years. Only annual records use Sep-Aug.
  if (!points.size) throw Error('nodata')
  return [...points].sort(([a],[b])=>a.localeCompare(b))
}
