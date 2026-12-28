import {abstractCues} from '../agents/research-analyst.mjs'
import {collectionStatus, refreshCollections} from './collections.mjs'

const day = 86400000
const journalNames = {
  quantitativeFinance: 'Quantitative Finance',
  financialMarkets: 'Journal of Financial Markets'
}
const periods = {arxiv: day / 2, quantitativeFinance: day / 2, financialMarkets: day / 2, openAlexQF: day / 2, openAlexFM: day / 2}
const topics = [
  ['Handel', /market mak|liquidity|order (?:book|flow|imbalance)|execution|microstructure|limit order|high.frequency|bid.ask|price impact|transaction costs?|intraday|price discovery/i],
  ['Maskinlæring', /machine learning|neural|transformer|reinforcement|language model|deep learning|artificial intelligence|sentiment|\bLLMs?\b|foundation model/i],
  ['Derivater', /options?|derivatives?|hedg(?:e|ing)|implied volatility|volatility surface|swaps?|futures/i],
  ['Faktorer', /factor|momentum|carry trade|risk premi|return predict|asset pricing|anomalies|cross.section|asset returns?|equity returns?|stock returns?|arbitrage|mean reversion/i],
  ['Portefølje', /portfolio|asset allocation|rebalanc|diversification|risk parity|drawdown|risk management|tail risk|expected shortfall|value.at.risk|covariance/i],
  ['Markedsdata', /trading|forecast|volatility|exchange rate|bitcoin|cryptocurrenc|financial markets?|stock markets?|predicting|market impact|commodity prices|backtest|market timing|market efficiency/i]
]
const clean = value => String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1')
  .replace(/<[^>]{1,400}>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
  .replace(/&(?:apos|#39);/g,"'").replace(/\s+/g,' ').trim().slice(0,420)

function paper(title, authors, date, url, venue, type) {
  title = clean(title)
  const topic = topics.find(([,match]) => match.test(title))?.[0]
  if (!topic || /^(?:erratum|editorial|corrigendum|retraction|withdrawn|correction)\b/i.test(title)) return null
  return {title, authors: clean(authors).slice(0,260), date, url, venue, type, topic}
}

export function crossref(text, key) {
  const rows = JSON.parse(text).message.items
  return rows.flatMap(row => {
    const doi = row.DOI?.toLowerCase()
    if (!/^10\.\d{4,9}\/[-a-z0-9._;()/:]+$/.test(doi) || row.type !== 'journal-article') return []
    const parts = [row['published-online'],row.published,row['published-print']]
      .map(date => date?.['date-parts']?.[0]).find(values => values?.length === 3)
    if (!parts) return []
    const date = parts.map(n => String(n).padStart(2,'0')).join('-')
    const names = (row.author || []).map(a => [a.given,a.family].filter(Boolean).join(' ')).filter(Boolean)
    const authors = names.slice(0,4).join(', ') + (names.length > 4 ? ' m.fl.' : '')
    return [paper(row.title?.[0], authors, date, 'https://doi.org/'+doi, journalNames[key], 'Tidsskrift')]
  }).filter(Boolean)
}

function cuesFor(block) {
  const match=block.match(/<(summary|description)\b[^>]*>([\s\S]*?)<\/\1>/i)
  if(!match)return null
  const text=match[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1')
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/^\s*arXiv:[\s\S]*?Abstract:\s*/i,'')
  return abstractCues(text)
}

function tag(xml, name) {
  return clean(xml.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+name+'>','i'))?.[1])
}
export function arxiv(xml) {
  const rows = xml.match(/<entry\b[^>]*>[\s\S]*?<\/entry>|<item\b[^>]*>[\s\S]*?<\/item>/gi) || []
  return rows.map(block => {
    const id = (tag(block,'id') || tag(block,'link') || tag(block,'guid')).match(/arxiv\.org\/abs\/(\d{4}\.\d{4,5})(?:v\d+)?$/i)?.[1]
    if (!id) return null
    const names = [...block.matchAll(/<author\b[^>]*>([\s\S]*?)<\/author>/gi)].map(a => tag(a[1],'name'))
    const authors = names.length ? names.slice(0,4).join(', ')+(names.length > 4 ? ' m.fl.' : '') : tag(block,'dc:creator')
    const time = Date.parse(tag(block,'published') || tag(block,'pubDate') || tag(block,'dc:date'))
    if (!Number.isFinite(time)) return null
    const entry=paper(tag(block,'title').replace(/\s*\(arXiv:.*$/,'').replace(/^\s*\[.*?\]\s*/,''), authors,
      new Date(time).toISOString().slice(0,10), 'https://arxiv.org/abs/'+id,'arXiv','Preprint')
    const cues=cuesFor(block)
    return entry&&cues?{...entry,cues}:entry
  }).filter(Boolean)
}

export function mergePapers(key, previous, now, incoming) {
  const records = new Map()
  for (const row of [...previous,...incoming]) {
    const time = Date.parse(row?.date)
    if (!row?.title || !Number.isFinite(time) || time > now || now-time > 365*day) continue
    if (new Date(time).toISOString().slice(0,10) !== row.date) continue
    if (!/^https:\/\/(?:arxiv\.org\/abs\/\d{4}\.\d{4,5}|doi\.org\/10\.\d{4,9}\/[-a-z0-9._;()/:]+)$/i.test(row.url)) continue
    records.set(row.url,row)
  }
  const titleKey = row => row.title.toLowerCase().replace(/[^\p{L}\d]/gu,'')
  const published = new Set([...records.values()].filter(row => row.type === 'Tidsskrift').map(titleKey))
  const seen = new Set()
  return [...records.values()].sort((a,b) => b.date.localeCompare(a.date)).filter(row => {
    const title = titleKey(row)
    if (row.type === 'Preprint' && published.has(title)) return false
    if (!title || seen.has(title)) return false
    seen.add(title)
    return true
  }).slice(0, key === 'all' ? 180 : 75)
}

async function preprints(get) {
  const api = 'https://export.arxiv.org/api/query?search_query=cat:q-fin.TR+OR+cat:q-fin.PM+OR+cat:q-fin.ST&sortBy=submittedDate&sortOrder=descending&max_results=70'
  try {
    const rows = arxiv(await get(api))
    if (rows.length) return rows
  } catch { /* Daily announcements are available independently of the search API. */ }
  return arxiv(await get('https://rss.arxiv.org/rss/q-fin'))
}
function journal(key, issn) {
  return async get => {
    const url = 'https://api.crossref.org/journals/'+issn+'/works?sort=published-online&order=desc&rows=20&select=title,author,DOI,published-online,type'
    return crossref(await get(url,{timeoutMs:45000}),key)
  }
}

export function openAlex(text, key) {
  return JSON.parse(text).results.map(row => {
    const names = (row.authorships || []).map(a => a.author?.display_name).filter(Boolean)
    const authors = names.slice(0,4).join(', ') + (names.length > 4 ? ' m.fl.' : '')
    if (!row.doi?.startsWith('https://doi.org/10.')) return null
    return paper(row.title, authors, row.publication_date, row.doi.toLowerCase(), journalNames[key], 'Tidsskrift')
  }).filter(Boolean)
}
function alexJournal(key, issn) {
  return async get => {
    const url = 'https://api.openalex.org/works?filter=primary_location.source.issn:'+issn+',type:article&sort=publication_date:desc&per_page=40&select=title,doi,publication_date,authorships'
    return openAlex(await get(url,{timeoutMs:45000}),key)
  }
}

const jobs = {
  arxiv: preprints,
  openAlexQF: alexJournal('quantitativeFinance','1469-7696'),
  openAlexFM: alexJournal('financialMarkets','1386-4181'),
  quantitativeFinance: journal('quantitativeFinance','1469-7696'),
  financialMarkets: journal('financialMarkets','1386-4181')
}
export const refreshPapers = (db, run=jobs) => refreshCollections(db,run,periods,mergePapers,periods)
export async function paperStatus(db) {
  const sources = await collectionStatus(db,periods)
  const rows = Object.values(sources).flatMap(source => source.items)
  return {sources, items: mergePapers('all',[],Date.now(),rows)}
}

// Accept one public metadata snapshot only for a failed, recorded journal request.
// Match its timestamp so a newer worker result always wins.
export async function recoverJournal(db, key, attempted, snapshot) {
  const name = key === 'openAlexQF' ? 'quantitativeFinance' : key === 'openAlexFM' ? 'financialMarkets' : null
  if (!name || !Number.isSafeInteger(attempted) || !Array.isArray(snapshot?.results) || snapshot.results.length > 40) return null
  const prefix = name === 'quantitativeFinance' ? 'https://doi.org/10.1080/14697688.' : 'https://doi.org/10.1016/j.finmar.'
  const now = Date.now()
  const old = (await collectionStatus(db,periods))[key]
  if (old.attempted !== attempted || old.success >= attempted || now - attempted > 3600000) return null
  const parsed = openAlex(JSON.stringify(snapshot),name).filter(row => row.url.startsWith(prefix))
  const valid = mergePapers(key,[],now,parsed)
  if (!valid.length) return null
  const items = mergePapers(key,old.items,now,valid)
  const saved = await db.prepare(`UPDATE world_cache SET success=?,due=?,payload=?
    WHERE key=? AND attempted=? AND COALESCE(success,0) < attempted`)
    .bind(now,now+periods[key],JSON.stringify(items),key,attempted).run()
  return saved.meta.changes ? {key,attempted,received:valid.length,stored:items.length} : null
}
