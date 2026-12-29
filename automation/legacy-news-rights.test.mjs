import test from 'node:test'
import assert from 'node:assert/strict'
import {legacySourceRights,legacyNewsFromGlobal,reviewedLegacyNews,REVIEWED_NEWS_REGIME,LEGACY_NEWS_REGIME} from '../legacy-news-rights.mjs'
import {fetchNews} from './feeds/world-news.mjs'
import {coverage,newsSignals,DAY,geography} from '../geo-history.mjs'
const now=Date.parse('2026-12-28T22:00:00Z')
const eia={sourceId:'eia_en',lang:'en',timeKind:'published',title:'Fixture energy headline',url:'https://www.eia.gov/todayinenergy/detail.php?id=1',time:now-1000}
test('legacy source restrictions are explicit and fail closed',()=>{
 assert.equal(Object.keys(legacySourceRights).length,8)
 assert.deepEqual(Object.keys(legacySourceRights).filter(s=>legacySourceRights[s].status==='reviewed'),['EIA'])
 assert.equal(legacySourceRights['DR Udland'].status,'unverified')
 assert.equal(legacySourceRights['Al Jazeera'].status,'restricted')
 assert.equal(legacySourceRights['UN News'].status,'conditional')
})
test('EIA-only projection reuses reviewed current cache and drops old unreviewed content without mutation',()=>{
 const old={attempted:now-1000,success:now-500,items:[{source:'BBC World',title:'Fixture',url:'https://bbc.com/news/test',time:now-1000}]}
 const frozen=JSON.stringify(old)
 const data=legacyNewsFromGlobal({items:[eia,{...eia,sourceId:'gv_en'},{...eia,url:'https://evil.test/todayinenergy/item'},{...eia,time:now-31*DAY}],attempted:now,success:now,due:now+12*3600000},old,now)
 assert.equal(JSON.stringify(old),frozen)
 assert.equal(data.items.length,1)
 assert.equal(data.items[0].source,'EIA');assert.equal(data.items[0].region,'Globalt')
 assert.equal(data.success,now);assert.equal(data.regime,REVIEWED_NEWS_REGIME);assert.equal(data.geoComparable,false)
 assert.match(data.notice,/ikke sammenlignes/)
 const blank=reviewedLegacyNews(old,now)
 assert.equal(blank.items.length,0);assert.equal(blank.success,null);assert.equal(blank.previousAttempted,old.attempted)
 assert.equal(reviewedLegacyNews(data,now).items.length,1)
})
test('legacy helper, if called explicitly, never contacts paused publishers',async()=>{
 const urls=[]
 const result=await fetchNews(async url=>{urls.push(url);return '<rss><channel><item><title>Fixture energy headline</title><link>https://www.eia.gov/todayinenergy/detail.php?id=1</link><pubDate>Mon, 28 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>'},now)
 assert.deepEqual(urls,['https://www.eia.gov/rss/todayinenergy.xml']);assert.equal(result.length,1);assert.equal(result[0].rightsRegime,REVIEWED_NEWS_REGIME)
})
const groups=Object.fromEntries(Object.keys(geography).map(k=>[k,[12,3]]))
const frame=(at,regime,geoComparable=true)=>({at,news:{total:100,success:at,groups,...(regime?{regime,geoComparable}:{})}})
const hist=Array.from({length:10},(_,i)=>frame(now-(10-i)*DAY))
test('old aggregate baseline remains interpretable and new non-comparable regime never scores',()=>{
 const old=frame(now,undefined),before=JSON.stringify(hist)
 const historic=newsSignals([...hist,old],now)[0];assert.equal(historic.regime,LEGACY_NEWS_REGIME);assert.equal(historic.days,10);assert.ok(Number.isFinite(historic.score))
 const current=frame(now,REVIEWED_NEWS_REGIME,false)
 for(const row of newsSignals([...hist,current],now)){assert.equal(row.score,null);assert.equal(row.flag,false);assert.equal(row.days,0);assert.equal(row.geoComparable,false)}
 assert.equal(JSON.stringify(hist),before)
})
test('a later comparable source regime must build its own baseline',()=>{
 const regime='future-reviewed';const newFrame=frame(now,regime,true)
 assert.equal(newsSignals([...hist,newFrame],now)[0].score,null)
 const newHist=Array.from({length:7},(_,i)=>frame(now-(7-i)*DAY,regime,true))
 assert.ok(Number.isFinite(newsSignals([...hist,...newHist,newFrame],now)[0].score))
 const actual=coverage(legacyNewsFromGlobal({items:[eia],success:now}, {}, now),now)
 assert.equal(actual.regime,REVIEWED_NEWS_REGIME);assert.equal(actual.geoComparable,false)
})
