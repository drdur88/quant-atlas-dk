const day = () => new Date().toISOString().slice(0, 10)
const duneModel = 'dbt_subprojects/hourly_spellbook/models/_sector/cex/addresses/chains/bitcoin/cex_bitcoin_addresses.sql'
const llamaRegistry = 'src/peggedData/peggedData.ts'
const dailyReference = {ttl: 1440, maxAge: 4, noSignal: true, seriesType: 'reference'}

// Date these coverage counts by the day the register was observed. An old
// address in a current register is not a new listing or an on-chain transfer.
function coverage(values, date = day()) {
  const count = new Set(values).size
  if (!count) throw Error('nodata')
  return [[date, count]]
}

export const newMarkets = {
  7: {
    label: 'Bitcoin · transaktioner pr. afsluttet UTC-døgn', unit: 'transaktioner',
    ttl: 360, maxAge: 4, attribution: 'Coin Metrics Community Network Data · CC BY-NC 4.0',
    sourceUrl: 'https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=TxCnt&frequency=1d&page_size=150&paging_from=end',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
    async run({get}) {
      const {data} = JSON.parse(await get(this.sourceUrl))
      const today = day()
      return data.filter(r => r.asset === 'btc' && r.time.slice(0, 10) < today &&
        r.TxCnt != null && /^\d+$/.test(r.TxCnt)).map(r => [r.time.slice(0, 10), Number(r.TxCnt)])
    }
  },
  90: {
    ...dailyReference, label: 'Børskoder i Kaikos referenceregister · optalt på dagen',
    unit: 'børskoder', attribution: 'Kaiko Reference Data · omfatter også historiske børser',
    sourceUrl: 'https://reference-data-api.kaiko.io/v1/exchanges',
    async run({get}) {
      const result = JSON.parse(await get(this.sourceUrl))
      if (result.result !== 'success') throw Error('nodata')
      return coverage(result.data.filter(r => r.name && r.code).map(r => r.code))
    }
  },
  91: {
    ...dailyReference, label: 'Ethereum · unikke tokenkontrakter i CoinGeckos tokenliste',
    unit: 'kontrakter', attribution: 'Data provided by CoinGecko · optalt i listens daterede udgave',
    sourceUrl: 'https://tokens.coingecko.com/uniswap/all.json',
    async run({get}) {
      const list = JSON.parse(await get(this.sourceUrl))
      if (list.name !== 'CoinGecko' || !Number.isFinite(Date.parse(list.timestamp))) throw Error('nodata')
      const addresses = list.tokens.filter(t => t.chainId === 1 && /^0x[\da-f]{40}$/i.test(t.address))
        .map(t => t.address.toLowerCase())
      return coverage(addresses, new Date(list.timestamp).toISOString().slice(0, 10))
    }
  },
  95: {
    ...dailyReference, label: 'DefiLlama · aktiver i stablecoinregistret, optalt på dagen',
    unit: 'aktiv-id’er', attribution: 'DefiLlama · registerdækning inklusive historiske poster',
    sourceUrl: 'https://github.com/DefiLlama/peggedassets-server/blob/master/' + llamaRegistry,
    async run({get}) {
      const source = await get('https://raw.githubusercontent.com/DefiLlama/peggedassets-server/master/' + llamaRegistry)
      if (!source.includes('] as PeggedAsset[]')) throw Error('nodata')
      const ids = [...source.matchAll(/^    id:\s*["'](\d+)["'],/gm)].map(match => match[1])
      if (ids.length !== (source.match(/^    id:/gm) || []).length) throw Error('nodata')
      return coverage(ids)
    }
  },
  96: {
    ...dailyReference, label: 'Bitcoin · unikke børsadresser i Dune Spellbook, optalt på dagen',
    unit: 'adresser', attribution: 'Dune Spellbook · cex_bitcoin.addresses',
    sourceUrl: 'https://github.com/duneanalytics/spellbook/blob/main/' + duneModel,
    async run({get}) {
      const source = await get('https://raw.githubusercontent.com/duneanalytics/spellbook/main/' + duneModel)
      if (!source.includes('SELECT blockchain, address, cex_name')) throw Error('nodata')
      const addresses = [...source.matchAll(/\(\s*'bitcoin'\s*,\s*'([a-zA-Z0-9]+)'/g)].map(match => match[1])
      return coverage(addresses)
    }
  }
}
