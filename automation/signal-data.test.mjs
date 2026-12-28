import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyze} from './feeds/analysis.mjs'
import {score} from '../energy-model.mjs'
import {all,csv,mergePoints,retryDelay} from './feeds/engine.mjs'
import {selectSource,publicSources} from './feeds/public-sources.mjs'
import {fetchQuarterPower} from './feeds/power.mjs'

test('Energy and markets use the same prior sample and ignore future delivery prices',()=>{
  const now=Date.UTC(2026,1,1)
  const points=Array.from({length:21},(_,i)=>[now+(i-20)*3600000,i+1])
  const z=analyze(points,now,{maxAge:1}).z
  assert.ok(Math.abs(z-10.5/Math.sqrt(35))<1e-12)
  assert.equal(score([...points,[now+3600000,12345]],now),z)
  assert.equal(score(points.slice(1),now),null)
  assert.equal(score(points.map(([t])=>[t,30]),now),null)
})
test('Keep the original vintage only for first-release unemployment',()=>{
  const t=Date.UTC(2026,10,1)
  assert.deepEqual(mergePoints(24,[[t,4]],[[t,4.1]],t),[[t,4]])
  assert.deepEqual(mergePoints(31,[[t,4]],[[t,4.1]],t),[[t,4.1]])
})
test('Only public readers run without credentials and native APIs stay available',()=>{
  for(const id of [24,32,38,59,70,71]){
    const f=all.find(f=>f.id===id)
    assert.equal(selectSource(f,{}).run,publicSources[id].run)
    assert.equal(selectSource(f,{}).secret,null)
    assert.equal(selectSource(f,{[f.secret]:'configured'}),f)
    assert.equal(selectSource(f,{}).unit,f.unit)
  }
  assert.equal(selectSource(all.find(f=>f.id===52),{}).secret,'FINRA_CLIENT_PAIR')
})
test('FRED fallbacks reject wrong series, blank and invalid observation periods',async()=>{
  for(const [id,code] of [[32,'A191RL1Q225SBEA'],[38,'RSAFS']]){
    const run=header=>publicSources[id].run({get:async()=>['observation_date,'+header,'2025-01-01,3','2025-02-01,.','2025-03-01,','2025-13-01,5'].join('\n'),csv})
    assert.deepEqual(await run(code),[['2025-01-01',3]])
    await assert.rejects(run('other'))
  }
})
test('Companies House requires the active PLC filters and an unambiguous total',async()=>{
  const html='<input name="type" value="plc" checked><input name="status" value="active" checked>'
  const p='<p class="govuk-heading-m">3,825 results</p>'
  const run=s=>publicSources[59].run({get:async()=>s})
  assert.equal((await run(html+p+p))[0][1],3825)
  await assert.rejects(run(html.replace('active','dissolved')+p))
  await assert.rejects(run(html+p+p.replace('825','826')))
})
test('DK1 reuses a single auction response without substituting DKK for EUR',async()=>{
  const t=Date.UTC(2026,0,1,12)
  let calls=0
  const get=async()=>{
    calls++
    return JSON.stringify({dataset:'DayAheadPrices',records:[{TimeUTC:new Date(t).toISOString(),PriceArea:'DK1',DayAheadPriceDKK:-15,DayAheadPriceEUR:-2}]})
  }
  const [dkk]=await fetchQuarterPower(get,t)
  const [eur]=await fetchQuarterPower(get,t,'EUR')
  assert.equal(calls,1)
  assert.equal(dkk.points[0][1],-15)
  assert.equal(eur.points[0][1],-2)
  assert.equal(eur.unit,'EUR/MWh')
})
test('Retry only temporary fetch errors and respect long Retry-After headers',()=>{
  assert.equal(retryDelay({message:'HTTP 403'}),null)
  assert.equal(retryDelay({message:'HTTP 429',retryAfter:'90'}),null)
  assert.equal(retryDelay({message:'HTTP 429',retryAfter:'6'}),6000)
  assert.equal(retryDelay({message:'HTTP 503',retryAfter:'Wed, 01 Jan 2025 00:00:08 GMT'},Date.UTC(2025,0,1)),8000)
})

import {addCheckedMonth} from './feeds/checked-months.mjs'
test('Manual checks neither manufacture network success nor overwrite newer or conflicting observations',()=>{
  const feed={id:24,points:[],status:'error',attempted:Date.UTC(2026,11,28,12),reason:'HTTP 403',success:null}
  const reviewed=addCheckedMonth(feed)
  assert.deepEqual(reviewed.points,[[Date.UTC(2026,10,1),4]])
  assert.equal(reviewed.status,'error')
  assert.equal(reviewed.reason,feed.reason)
  assert.equal(reviewed.success,null)
  for(const f of [{...feed,id:52},{...feed,status:'ok'},{...feed,points:[[Date.UTC(2026,11,1),4.3]]},
    {...feed,points:[[Date.UTC(2026,10,1),3.9]]}])assert.equal(addCheckedMonth(f),f)
})
