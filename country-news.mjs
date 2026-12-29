import {countries} from './globe-gazetteer.mjs'
import {newsSnapshot} from './global-news-ui.mjs?v=6'
import {globalNewsLanguages,newsArticleUrl,newsSourceCredit} from './global-news-sources.mjs?v=6'

// A language edition is not a country. Only the fixed reviewed national
// publisher property can supply publisher-country context, and only a literal
// whole name in the original title can supply a name mention. Neither is an
// event location, editorial inference, completeness claim, or translation.
const namesByLocale=new Map()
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
export const COUNTRY_NEWS_GROUP_LIMIT=4
export function countryNews(world,code,now=Date.now()){
 const snapshot=newsSnapshot(world,now),available=snapshot.reduce((n,row)=>n+row.items.length,0)
 if(!allowedCode.has(code))return {stories:[],available}
 const byUrl=new Map()
 for(const {s,items,status} of snapshot)for(const article of items){
  if(!article.title.trim())continue
  const match=literalCountryMentions(article.title,article.lang).get(code)||null
  const publisherMatch=s.publisherCountry===code
  if(!match&&!publisherMatch)continue
  const url=newsArticleUrl(article.url,s)
  const row={...article,url,source:s.label,publisher:s.publisher,kind:s.kind,language:globalNewsLanguages[article.lang]||article.lang,
   credit:newsSourceCredit(s,article),license:s.license,licenseLink:s.licenseUrl||s.rights,rights:s.rights,status,
   matchName:match,publisherMatch,publisherCountry:s.publisherCountry||null,scope:s.scope||null,translateAllowed:!!s.translateAllowed}
  if(!byUrl.has(url)||byUrl.get(url).time<row.time)byUrl.set(url,row)
 }
 return {stories:[...byUrl.values()].sort((a,b)=>b.time-a.time||a.url.localeCompare(b.url)),available}
}
export function countryNewsGroups(stories){
 const named=stories.filter(s=>s.matchName),publisher=stories.filter(s=>!s.matchName&&s.publisherMatch)
 return [{kind:'name',total:named.length,items:named.slice(0,COUNTRY_NEWS_GROUP_LIMIT)},
  {kind:'publisher',total:publisher.length,items:publisher.slice(0,COUNTRY_NEWS_GROUP_LIMIT)}]
}
