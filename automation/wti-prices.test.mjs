import test from 'node:test'
import assert from 'node:assert/strict'
import {alt} from './feeds/alt.mjs'
import {analyze,clean} from './feeds/analysis.mjs'
import {fetchPrices} from './feeds/energy-prices.mjs'

const day=86400000, boundary=Date.parse('2026-12-30T00:00:00Z')
const xls='https://www.eia.gov/dnav/pet/hist_xls/RWTCd.xls'
const html='https://www.eia.gov/dnav/pet/hist/RWTCD.htm'
const fred='https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILWTICO'
const old=[['2026-12-18',85],['2026-12-22',86.64]]
const title='<title>Cushing, OK WTI Spot Price FOB (Dollars per Barrel)</title>'
const week=(start,values)=>'<tr><td>'+start+' to Fri</td>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const latest=week('2026 Dec-21',['&nbsp;',86.64,87.5,'',''])

async function readFeed(book,page,calls=[]){
  return alt[11].run({
    async get(url){
      calls.push(url)
      const data=url===xls?book:page
      if(data instanceof Error)throw data
      return data
    },
    excel:rows=>rows
  })
}

test('RWTC keeps the six-hour TTL and uses only the workbook through exactly eight days',async t=>{
  t.mock.method(Date,'now',()=>boundary)
  const calls=[]
  assert.equal(alt[11].ttl,360)
  assert.equal(alt[11].maxAge,8)
  assert.equal(alt[11].sourceUrl,html)
  assert.deepEqual(await readFeed(old,title+latest,calls),old)
  assert.deepEqual(calls,[xls])
})

test('one millisecond later RWTC checks EIA HTML once and accepts only newer valid observations',async t=>{
  t.mock.method(Date,'now',()=>boundary+1)
  const calls=[]
  const future=week('2026 Dec-28',['','','',120,121])
  const rows=await readFeed(old,title+latest+future,calls)
  assert.deepEqual(calls,[xls,html])
  assert.deepEqual(rows,[...old,['2026-12-23',87.5]])
  assert.equal(analyze(clean(rows,Date.now()),Date.now(),alt[11]).state,'short')
})

test('failed, wrong-series, older and tied HTML preserve the workbook dates and stale state',async t=>{
  t.mock.method(Date,'now',()=>boundary+1)
  for(const page of [new Error('HTTP 503'),latest,'<title>Brent Spot Price</title>'+latest,
    title+week('2026 Dec-21',[90,'','','','']),title+week('2026 Dec-21',[90,99,'','',''])]){
    const calls=[]
    const rows=await readFeed(old,page,calls)
    assert.deepEqual(calls,[xls,html])
    assert.deepEqual(rows,old)
    assert.equal(analyze(clean(rows,Date.now()),Date.now(),alt[11]).state,'stale')
  }
})

test('invalid workbook falls back to validated weekdays without manufacturing holiday prices',async t=>{
  t.mock.method(Date,'now',()=>boundary)
  const page=title+week('2026 Dec-21',[-2,0,'&nbsp;',87,''])+week('2026 Dec-29',[90,91,92,93,94])
  const invalid=[['2026-12-24',''],['2026-12-28','n.a.'],['2026-12-31',100]]
  for(const book of [invalid,new Error('HTTP 502')]){
    assert.deepEqual(await readFeed(book,page),[['2026-12-21',-2],['2026-12-22',0],['2026-12-24',87]])
  }
  assert.deepEqual(await readFeed(invalid,latest),[])
  await assert.rejects(readFeed(invalid,new Error('HTTP 503')),/HTTP 503/)
  const calls=[]
  await assert.rejects(readFeed(new Error('HTTP 429'),page,calls),/HTTP 429/)
  assert.deepEqual(calls,[xls])
})

test('energy spot checks FRED on elapsed age even with more than 400 EIA observations',async t=>{
  let now=boundary
  t.mock.method(Date,'now',()=>now)
  const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
  const history=Array.from({length:81},(_,i)=>{
    const d=new Date(boundary-(9+7*(81-i))*day)
    return week(d.getUTCFullYear()+' '+months[d.getUTCMonth()]+'-'+d.getUTCDate(),[81,82,83,84,85])
  }).join('')
  const page=title+history+week('2026 Dec-21',[84,86.64,'','',''])
  const calls=[]
  let csv='observation_date,DCOILWTICO\n2026-12-23,87.5'
  async function get(url){
    if(url===html||url===fred)calls.push(url)
    return url===html?page:url===fred?csv:''
  }
  const [before]=await fetchPrices(get)
  assert.ok(before.points.length>400)
  assert.deepEqual(before.points.at(-1),[boundary-8*day,86.64])
  assert.deepEqual(calls,[html])
  calls.length=0
  now++
  const [after]=await fetchPrices(get)
  assert.deepEqual(calls,[html,fred])
  assert.equal(after.source,'EIA via FRED')
  assert.deepEqual(after.points.at(-1),[boundary-7*day,87.5])
  csv='observation_date,DCOILBRENTEU\n2026-12-23,99'
  assert.deepEqual((await fetchPrices(get))[0],before)
})
