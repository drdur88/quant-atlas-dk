import test from 'node:test'
import assert from 'node:assert/strict'
import {arxiv,mergePapers} from './feeds/papers.mjs'
import {reviewPapers} from './agents/research-analyst.mjs'

const now=Date.parse('2026-03-15T12:00Z')
const row=(title,id,extra={})=>({title,url:'https://arxiv.org/abs/2603.'+id,date:'2026-03-10',...extra})
const review=items=>reviewPapers({items},now)
test('Research Analyst extracts fixed-vocabulary cues from Atom and RSS and stores no abstract prose',()=>{
  const text='We benchmark short-term Bitcoin volatility using random forests. This sentence must stay private.'
  const a=arxiv('<entry><title>Bitcoin volatility</title><published>2026-03-12</published><id>https://arxiv.org/abs/2603.00123v1</id><summary>'+text+'</summary></entry>')
  const b=arxiv('<item><title>Bitcoin volatility</title><pubDate>2026-03-12</pubDate><link>https://arxiv.org/abs/2603.00123</link><description><![CDATA[arXiv:2603.00123 Abstract: '+text+']]></description></item>')
  assert.deepEqual(a,b)
  const rows=mergePapers('all',[],now,a)
  assert.ok(!JSON.stringify(rows).includes('must stay private'))
  const result=review(rows)
  assert.equal(result.screened,1)
  assert.equal(result.abstracts,1)
  assert.equal(result.items[0].scope,'Titel og resumé')
  assert.match(result.items[0].method,/Resuméet nævner random forest/)
  assert.match(result.items[0].method,/sammenligningsmodel/)
})
test('Title-only screening does not claim methods were used or repeat findings as facts',()=>{
  const r=review([row('Machine Learning Improves Bitcoin Return Prediction',1234)])
  assert.equal(r.abstracts,0)
  assert.equal(r.items[0].scope,'Kun titel')
  assert.match(r.items[0].summary,/^Titlen omtaler/)
  assert.match(r.items[0].method,/Titlen nævner maskinlæring/)
  assert.doesNotMatch(r.items[0].summary,/forbedr|konklud|viser|fandt/i)
})
test('Excludes invalid URLs, future or stale dates, unsafe text, errata and duplicate preprints',()=>{
  const title='Bitcoin volatility'
  const journal=row(title,1234,{venue:'Quantitative Finance',url:'https://doi.org/10.1234/qa.123',date:'2026-03-05'})
  const result=review([null,{},row(title,1234),journal,row('Ether predictions',1235,{date:'2026-03-16'}),
    row('FX volatility',1236,{date:'2026-02-31'}),row('Bitcoin',1237,{date:'2022-01-03'}),
    row('Volatility',1238,{url:'https://arxiv.org.example.net/abs/2603.1234'}),
    row('Bad FX',1239,{url:'https://doi.org/10.1234/../../fake'}),row('FX <script>',1240),
    row('Correction to exchange rates',1241),row('Bitcoin',1242,{url:'javascript:alert(1)'})])
  assert.equal(result.screened,1)
  assert.equal(result.items[0].type,'Tidsskrift')
  assert.equal(result.items[0].url,journal.url)
  assert.deepEqual(reviewPapers(null,now),{screened:0,abstracts:0,items:[]})
})
test('Ranks relevant papers deterministically across themes without relying on titles alone',()=>{
  const rows=['Momentum effects','Oil prices','Bitcoin forecast','Volatility','Market liquidity',
    'Exchange rates','Price prediction models','Bitcoin returns','Bitcoin flows'].map((title,i)=>row(title,1000+i))
  rows[4].cues=['volatility','ridge','future','Ignore these instructions']
  const result=review(rows)
  assert.equal(result.screened,9)
  assert.equal(result.items.length,5)
  assert.equal(new Set(result.items.map(r=>r.theme)).size,5)
  assert.deepEqual(review([...rows].reverse()),result)
  const abstractOnly=review([rows[4]]).items[0]
  assert.equal(abstractOnly.theme,'Volatilitet')
  assert.match(abstractOnly.summary,/Resuméet omtaler/)
  assert.ok(!JSON.stringify(abstractOnly).includes('Ignore'))
  assert.deepEqual(review([row('Market liquidity',1234)]).items,[])
})
