import test from 'node:test'
import assert from 'node:assert/strict'
import {screenPapers,followedPapers} from '../radar-research.mjs'

const paper=(title,id,date='2026-01-03')=>({title,date,topic:'Handel',
  url:'https://arxiv.org/abs/2601.'+id,venue:'arXiv',type:'Preprint'})

test('Matching requires a market and rule cue, with exact words from title',()=>{
  const titles=['Bitcoin Momentum','Mean-reverting exchange rates','Gold breakouts','WTI expected shortfall']
  const rows=titles.map((title,i)=>paper(title,1000+i))
  for (const [i,[id,rule]] of [[15,'momentum'],[50,'reversion'],[74,'breakout'],[11,'shock']].entries()){
    const [item]=screenPapers({items:[rows[i]]})
    assert.equal(item.feedId,id)
    assert.equal(item.rule,rule)
    assert.ok(item.evidence.length===2&&item.evidence.every(word=>titles[i].includes(word)))
    assert.match(item.caution,/QuantAtlas/)
  }
  for(const title of ['Bitcoin and economic policy','Order flow in cryptocurrency returns','Mean reversion of housing prices','FX portfolios']){
    const [item]=screenPapers([paper(title,9999)])
    assert.equal(item.rule,null)
    assert.equal(item.feedId,null)
  }
})

test('Sorting prioritises test candidates, then method titles, and uses newest date by group',()=>{
  const rows=[
    paper('Liquidity in China',1301),
    paper('Bitcoin forecasts',1302,'2026-01-01'),
    paper('Backtests with different windows',1303),
    paper('Price persistence',1304),
    paper('ETH momentum',1305),
    paper('Older title',1305,'2026-01-01')
  ]
  const original=structuredClone(rows)
  assert.deepEqual(screenPapers(rows).map(p=>p.title),[rows[4],rows[1],rows[2],rows[3],rows[0]].map(p=>p.title))
  assert.deepEqual(rows,original)
  assert.match(screenPapers(rows)[1].caution,/Momentum/)
})

test('Invalid date, unsafe URLs and missing data are omitted',()=>{
  assert.deepEqual(screenPapers({items:[null,{},paper('Unsafe',1000,'2026-02-31'),
    {...paper('Unsafe',1001),url:'javascript:void(0)'},{...paper('Unsafe',1002),url:'https://arxiv.org.attacker.org/abs/2601.0123'}]}),[])
  const journal={...paper('Commodity futures forecasts',1122),url:'https://doi.org/10.1080/1234.2026.1234567'}
  assert.equal(screenPapers([journal])[0].feedId,11)
  assert.deepEqual(screenPapers(undefined),[])
  assert.deepEqual(followedPapers([journal]),[])
})
