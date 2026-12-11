import {parquetMetadata} from 'hyparquet'

const day = 86400000
const copenhagen = {latitude:'55.68', longitude:'12.57', timezone:'GMT'}

async function weather(get, endpoint, query, frequency, variable, unit = '°C') {
  const search = new URLSearchParams({...copenhagen, ...query})
  const data = JSON.parse(await get(endpoint + '?' + search))
  const records = data[frequency]
  if (data.utc_offset_seconds !== 0 || data[frequency + '_units']?.[variable] !== unit ||
      !Array.isArray(records?.time) || records.time.length !== records[variable]?.length) throw Error('nodata')
  const now = Date.now()
  return records.time.flatMap((time, i) => {
    const value = records[variable][i]
    // Hourly forecasts are indexed by valid time. Publish only elapsed hours.
    const stamp = Date.parse(frequency === 'hourly' ? time + 'Z' : time)
    return Number.isFinite(stamp) && stamp <= now && Number.isFinite(value) ? [[stamp,value]] : []
  })
}

async function copper({get,csv}) {
  const title = /^Mineral Commodity Summaries (\d{4}) Data Release - Commodity Salient U\.S\. and World Statistics$/i
  const search = new URLSearchParams({
    q:'Mineral Commodity Summaries Commodity Salient U.S. and World Statistics', max:'100', format:'json'
  })
  const catalog = 'https://www.sciencebase.gov/catalog/'
  const {items} = JSON.parse(await get(catalog + 'items?' + search))
  const releases = items.filter(item => title.test(item.title) && /^[a-f\d]{24}$/.test(item.id))
  releases.sort((a,b) => b.title.localeCompare(a.title))
  if (!releases.length) throw Error('nodata')
  const release = releases[0], edition = release.title.match(title)[1]
  const meta = JSON.parse(await get(catalog + 'item/' + release.id + '?format=json'))
  const file = meta.files.find(f => f.name === 'MCS' + edition + '_Commodities_Data.csv')
  if (!file?.url?.startsWith(catalog+'file/get/'+release.id+'?')) throw Error('nodata')
  const [header,...rows] = csv(await get(file.url))
  const cells = Object.fromEntries(header.map((h,i) => [h,i]))
  return rows.flatMap(r => {
    if (r[cells.Commodity] !== 'Copper' || r[cells.Country] !== 'United States' ||
        r[cells.Statistics_detail] !== 'Production: Mine, recoverable' || r[cells.Unit] !== 'thousand metric tons') return []
    const year = r[cells.Year], raw = r[cells.Value]?.replaceAll(',','')
    return /^\d{4}$/.test(year) && /^\d+(?:\.\d+)?$/.test(raw) ? [[year+'-12-31',Number(raw)]] : []
  })
}

async function parquetSuffix(get,url,length) {
  // The download server intermittently responds with HTTP 416 or a truncated range.
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const bytes = await get(url,{headers:{Range:'bytes=-'+length,'Accept-Encoding':'identity'},binary:true})
      if (bytes.length === length && String.fromCharCode(...bytes.subarray(-4)) === 'PAR1') return bytes
    } catch (error) {
      if (!['HTTP 416','range'].includes(error.message) || attempt === 4) throw error
    }
  }
  throw Error('nodata')
}

async function monthlyFlightCounts({get}) {
  const index = await get('https://www.opdi.aero/flight-list-data')
  const pattern = /href="(https:\/\/www\.eurocontrol\.int\/performance\/data\/download\/OPDI\/v\d+\/flight_list\/flight_list_(\d{4})(0[1-9]|1[012])\.parquet)"/gi
  const files = new Map()
  for (const [,url,year,month] of index.matchAll(pattern)) {
    files.set(Date.UTC(Number(year),Number(month),0),url)
  }
  const points = []
  for (const [monthEnd,url] of [...files].sort(([a],[b]) => a-b).slice(-12)) {
    // Read the length and PAR1 magic, then only the metadata footer. No flight rows are requested.
    const tail = await parquetSuffix(get,url,8)
    const size = new DataView(tail.buffer,tail.byteOffset,8).getUint32(0,true)+8
    if (size <= 8 || size > 2000000) throw Error('size')
    const footer = await parquetSuffix(get,url,size)
    const count = Number(parquetMetadata(footer,{geoparquet:false}).num_rows)
    if (!Number.isSafeInteger(count) || count < 1) throw Error('nodata')
    points.push([monthEnd,count])
  }
  return points
}

export const newResearch = {
  60: {
    label:'Danmark · rækker i Datagrundlags udtræk af CVR-virksomheder',
    unit:'virksomhedsrækker', ttl:1440, maxAge:21, seriesType:'reference', noSignal:true,
    attribution:'Erhvervsstyrelsen via Datafordeleren. Antal rækker i Datagrundlag.dk/MapCentias daterede udtræk af cvr.virksomhed. Tabellen omfatter de registrerede virksomheders gældende versioner.',
    sourceUrl:'https://datagrundlag.dk/data/cvr/virksomhed/',
    licenseUrl:'https://datagrundlag.dk/om/',
    run:async ({get}) => {
      const base = 'https://datagrundlag.s3.eu-west-1.amazonaws.com/filer/dk/schema=cvr/relation=virksomhed/'
      const collection = JSON.parse(await get(base+'collection.json'))
      const items = collection.links.filter(l => l.rel === 'item' && /^\.\/_gc2_snapshot_date=\d{4}-\d{2}-\d{2}\/item\.json$/.test(l.href))
        .map(l => l.href).sort().slice(-8)
      const points = []
      for (const href of items) {
        const {properties} = JSON.parse(await get(new URL(href,base).href))
        const count = properties['gc2:row_count']
        if (Number.isSafeInteger(count) && count > 0) points.push([properties.datetime,count])
      }
      return points
    }
  },
  75: {
    label:'USA · udvindelig kobberproduktion fra miner (USGS; seneste år kan være skøn)',
    attribution:'USGS National Minerals Information Center, Mineral Commodity Summaries. Årlig, udvindelig amerikansk mineproduktion i tusind metriske ton; observationen er dateret ved årets afslutning.',
    sourceUrl:'https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries',
    licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    unit:'tusind ton', ttl:10080, maxAge:800, run:copper
  },
  82: {
    label:'Europæisk luftrum · flyvninger i OPDI’s månedlige flyveliste',
    unit:'flyvninger', ttl:10080, maxAge:190,
    attribution:'OpenSky Network og EUROCONTROL Performance Review Commission (OPDI). Antal rækker i den publicerede flyveliste pr. kalendermåned. Dækningen afhænger af modtagernetværket.',
    sourceUrl:'https://www.opdi.aero/flight-list-data',
    licenseUrl:'https://www.opdi.aero/about',
    run:monthlyFlightCounts
  },
  84: {
    label:'København · vindprognose i 10 meters højde fra ECMWF IFS',
    attribution:'ECMWF IFS 0,25° formidlet af Open-Meteo, CC BY 4.0. Timeværdier ved 55,68° N, 12,57° Ø, dateret efter prognosens gyldighedstid i UTC.',
    sourceUrl:'https://open-meteo.com/en/docs/ecmwf-api',
    licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    unit:'m/s', ttl:360, maxAge:2,
    run:({get}) => weather(get,'https://api.open-meteo.com/v1/forecast',
      {hourly:'wind_speed_10m', wind_speed_unit:'ms', models:'ecmwf_ifs025', past_days:'6', forecast_days:'1'},'hourly','wind_speed_10m','m/s')
  },
  85: {
    label:'København · døgnmiddeltemperatur i Copernicus ERA5 (C3S/ECMWF via Open-Meteo)',
    attribution:'Copernicus Climate Change Service (C3S), ECMWF ERA5, formidlet af Open-Meteo. Reanalyseret temperatur to meter over jorden, middel for UTC-døgnet.',
    sourceUrl:'https://open-meteo.com/en/docs/historical-weather-api',
    licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    unit:'°C', ttl:1440, maxAge:12,
    run:({get}) => {
      const date = daysAgo => new Date(Date.now()-daysAgo*day).toISOString().slice(0,10)
      return weather(get,'https://archive-api.open-meteo.com/v1/archive',
        {daily:'temperature_2m_mean', models:'era5', start_date:date(155), end_date:date(6)},'daily','temperature_2m_mean')
    }
  },
  88: {
    label:'København · temperaturprognose 24 timer før gyldighed (Open-Meteo/ECMWF IFS)',
    attribution:'Open-Meteo Previous Runs, ECMWF IFS 0,25°, CC BY 4.0. Arkiveret 24-timers temperaturprognose i to meters højde ved København, dateret efter gyldighedstimen i UTC.',
    sourceUrl:'https://open-meteo.com/en/docs/previous-runs-api',
    licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    unit:'°C', ttl:360, maxAge:2,
    run:({get}) => weather(get,'https://previous-runs-api.open-meteo.com/v1/forecast',
      {hourly:'temperature_2m_previous_day1', models:'ecmwf_ifs025', past_days:'6', forecast_days:'1'},
      'hourly','temperature_2m_previous_day1')
  }
}
