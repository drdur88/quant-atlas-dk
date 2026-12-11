import test from 'node:test'
import assert from 'node:assert/strict'
import {currencyRates,normalizeHolding,parsePortfolio,stressTest,fromNetwork,portfolioSummary} from '../radar-portfolio.mjs'

const now=Date.UTC(2025,0,20),day=86400000
const feed=(id,points,status='ok')=>({id,points,status})
const status={now,feeds:[
  feed(27,[[now-day,6],[now,7],[now+day,10]]),
  feed(50,[[now-day,1.25]]),feed(28,[[now,10]]),
  feed(33,[[now,140]]),feed(53,[[now-day,12]])
]}
const position={id:'p1',name:'Test',country:'USA',sector:'Teknologi',currency:'USD',amount:100,exposure:{oil:-.2,equity:1,rate:-2},updatedAt:now}
const rates=currencyRates(status)
const holding=normalizeHolding(position)
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)

test('Only same-day observations are used for each FX chain',()=>{
  assert.equal(rates.DKK.rate,1)
  assert.equal(rates.USD.rate,7)
  assert.deepEqual(rates.EUR,{rate:7.5,time:now-day,ids:[27,50]})
  approx(rates.NOK.rate,.7)
  approx(rates.SEK.rate,.625)
  approx(rates.JPY.rate,.05)
  const incomplete=currencyRates({now,feeds:[status.feeds[0],
    feed(28,[[now,10]],'error'),feed(33,[[now,0]]),
    feed(50,[[now-2*day,1.2]]),feed(53,[[now-day,11]])]})
  assert.deepEqual(Object.keys(incomplete),['DKK','USD'])
  for(const quote of [[now-8*day,7],[now+day,7],[now,null],[now,NaN],[now,-1]]){
    assert.equal(currencyRates({now,feeds:[feed(27,[quote])]}).USD,undefined)
  }
})

test('Position backups preserve assumptions and reject malformed or ambiguous data',()=>{
  const data={version:1,positions:[position]}
  assert.equal(holding.exposure.power,0)
  assert.deepEqual(parsePortfolio(JSON.parse(JSON.stringify(data))),[holding])
  assert.throws(()=>parsePortfolio({...data,version:2}))
  assert.throws(()=>parsePortfolio({...data,positions:[position,position]}))
  assert.throws(()=>parsePortfolio({...data,positions:Array(1001).fill(position)}))
  for(const change of [{name:''},{sector:' '},{country:null},{amount:-1},{amount:NaN},{amount:'1'},{currency:'XYZ'},
    {manualFx:0},{manualFx:7,currency:'DKK'},{id:'<img>'},{updatedAt:0},{invalid:1},
    {exposure:{equity:101}},{exposure:{gas:'0'}},{exposure:{unknown:4}}]){
    assert.throws(()=>parsePortfolio({...data,positions:[{...position,...change}]}))
  }
})

test('Scenario composes local return, interest in percentage points and FX multiplicatively',()=>{
  const shock={oil:10,equity:5,rate:1,USD:-5}
  const out=stressTest([holding],rates,shock,50)
  assert.equal(out.total,700)
  approx(out.after,700*1.01*.95)
  approx(out.change,700*(1.01*.95-1))
  approx(out.low,700*.965*.95)
  approx(out.high,700*1.055*.95)
  assert.deepEqual(out.rows[0].impacts,[-2,0,0,0,5,-2])
  assert.equal(stressTest([holding],rates).change,0)
  assert.equal(stressTest([holding],rates,{equity:-150}).after,0)
  assert.equal(stressTest([holding],rates,{USD:-100}).after,0)
  for(const bad of [{USD:-101},{equity:NaN},{power:Infinity},{unknown:12},{DKK:1}]){
    assert.throws(()=>stressTest([holding],rates,bad))
  }
  assert.throws(()=>stressTest([holding],rates,{},110))
})

test('Missing quotes suppress totals. An explicit local rate can substitute or override',()=>{
  const cash=normalizeHolding({...position,id:'p2',currency:'DKK',exposure:{}})
  const out=stressTest([holding,cash],currencyRates(),{equity:10})
  assert.equal(out.missing,1)
  assert.equal(out.rows[1].value,100)
  for(const k of ['total','after','change','low','high'])assert.equal(out[k],null)
  const manual=normalizeHolding({...holding,manualFx:8})
  for(const quotes of [rates,currencyRates()]){
    const priced=stressTest([manual,cash],quotes,{equity:10})
    assert.equal(priced.total,900)
    approx(priced.change,80)
  }
})

test('Network handoff uses exactly the assumptions in the shared scenario',()=>{
  const world={passages:{items:[{id:'p',name:'Test',value:100}]}}
  const out=fromNetwork(world,['scenarie','p','-40'])
  assert.equal(out.changes.oil,8)
  assert.equal(out.changes.gas,11.2)
  assert.equal(out.changes.freight,14)
  assert.deepEqual(fromNetwork(world,['scenarie',...out.href.split('/').slice(2)]),out)
  assert.equal(fromNetwork(world,['scenarie','unknown']),null)
  assert.equal(fromNetwork(world),null)
})

test('Morning summary only exposes aggregates, with case-insensitive categories',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const positions=[position,{...position,id:'p2',sector:'teknologi',country:'usa',currency:'DKK'}]
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>k==='qa-radar-portfolio-v1'?JSON.stringify({version:1,positions}):null}})
    assert.deepEqual(portfolioSummary(status),{count:2,total:800,missing:0,countries:1,currencies:2,sectors:1})
    assert.equal(portfolioSummary().total,null)
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})
