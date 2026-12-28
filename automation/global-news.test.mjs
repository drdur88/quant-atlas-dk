import test from 'node:test'
import assert from 'node:assert/strict'
import {globalNewsSources,collectionKey,globalNewsMaxAge,newsArticleUrl,newsSourceCredit} from '../global-news-sources.mjs'
import {parseGlobalNews,mergeGlobalNews,globalNewsPeriods,globalNewsJobs} from './feeds/global-news.mjs'
import {newsSnapshot,translateHeadline} from '../global-news-ui.mjs'
const now=Date.parse('2026-12-28T22:00:00Z')
const gv=globalNewsSources.find(s=>s.id==='gv_es'),council=globalNewsSources.find(s=>s.id==='council_da'),eia=globalNewsSources.find(s=>s.id==='eia_en')
const url='https://es.globalvoices.org/2026/12/28/example/'
const xml=(extras='',title='<![CDATA[Una noticia &amp; otra]]>',link=url,dateTag='<pubDate>Mon, 28 Dec 2026 10:00:00 +0000</pubDate>',author='<dc:creator>Nombre</dc:creator>')=>'<rss><channel><item><title>'+title+'</title><link>'+link+'</link>'+dateTag+author+extras+'<description>NOT RETAINED</description><content:encoded>NEVER STORE</content:encoded></item></channel></rss>'
test('reviewed sources use fixed HTTPS and separate 12h periods',()=>{
 assert.equal(globalNewsSources.length,15);assert.equal(new Set(globalNewsSources.map(s=>s.publisher)).size,7);assert.equal(new Set(globalNewsSources.map(s=>s.lang)).size,9)
 for(const s of globalNewsSources){assert.ok(s.url.startsWith('https://'));assert.ok(s.rights.startsWith('https://'));assert.equal(globalNewsPeriods[collectionKey(s)],12*3600000);assert.equal(s.reviewed,'2026-12-28');assert.equal(typeof globalNewsJobs[collectionKey(s)],'function')}
})
test('metadata only, author and source language preserved, region based on publisher tag',()=>{
 const rows=parseGlobalNews(xml('<category><![CDATA[Asia oriental]]></category><category>América Latina</category>'),gv,now)
 assert.deepEqual(rows,[{title:'Una noticia & otra',url,time:Date.parse('2026-12-28T10:00Z'),timeKind:'published',author:'Nombre',lang:'es',sourceId:'gv_es',regions:['Asien','Amerika'],regionBasis:'publisher-category'}])
 assert.equal(parseGlobalNews(xml(),gv,now)[0].regionBasis,'unknown')
 assert.deepEqual(parseGlobalNews(xml(),gv,now)[0].regions,['Uklassificeret'])
 assert.ok(!JSON.stringify(rows).includes('NEVER STORE'))
})
test('publisher updated time is not misrepresented as publication; EIA explicit EST zone',()=>{
 const result=parseGlobalNews(xml('','Original', 'https://www.consilium.europa.eu/da/press/story','<a10:updated>2026-12-28T10:00:00+01:00</a10:updated>',''),council,now)[0]
 assert.equal(result.timeKind,'updated');assert.equal(result.time,Date.parse('2026-12-28T09:00Z'));assert.deepEqual(result.regions,['Europa']);assert.equal(result.regionBasis,'editorial-scope')
 const us=parseGlobalNews(xml('','Original','https://www.eia.gov/todayinenergy/detail.php?id=1','<pubDate>Mon, 28 Dec 2026 09:00:00 EST</pubDate>',''),eia,now)[0]
 assert.equal(us.time,Date.parse('2026-12-28T14:00Z'));assert.equal(us.timeKind,'published')
})
test('rejects non-authorized URLs, absent author, item restrictions, invalid dates and oversize inputs',()=>{
 for(const bad of ['https://evil.es.globalvoices.org/example','https://es.globalvoices.org.evil.test/story','http://es.globalvoices.org/story','https://evil@es.globalvoices.org/story','https://es.globalvoices.org:444/story','javascript:alert(1)'])assert.equal(parseGlobalNews(xml('','Title',bad),gv,now).length,0)
 assert.equal(newsArticleUrl('https://www.consilium.europa.eu/en/press/story',council),null)
 for(const date of ['Mon, 28 Dec 2026 10:00:00','2026-12-30T00:00:00Z','2026-11-01T00:00:00Z'])assert.equal(parseGlobalNews(xml('','Title',url,'<pubDate>'+date+'</pubDate>'),gv,now).length,0)
 assert.equal(parseGlobalNews(xml('','Title',url,undefined,''),gv,now).length,0)
 assert.equal(parseGlobalNews(xml('<dc:rights>All rights reserved</dc:rights>'),gv,now).length,0)
 assert.equal(parseGlobalNews(xml('','Title',url,undefined,'<dc:creator>Reuters</dc:creator>'),gv,now).length,0)
 assert.equal(parseGlobalNews('<!DOCTYPE foo>'+xml(),gv,now).length,0)
 assert.equal(parseGlobalNews('a'.repeat(3_000_001),gv,now).length,0)
})
test('merge keeps valid metadata, dedupes within edition, rejects expired and cross-feed data',()=>{
 const a=parseGlobalNews(xml(),gv,now)[0]
 const rows=mergeGlobalNews(gv,[{...a,title:'old'},{...a,url:url+'old',time:now-globalNewsMaxAge-1}],now,[{...a,extra:'no'},{...a,sourceId:'gv_fr'}])
 assert.equal(rows.length,1);assert.equal(rows[0].title,a.title);assert.ok(!('extra' in rows[0]))
})
test('source status differentiates dormant, cached and pending editions without false coverage',()=>{
 const a=parseGlobalNews(xml(),gv,now)[0],key=collectionKey(gv)
 const status=newsSnapshot({[key]:{attempted:now,success:now-1000,items:[a]}},now)
 assert.match(status.find(r=>r.s.id===gv.id).status,/Senest gemt/)
 assert.match(status.find(r=>r.s.id==='gv_ja').status,/Afventer/)
 const dormant=newsSnapshot({[key]:{attempted:now,success:now,items:[{...a,time:now-globalNewsMaxAge-1}]}},now).find(r=>r.s.id===gv.id)
 assert.equal(dormant.items.length,0);assert.match(dormant.status,/Ingen aktuelle/)
})
test('translation is explicit and handles unavailable, unchanged and failing API without inventing text',async()=>{
 let created=0,destroyed=0
 const api={create:async opts=>{created++;assert.equal(opts.sourceLanguage,'es');assert.equal(opts.targetLanguage,'da');return {translate:async t=>t==='Original'?'Fixture oversættelse':t,destroy(){destroyed++}}}}
 assert.equal(created,0)
 assert.equal(await translateHeadline('Original','es','da',api),'Fixture oversættelse')
 assert.equal(await translateHeadline('Unchanged','es','da',api),null);assert.equal(destroyed,2)
 assert.equal(await translateHeadline('Original','es','da',null),null)
 assert.equal(await translateHeadline('Original','es','da',{create:async()=>{throw Error('NotSupported')}}),null)
})

test('Bengali edition preserves feed byline, local script and publisher region categories',()=>{
 const bn=globalNewsSources.find(s=>s.id==='gv_bn')
 const rows=parseGlobalNews(xml('<category>দক্ষিণ এশিয়া</category><category>ক্যারিবিয়ান</category>','বাংলা সংবাদ','https://bn.globalvoices.org/2026/12/24/1234/','<pubDate>Thu, 24 Dec 2026 12:59:50 +0000</pubDate>','<dc:creator>উদাহরণ</dc:creator>'),bn,now)
 assert.equal(rows[0].title,'বাংলা সংবাদ')
 assert.equal(rows[0].author,'উদাহরণ')
 assert.equal(rows[0].lang,'bn')
 assert.deepEqual(rows[0].regions,['Asien','Amerika'])
 assert.equal(rows[0].regionBasis,'publisher-category')
 assert.equal(parseGlobalNews(xml(),bn,now).length,0)
})

test('Oceania official releases: source timestamps, original credit and restricted URL paths',()=>{
 const nz=globalNewsSources.find(s=>s.id==='nz_beehive_en'),rba=globalNewsSources.find(s=>s.id==='rba_en')
 const n=parseGlobalNews(xml('','Original release','https://beehive.govt.nz/release/fixture','<pubDate>Thu, 24 Dec 2026 13:11:16 +1300</pubDate>','<dc:creator>beehive.govt.nz</dc:creator>'),nz,now)[0]
 assert.equal(n.time,Date.parse('2026-12-24T00:11:16Z'));assert.deepEqual(n.regions,['Oceanien']);assert.equal(n.regionBasis,'editorial-scope');assert.equal(n.timeKind,'published');assert.equal(nz.translateAllowed,false)
 const r=parseGlobalNews(xml('','Appoint members','https://www.rba.gov.au/media-releases/2026/mr-26-35.html','<dc:date>2026-12-10T15:45+10:00</dc:date>',''),rba,now)[0]
 assert.equal(r.time,Date.parse('2026-12-10T05:45Z'));assert.equal(r.timeKind,'source-date');assert.deepEqual(r.regions,['Oceanien']);assert.equal(newsSourceCredit(rba,r),'Source: Reserve Bank of Australia 2026')
 assert.equal(newsArticleUrl('https://www.rba.gov.au/media-releases/unreviewed.pdf',rba),null)
 assert.equal(parseGlobalNews(xml('','Joint Media Release','https://www.rba.gov.au/media-releases/2026/mr-26-35.html','<dc:date>2026-12-10T15:45+10:00</dc:date>',''),rba,now).length,0)
})


test('Japan MOF Japanese originals: fiscal notice allowlist, source-date and direct PDL attribution',()=>{
 const s=globalNewsSources.find(s=>s.id==='mof_ja'),u='https://www.mof.go.jp/jgbs/auction/calendar/yotei/fixture.htm',d='<pubDate>Mon, 28 Dec 2026 10:30:00 +0900</pubDate>'
 const a=parseGlobalNews(xml('','財務省のお知らせ',u,d,''),s,now)[0]
 assert.equal(a.title,'財務省のお知らせ');assert.equal(a.time,Date.parse('2026-12-28T01:30Z'));assert.equal(a.timeKind,'source-date');assert.deepEqual(a.regions,['Asien']);assert.equal(a.regionBasis,'editorial-scope');assert.equal(a.lang,'ja');assert.equal(s.licenseUrl,'https://www.digital.go.jp/resources/open_data/public_data_license_v1.0');assert.equal(s.translateAllowed,true)
 for(const path of ['/insideLink/fixture.html','/outside_link/fixture.html','/about_mof/recruit/fixture.html','/jgbs/reference/fixture.pdf'])assert.equal(parseGlobalNews(xml('','外部資料','https://www.mof.go.jp'+path,d,''),s,now).length,0)
})
