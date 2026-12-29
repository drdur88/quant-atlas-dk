import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {countryNews,countryNewsGroups,literalCountryMentions,COUNTRY_NEWS_GROUP_LIMIT} from '../country-news.mjs'
import {globalNewsSources,collectionKey,globalNewsMaxAge} from '../global-news-sources.mjs'
import {newsSnapshot} from '../global-news-ui.mjs'
const now=Date.parse('2026-12-29T00:00:00Z')
const src=id=>globalNewsSources.find(s=>s.id===id)
const paths={gv_en:'/2026/12/28/',gv_es:'/2026/12/28/',gv_fr:'/2026/12/28/',council_da:'/da/press/',mof_ja:'/jgbs/auction/calendar/yotei/',rba_en:'/media-releases/2026/',nz_beehive_en:'/release/',sanews_en:'/south-africa/',eia_en:'/todayinenergy/'}
function row(id,title,index=0,extra={}){
 const s=src(id),leaf=id==='mof_ja'?`fixture${index}.htm`:id==='rba_en'?`mr-26-${index+1}.html`:id==='eia_en'?`detail.php?id=${index+1}`:`fixture-${index}`
 return {sourceId:id,lang:s.lang,title,url:'https://'+s.host+paths[id]+leaf,time:now-60000-index,timeKind:id==='mof_ja'||id==='rba_en'?'source-date':id==='council_da'?'updated':'published',author:s.authorRequired?'Fixture author':'',regions:['Uklassificeret'],regionBasis:'unknown',...extra}
}
function snapshot(rows){const out={};for(const a of rows){const key='globalNews_'+a.sourceId;out[key]??={attempted:now,success:now,items:[]};out[key].items.push(a)}return out}
test('Literal original-language names use boundaries, not pronouns, demonyms or components of other country names',()=>{
 for(const [text,lang,code] of [['Denmark and Sweden','en','DK'],['La Chine et le Japon','fr','CN'],['Noticias de Brasil','es','BR'],['日本の財務省','ja','JP'],['中国的新闻','zh-Hans','CN'],['বাংলাদেশ সংবাদ','bn','BD'],['أخبار مصر','ar','EG'],['US rates','en','US'],['U.S. economy','en','US']])assert.ok(literalCountryMentions(text,lang).has(code),text)
 for(const text of ['Tell us your view','TELL US YOUR VIEW','An unusual surprise','Danish policy','Denmarkian'])assert.ok(!literalCountryMentions(text,'en').has('US')&&!literalCountryMentions(text,'en').has('DK'),text)
 for(const title of ['Papua New Guinea','Equatorial Guinea'])assert.equal(literalCountryMentions(title,'en').has('GN'),false,title)
 assert.equal(literalCountryMentions('Papua New Guinea and Guinea','en').get('GN'),'Guinea')
})
test('Only the five reviewed national publishers supply publisher-country context, never a region or edition',()=>{
 assert.deepEqual(globalNewsSources.filter(s=>s.publisherCountry).map(s=>[s.id,s.publisherCountry]).sort(),[['eia_en','US'],['mof_ja','JP'],['nz_beehive_en','NZ'],['rba_en','AU'],['sanews_en','ZA']])
 const items=[row('mof_ja','財務省のお知らせ'),row('rba_en','Appointments'),row('nz_beehive_en','Statement on US lamb tariffs'),row('sanews_en','South Africa update'),row('eia_en','EU natural gas'),row('council_da','Statement'),row('gv_es','Una noticia',0,{regions:['Asien'],regionBasis:'publisher-category'})]
 const world=snapshot(items)
 for(const code of ['JP','AU','NZ','ZA'])assert.equal(countryNews(world,code,now).stories.filter(a=>a.publisherMatch).length,1,code)
 const us=countryNews(world,'US',now).stories
 assert.equal(us.length,2);assert.equal(us.find(s=>s.sourceId==='nz_beehive_en').publisherMatch,false);assert.equal(us.find(s=>s.sourceId==='nz_beehive_en').publisherCountry,'NZ');assert.equal(us.find(s=>s.sourceId==='eia_en').matchName,null)
 assert.equal(countryNews(world,'BE',now).stories.length,0);assert.equal(countryNews(world,'ES',now).stories.length,0);assert.equal(countryNews(world,'CN',now).stories.length,0)
 const za=countryNews(world,'ZA',now).stories;assert.equal(za.length,1);assert.equal(za[0].matchName,'South Africa');assert.equal(countryNewsGroups(za)[1].total,0)
})
test('Country rows use the validated news snapshot, exclude legacy/unsafe/stale rows, deduplicate URL and preserve rights',()=>{
 const a=row('rba_en','Appointments',0),valid=row('gv_en','China update',0)
 const rows=[a,valid,{...valid,url:valid.url+'#fragment',time:valid.time-1},{...valid,url:'https://evil.example/China'},{...valid,url:valid.url+'old',time:now-globalNewsMaxAge-1},{...valid,url:valid.url+'future',time:now+1},{...valid,url:valid.url+'author',author:''},{...valid,url:valid.url+'lang',lang:'da'},{...valid,url:valid.url+'badkind',timeKind:'unknown'},row('gv_es','China news',1)]
 const world={...snapshot(rows),news:{items:[{title:'China unreviewed',url:'https://example.org/',time:now}]}}
 const cn=countryNews(world,'CN',now);assert.equal(cn.stories.length,2);assert.ok(cn.stories.every(s=>s.matchName==='China'))
 assert.ok(cn.stories.every(s=>!s.url.includes('#')&&!s.url.includes('evil')&&!s.url.includes('old')))
 const rba=countryNews(world,'AU',now).stories[0];assert.equal(rba.credit,'Source: Reserve Bank of Australia 2026');assert.equal(rba.timeKind,'source-date');assert.equal(rba.license,'CC BY 4.0 (med undtagelser)');assert.equal(rba.rights,src('rba_en').rights)
 const jp=countryNews(snapshot([row('mof_ja','財務省')]),'JP',now).stories[0];assert.equal(jp.lang,'ja');assert.equal(jp.licenseLink,src('mof_ja').licenseUrl);assert.equal(jp.credit,src('mof_ja').credit)
 assert.equal(countryNews({news:world.news},'CN',now).stories.length,0)
})
test('Both association groups are independently bounded, with exact total and no duplicated both-match row',()=>{
 const rows=[...Array.from({length:7},(_,i)=>row('gv_en','Japan headline '+i,i)),...Array.from({length:9},(_,i)=>row('mof_ja','財務省のお知らせ '+i,i))]
 const {stories}=countryNews(snapshot(rows),'JP',now),groups=countryNewsGroups(stories)
 assert.equal(stories.length,16);assert.equal(groups[0].total,7);assert.equal(groups[1].total,9);assert.equal(groups[0].items.length,COUNTRY_NEWS_GROUP_LIMIT);assert.equal(groups[1].items.length,COUNTRY_NEWS_GROUP_LIMIT)
 assert.ok(groups[0].items.every(s=>s.matchName));assert.ok(groups[1].items.every(s=>!s.matchName&&s.publisherMatch))
})
test('Actual saved national publisher rows are associated exactly, not inferred from global regional metadata',()=>{
 const world=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
 const savedNow=Math.max(...globalNewsSources.map(s=>world[collectionKey(s)]?.success||0))+1
 const rows=newsSnapshot(world,savedNow)
 for(const code of ['JP','AU','NZ','ZA','US']){
  const expected=rows.filter(r=>r.s.publisherCountry===code).flatMap(r=>r.items)
  const matched=countryNews(world,code,savedNow).stories.filter(s=>s.publisherMatch)
  assert.equal(matched.length,new Set(expected.map(a=>a.url.split('#')[0])).size,code)
  assert.ok(matched.every(s=>s.publisherCountry===code&&s.credit&&s.license&&s.rights&&s.source))
 }
 assert.equal(countryNews(world,'invalid',savedNow).stories.length,0)
})
