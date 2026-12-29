import {countries} from './globe-gazetteer.mjs'
import {newsSnapshot} from './global-news-ui.mjs?v=7'
import {globalNewsLanguages,newsArticleUrl,newsSourceCredit} from './global-news-sources.mjs?v=7'
import {cities} from './globe-gazetteer.mjs'
import {extraNewsCities} from './news-map.mjs?v=1'

// A language edition is not a country. Only the fixed reviewed national
// publisher property or explicitly reviewed coverageCountries can supply
// source-country context; only a literal whole name in the original title
// can supply a name mention. Neither is an
// event location, editorial inference, completeness claim, or translation.
const namesByLocale=new Map(),titleMentions=new Map()
const aliases={US:['United States','United States of America','USA'],GB:['Great Britain','United Kingdom'],CN:['China'],KR:['South Korea'],KP:['North Korea'],RU:['Russia'],TW:['Taiwan'],AE:['United Arab Emirates'],HK:['Hong Kong']}
const abbreviations={US:['US','U.S.','U.S'],GB:['UK','U.K.','U.K'],AE:['UAE']}
const fold=s=>s.normalize('NFKC').toLowerCase()
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const boundary='[\\p{L}\\p{N}\\p{M}]'
const allowedCode=new Set(countries.map(([code])=>code))
// A generic "Congo" may refer to either country; require its full name.
const ambiguous=new Set(['congo','korea','virgin islands'])
function namesFor(lang){
 if(namesByLocale.has(lang))return namesByLocale.get(lang)
 const map=new Map(),add=(code,name)=>{
  if(typeof name!=='string')return
  const key=fold(name.trim())
  if(key.length<2||/^[a-z]{1,2}$/i.test(key)||ambiguous.has(key))return
  if(!map.has(key))map.set(key,new Set())
  map.get(key).add(code)
 }
 const display=[]
 // The news feed's declared language is its edition; an English or Danish
 // title may appear in another edition. Match these named forms as well.
 if(Intl.DisplayNames)for(const locale of new Set([lang,'en','da']))for(const style of ['long','short']){
  try{display.push(new Intl.DisplayNames(locale,{type:'region',style,fallback:'none'}))}catch{}
 }
 for(const [code,,,english] of countries){
  add(code,english)
  for(const d of display)try{add(code,d.of(code))}catch{}
  for(const alias of aliases[code]||[])add(code,alias)
 }
 // Longest forms first: a mention of Papua New Guinea or Equatorial Guinea
 // must not be re-used as a mention of Guinea. Ambiguous forms are consumed
 // but not assigned to a country.
 const pattern=[...map.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b)).map(escapeRegex).join('|')
 const word=new RegExp('(?:^|[^\\p{L}\\p{N}\\p{M}])('+pattern+')(?!'+boundary+')','giu')
 let segmented=null
 if(/^(ja|zh)(-|$)/.test(lang)&&Intl.Segmenter)try{segmented=new Intl.Segmenter(lang,{granularity:'word'})}catch{}
 const segmentRegex=segmented?new RegExp(pattern,'giu'):null
 const result={map,word,segmented,segmentRegex};namesByLocale.set(lang,result);return result
}
export function literalCountryMentions(title,lang='en'){
 const result=new Map()
 if(typeof title!=='string'||!title.trim()||title.length>360)return result
 const text=title.normalize('NFKC'),{map,word,segmented,segmentRegex}=namesFor(lang)
 const remember=name=>{const codes=map.get(fold(name));if(codes?.size===1){const code=[...codes][0];if(!result.has(code))result.set(code,name)}}
 if(segmented){
  // Use only literal matches on word-segment boundaries for scripts where
  // words are often adjacent. No semantic classification or geocoding.
  const edges=new Set([0,text.length]);for(const token of segmented.segment(text)){edges.add(token.index);edges.add(token.index+token.segment.length)}
  for(const m of text.matchAll(segmentRegex))if(edges.has(m.index)&&edges.has(m.index+m[0].length))remember(m[0])
 }else for(const m of text.matchAll(word))remember(m[1])
 for(const [code,forms] of Object.entries(abbreviations)){
  // Uppercase short forms only. The common English pronoun "us" (including
  // a wholly uppercase heading) is not accepted as a country name.
  const pattern=[...forms].sort((a,b)=>b.length-a.length).map(escapeRegex).join('|')
  const m=text.match(new RegExp('(?:^|[^\\p{L}\\p{N}\\p{M}])('+pattern+')(?!'+boundary+')','u'))
  if(m&&!(code==='US'&&m[1]==='US'&&text===text.toUpperCase())&&!result.has(code))result.set(code,m[1])
 }
 return result
}
// A bounded, tab-local cache of public title associations avoids re-scanning
// every language edition when several countries are explored. Time/rights
// validation remains in newsSnapshot on every selection.
function cachedMentions(title,lang){
 const key=lang+'\0'+title
 if(!titleMentions.has(key)){
  if(titleMentions.size>=4096)titleMentions.delete(titleMentions.keys().next().value)
  titleMentions.set(key,literalCountryMentions(title,lang))
 }
 return titleMentions.get(key)
}
export const COUNTRY_NEWS_GROUP_LIMIT=4,COUNTRY_NEWS_GROUP_CAP=12,COUNTRY_NEWS_SOURCE_LIMIT=6
const classes=new Set(['editorial','official'])
// The explicit classification wins. Legacy reviewed labels are a safe
// fallback for these existing source types, without claiming independence.
const sourceClass=s=>classes.has(s.sourceClass)?s.sourceClass:s.kind?.startsWith('Officiel')?'official':s.kind==='Borgermedie'?'editorial':'other'
const sourceAssociation=(s,code)=>({publisherMatch:s.publisherCountry===code,coverageMatch:Array.isArray(s.coverageCountries)&&s.coverageCountries.includes(code)})
const sourceMeta=s=>({sourceId:s.id,source:s.label,publisher:s.publisher,kind:s.kind,sourceClass:sourceClass(s),language:globalNewsLanguages[s.lang]||s.lang,
 publisherCountry:allowedCode.has(s.publisherCountry)?s.publisherCountry:null,scope:typeof s.scope==='string'?s.scope:null,locality:[s.publisherLocality,s.locality].find(x=>typeof x==='string'&&x.trim())?.trim()||null,license:s.license,licenseLink:s.licenseUrl||s.rights,rights:s.rights})
// Consumes the same reviewed/validated snapshot as the global news page; this
// function is separately testable with synthetic, deliberately local metadata.
export function countryNewsFromSnapshot(snapshot,code){
 const available=snapshot.reduce((n,row)=>n+row.items.length,0)
 if(!allowedCode.has(code))return {stories:[],sources:[],available}
 const byUrl=new Map(),sources=[]
 for(const {s,g,items,status} of snapshot){
  const association=sourceAssociation(s,code),meta=sourceMeta(s)
  if(association.publisherMatch||association.coverageMatch){
   sources.push({...meta,...association,status,accepted:items.length,success:g?.success,attempted:g?.attempted,discovery:s.discovery})
  }
  for(const article of items){
   if(!article.title.trim())continue
   const match=cachedMentions(article.title,article.lang).get(code)||null
   if(!match&&!association.publisherMatch&&!association.coverageMatch)continue
   const url=newsArticleUrl(article.url,s)
   if(!url)continue
   const row={...article,...meta,...association,url,credit:newsSourceCredit(s,article),status,success:g?.success,
    matchName:match,translateAllowed:!!s.translateAllowed}
   if(!byUrl.has(url)||byUrl.get(url).time<row.time)byUrl.set(url,row)
  }
 }
 return {stories:[...byUrl.values()].sort((a,b)=>b.time-a.time||a.url.localeCompare(b.url)),sources:sources.sort((a,b)=>Number(!!b.locality)-Number(!!a.locality)||a.publisher.localeCompare(b.publisher,'da')||a.source.localeCompare(b.source,'da')),available}
}
export function countryNews(world,code,now=Date.now()){
 return countryNewsFromSnapshot(newsSnapshot(world,now),code)
}
// First show at most one recent headline per publisher, then the remaining
// headlines in date order. Editions of one publisher cannot monopolize the
// compact preview; no semantic story merging or ranking is implied.
function diverseOrder(stories){
 const seen=new Set(),first=[],rest=[]
 for(const story of stories){
  if(seen.has(story.publisher))rest.push(story)
  else {seen.add(story.publisher);first.push(story)}
 }
 return [...first,...rest]
}
export function countryNewsGroups(stories,limits={}){
 const cityLocal=stories.filter(s=>s.cityLocal),cityNamed=stories.filter(s=>s.cityMatch&&!s.cityLocal)
 const ordinary=stories.filter(s=>!s.cityLocal&&!s.cityMatch)
 const named=ordinary.filter(s=>s.matchName),associated=ordinary.filter(s=>!s.matchName&&(s.publisherMatch||s.coverageMatch))
 const local=associated.filter(s=>s.locality),national=associated.filter(s=>!s.locality)
 return [...(cityLocal.length||cityNamed.length?[['city-local',cityLocal],['city-name',cityNamed]]:[]),['name',named],['local',local],['editorial',national.filter(s=>s.sourceClass==='editorial')],['official',national.filter(s=>s.sourceClass==='official')],['other',national.filter(s=>!classes.has(s.sourceClass))]].map(([kind,rows])=>{
  const limit=Math.max(COUNTRY_NEWS_GROUP_LIMIT,Math.min(COUNTRY_NEWS_GROUP_CAP,Number.isInteger(limits[kind])?limits[kind]:COUNTRY_NEWS_GROUP_LIMIT))
  return {kind,total:rows.length,publishers:new Set(rows.map(s=>s.publisher)).size,editions:new Set(rows.map(s=>s.sourceId)).size,items:diverseOrder(rows).slice(0,limit)}
 })
}

// A city is a chosen public gazetteer place, not inferred article coordinates.
// Name matching is restricted to already country-associated stories; local
// sources require the same reviewed publisher locality and country.
export function cityNewsFromCountry(profile,code,city){
 const normalize=s=>fold(s??'').trim()
 const place=[...cities,...extraNewsCities].find(c=>c[1]===code&&[c[0],c[4]].some(n=>normalize(n)===normalize(city)))
 const names=[city,...(place?[place[0],place[4]]:[])].filter(n=>typeof n==='string'&&n.trim().length>=3)
 const unique=[...new Set(names.map(normalize))]
 const local=s=>s.publisherCountry===code&&s.locality&&unique.includes(normalize(s.locality))
 const pattern=unique.map(escapeRegex).sort((a,b)=>b.length-a.length).join('|')
 const regex=pattern?new RegExp('(?:^|[^\\p{L}\\p{N}\\p{M}])('+pattern+')(?!'+boundary+')','iu'):null
 const stories=profile.stories.flatMap(s=>{
  const cityLocal=!!local(s),cityMatch=regex?.exec(s.title.normalize('NFKC'))?.[1]||null
  // Names remain a literal mention. An unrelated local publisher is not a city source.
  return cityLocal||cityMatch?[{...s,cityLocal,cityMatch}]:[]
 })
 return {stories,sources:profile.sources.filter(local),available:profile.available}
}
