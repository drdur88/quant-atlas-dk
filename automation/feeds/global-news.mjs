import {globalNewsSources,collectionKey,globalNewsMaxAge,globalNewsRegions,newsArticleUrl} from '../../global-news-sources.mjs'
const regionTags={
 Afrika:['Sub-Saharan Africa','Africa','Afrique Sub-Saharienne','África subsahariana','África Subsaariana','جنوب الصحراء الكُبرى - أفريقيا','アフリカ','撒哈拉沙漠以南非洲地区','Afrika syd for Sahara','সাব সাহারান আফ্রিকা'],
 Europa:['Western Europe','Eastern & Central Europe','Europe','Europa occidental','Europa oriental y central','Europe de l’Ouest','Europe de l’Est','Europa Ocidental','Europa Oriental e Central','أوروبا','東・中央ヨーロッパ','西ヨーロッパ','欧洲','Europe orientale','Østeuropa','Vestbalkan','Balkans occidentaux','পশ্চিম ইউরোপ','পূর্ব ও মধ্য ইউরোপ'],
 Amerika:['Latin America','North America','Caribbean','América Latina','América del Norte','Caribe','Caraïbe','Amérique latine','Amérique du Nord','América do Norte','أمريكا اللاتينية','أمريكا الشمالية','アメリカ','ラテンアメリカ','拉丁美洲','北美','উত্তর আমেরিকা','ক্যারিবিয়ান'],
 Asien:['East Asia','South Asia','Central Asia & Caucasus','Southeast Asia','Asia oriental','Asia meridional','Asia del sur','Asia central y Cáucaso','Asie de l’Est','Asie du Sud','Asie centrale et Caucase','Ásia Oriental','Ásia Meridional','Ásia Central e Cáucaso','شرق آسيا','جنوب آسيا','東アジア','南アジア','東南アジア','东亚','南亚','中亚与高加索地区','Asien','Asie','দক্ষিণ এশিয়া','পূর্ব এশিয়া'],
 Mellemøsten:['Middle East & North Africa','Middle East','Medio Oriente y Norte de África','Moyen-Orient et Afrique du Nord','Moyen‑Orient et Afrique du Nord','Oriente Médio e Norte da África','الشرق الأوسط وشمال أفريقيا','中東・北アフリカ','Mellemøsten og Nordafrika','মধ্যপ্রাচ্য ও উ. আ.'],
 Oceanien:['Oceania','Ozeanien','Océanie','Oceanía','Oceania','أوقيانوسيا','オセアニア','大洋洲','Oceanien']
}
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()
const tags=new Map(Object.entries(regionTags).flatMap(([region,names])=>names.map(n=>[normalize(n),region])))
function clean(s=''){
 return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]{0,500}>/g,' ').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]!=='#')return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[k.toLowerCase()]??m;const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):''}).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\s]+/gu,' ').trim()
}
const field=(s,name)=>clean(s.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+name+'\\s*>','i'))?.[1])
function publication(raw){
 raw=raw.replace(/ (EST|EDT)$/i,(_,z)=>z.toUpperCase()==='EST'?' -0500':' -0400')
 if(!/(?:Z|GMT|UTC|[+-]\d\d:?\d\d)$/i.test(raw))return NaN
 return Date.parse(raw)
}
const thirdParty=/\b(?:Reuters|Associated Press|Agence France-Presse|AFP)\b/i
export function parseGlobalNews(xml,spec,now=Date.now()){
 if(typeof xml!=='string'||xml.length>1_000_000||/<!DOCTYPE|<!ENTITY/i.test(xml))return []
 const out=[]
 for(const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)){
  const item=m[2],title=field(item,'title'),author=field(item,'dc:creator')||field(item,'author')
  const url=newsArticleUrl(field(item,'link')||clean(item.match(/<link\b[^>]*\bhref=["']([^"']+)["']/i)?.[1]),spec)
  const published=field(item,'pubDate')||field(item,'published'),sourceDate=field(item,'dc:date')
  const time=publication(published||sourceDate||field(item,'atom:updated')||field(item,'a10:updated')||field(item,'updated')),timeKind=published?(spec.publishedAsSourceDate?'source-date':'published'):sourceDate?'source-date':'updated'
  const rights=field(item,'copyright')||field(item,'dc:rights')||field(item,'rights')||field(item,'license')
  if(!title||title.length>360||!url||!Number.isFinite(time)||time>now||now-time>globalNewsMaxAge||spec.authorRequired&&(!author||author.length>180)||thirdParty.test(author)||rights||spec.id==='rba_en'&&(/\bjoint (?:media |press )?release\b/i.test(title)||thirdParty.test(title)))continue
  const categories=[...item.matchAll(/<category\b[^>]*>([\s\S]*?)<\/category\s*>/gi)].map(x=>clean(x[1]))
  const regions=[...new Set(categories.map(x=>tags.get(normalize(x))).filter(Boolean))]
  const regionBasis=regions.length?'publisher-category':spec.scope?'editorial-scope':'unknown'
  if(!regions.length)regions.push(spec.scope||'Uklassificeret')
  out.push({title,url,time,timeKind,author:author.length<=180?author:'',lang:spec.lang,sourceId:spec.id,regions,regionBasis})
  if(out.length>=50)break
 }
 return mergeGlobalNews(spec,[],now,out)
}
export function mergeGlobalNews(spec,before,now,rows){
 const seen=new Set()
 return [...rows,...before].filter(a=>{
  if(!a||a.sourceId!==spec.id||a.lang!==spec.lang||typeof a.title!=='string'||!a.title.trim()||a.title.length>360||!newsArticleUrl(a.url,spec)||!Number.isFinite(a.time)||a.time>now||now-a.time>globalNewsMaxAge||!['published','updated','source-date'].includes(a.timeKind)||typeof a.author!=='string'||a.author.length>180||spec.authorRequired&&!a.author||thirdParty.test(a.author)||!Array.isArray(a.regions)||!a.regions.length||!a.regions.every(r=>globalNewsRegions.includes(r))||!['publisher-category','editorial-scope','unknown'].includes(a.regionBasis)||seen.has(a.url))return false
  seen.add(a.url);return true
 }).sort((a,b)=>b.time-a.time).slice(0,20).map(({title,url,time,timeKind,author,lang,sourceId,regions,regionBasis})=>({title,url,time,timeKind,author,lang,sourceId,regions,regionBasis}))
}
export const globalNewsPeriods=Object.fromEntries(globalNewsSources.map(s=>[collectionKey(s),s.periodHours*3600000]))
export const globalNewsJobs=Object.fromEntries(globalNewsSources.map(s=>[collectionKey(s),async get=>parseGlobalNews(await get(s.url,{timeoutMs:8000,redirect:'error',maxBytes:1_000_000}),s)]))
export const globalNewsSpecs=Object.fromEntries(globalNewsSources.map(s=>[collectionKey(s),s]))
