import {legacySourceRights,REVIEWED_NEWS_REGIME,validReviewedLegacyHeadline} from '../../legacy-news-rights.mjs'
// Fixed URLs only. Publisher links and headlines are the only content retained.
export const newsFeeds = [
  ['DR Udland','https://www.dr.dk/nyheder/service/feeds/udland','dr.dk','Verden','da'],
  ['BBC World','https://feeds.bbci.co.uk/news/world/rss.xml','bbc.co.uk bbc.com','Verden'],
  ['BBC Business','https://feeds.bbci.co.uk/news/business/rss.xml','bbc.co.uk bbc.com','Økonomi'],
  ['Al Jazeera','https://www.aljazeera.com/xml/rss/all.xml','aljazeera.com','Verden'],
  ['DW','https://rss.dw.com/rdf/rss-en-all','dw.com dw.de','Verden'],
  ['UN News','https://news.un.org/feed/subscribe/en/news/all/rss.xml','news.un.org','Verden'],
  ['EIA','https://www.eia.gov/rss/todayinenergy.xml','eia.gov','Energi'],
  ['WTO','https://www.wto.org/library/rss/latest_news_e.xml','wto.org','Handel']
]
const topics=[
  ['Energi',/\b(?:brent|wti|opec|oil|crude|gas|lng|petroleum|refiner\w*|coal|nuclear power|solar|renewables?|fuel\w*|diesel|power grid|energy|electricity|pipeline\w*|olie\w*|energi\w*|naturgas\w*|brændstof\w*|elpris\w*)\b/i],
  ['Handel',/\b(?:wto|trade|tariff\w*|supply chain\w*|shipping|freight|imports?|exports?|grain|wheat|metals?|commodit\w+|copper|gold|customs|told\w*|handel\w*|import\w*|eksport\w*|fragt\w*|forsyning\w*|råvare\w*)\b/i],
  ['Geopolitik',/\b(?:war|wars|conflict\w*|strike[s]? on|airstrikes?|missiles?|drone[s]?|diploma\w+|peace|hostages?|sanctions?|embargo\w*|security council|truce|ceasefire|military|nato|attacks?|invasion|clashes|rebels?|summit|elections?|coalition|foreign minister|president|prime minister|border|coup|troops?|kremlin|putin|zelensky\w*|netanyahu|hamas|hezbollah|gaza|ukrain\w*|krig\w*|sanktion\w*|konflikt\w*|freds\w*|våbenhvile\w*|angreb\w*|sikkerhedsråd\w*|militær\w*|valg\w*|topmøde\w*|præsident\w*|regering\w*|udenrigs\w*)\b/i],
  ['Økonomi',/(?:økonomi|\b(?:econom\w*|gdp|inflation\w*|markets?|stocks?|shares?|bonds?|yields?|recession|dollar|currency|jobs?|rates?|central banks?|fed|ecb|imf|world bank|debt|tax\w*|bank\w*|budgets?|rente\w*|aktie\w*|finans\w*|valuta\w*|børs\w*|bnp|gæld\w*|skat\w*)\b)/i]
]
// Earliest explicit geographical match in a headline, not the publisher's location.
const regions=[
  ['Mellemøsten',/\b(?:israel\w*|gaza|palestin\w*|west bank|iran\w*|tehran|leban\w*|lebanes\w*|libanon|jordan|egypt\w*|syr\w*|iraq\w*|irak\w*|saudi\w*|emirat\w*|uae|qatar\w*|yemen\w*|oman|hormuz|red sea|gulf|middle east|mellemøsten|tyrk\w*|turkey|turkish|dubai|jerusalem|kuwait|bahrain|hamas|hezbollah|netanyahu)\b/i],
  ['Europa',/\b(?:euro(?:pe|pa|pean|zone)\w*|eu|brussels|uk|brit\w*|london|england|ireland|scotland|france|french|frankrig|fransk\w*|paris|macron|german\w*|tysk\w*|berlin|ital\w*|spain|span\w*|portugal|poland|polish|belgi\w*|dutch|netherlands|denmark|danish|danmark\w*|dansk\w*|grønland\w*|stockholm|copenhagen|københavn|swed\w*|sverig\w*|nordic\w*|norw\w*|norge\w*|finnish|finland|hungar\w*|ukrain\w*|kyiv|kiev|russi\w*|russisk\w*|rusland\w*|moskva|moscow|kremlin|putin|zelensky\w*|baltic|balkan\w*|kosovo|serb\w*|albani\w*|greek|greece|swiss|switzerland|austria|romania|croatia|moldova|belarus)\b/i],
  ['Amerika',/\b(?:usa|u\.s\.a?)\b|\b(?:america\w*|amerika\w*|united states|trump\w*|white house|washington|new york|wall street|california|texas|chicago|fed|canad\w*|mexic\w*|mexik\w*|brazil\w*|brasili\w*|argentin\w*|peru\w*|chile\w*|colombi\w*|panama|latin america|venezuela\w*|h[aï]iti|cuba\w*|caribbean|ecuador)\b/i],
  ['Asien',/\b(?:asia\w*|asien|chin\w*|kina\w*|kines\w*|beijing|hong kong|shanghai|xi jinping|taiwan\w*|japan\w*|tokyo|korea\w*|sydkorea\w*|nordkorea\w*|seoul|pyongyang|india\w*|indien|indisk\w*|delhi|mumbai|pakistan\w*|afghan\w*|myanmar|bangladesh\w*|vietnam\w*|thailand|thai|cambodia|indones\w*|malaysia\w*|singapore|philippin\w*|nepal|sri lanka|kazakh\w*|mongolia)\b/i],
  ['Afrika',/\b(?:afric\w*|afrika\w*|sudan\w*|niger\w*|somali\w*|kenya\w*|morocc\w*|ghana\w*|alger\w*|angola|sahel|mali|ethiopi\w*|congo\w*|drc|tunisi\w*|libya\w*|tanzania|rwanda|uganda|senegal|zimbabwe|mozambique|cameroon)\b/i],
  ['Oceanien',/\b(?:austral\w*|new zealand|sydney|oceania|fiji|papua new guinea|pacific islands)\b/i]
]
function regionOf(title){
  const us=title.search(/\bUS\b/)
  let first=us<0?Infinity:us, found=us<0?'Globalt':'Amerika'
  for(const [name,re] of regions){
    const at=title.search(re)
    if(at>=0&&at<first){found=name;first=at}
  }
  return found
}
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',hellip:'…',aelig:'æ',oslash:'ø',aring:'å'}
function decode(value){
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,k)=>{
    if(k[0]!=='#')return Object.hasOwn(entities,k)?entities[k]:all
    const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1))
    return n>0&&n<=0x10FFFF&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):''
  })
}
function text(value){
  return decode(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1')).replace(/<[^>]{0,1000}>/g,' ').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\s]+/g,' ').trim()
}
function link(value,hosts){
  if(!/^https?:\/\//i.test(value)||value.length>1200)return
  let url
  try{url=new URL(value)}catch{return}
  if(url.username||url.password||url.port||!hosts.split(' ').some(h=>url.hostname===h||url.hostname.endsWith('.'+h)))return
  url.protocol='https:';url.hash=''
  for(const k of [...url.searchParams.keys()])if(/^(?:utm_|at_|maca$|traffic_source$)/i.test(k))url.searchParams.delete(k)
  return url.href
}
function stamp(s){
  const zones={EST:'-0500',EDT:'-0400',GMT:'+0000',UTC:'+0000'}
  s=s.replace(/ (EST|EDT|GMT|UTC)$/i,(_,z)=>' '+zones[z.toUpperCase()])
  if(!/(?:Z|[+-]\d\d:?\d\d)$/i.test(s))return NaN
  return Date.parse(s)
}
function parseFeed(xml,[source,,hosts,fallback,lang='en'],now){
  if(typeof xml!=='string'||xml.length>1500000)return []
  const out=[]
  for(const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)){
    const item=m[2]
    const title=text(item.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'')
    if(!title||title.length>360||/\b(?:football|soccer|premier league|champions league|world cup|cricket|fodbold)\b/i.test(title))continue
    const rawLink=item.match(/<link\s*>([\s\S]*?)<\/link>/i)?.[1]||
      item.match(/<link\b(?![^>]*\brel=["'](?:self|enclosure)["'])[^>]*\bhref=["']([^"']+)["']/i)?.[1]||''
    const url=link(text(rawLink),hosts)
    const time=stamp(text(item.match(/<(pubDate|dc:date|published|updated)\b[^>]*>([^<]{1,100})<\/\1>/i)?.[2]||''))
    if(!url||!Number.isFinite(time)||time>now||now-time>14*86400000)continue
    const topic=source==='EIA'||source==='WTO'?fallback:topics.find(([,re])=>re.test(title))?.[0]||fallback
    const rights=item.match(/<(?:dc:rights|copyright|rights|license)\b[^>]*>([\s\S]*?)<\/(?:dc:rights|copyright|rights|license)>/i)
    const author=text(item.match(/<(?:dc:creator|author)\b[^>]*>([\s\S]*?)<\/(?:dc:creator|author)>/i)?.[1]||'')
    if(rights||/\b(?:Reuters|Associated Press|Agence France-Presse|AFP)\b/i.test(author))continue
    out.push({title,url,source,time,topic,region:regionOf(title),lang,rightsRegime:REVIEWED_NEWS_REGIME})
  }
  return out.sort((a,b)=>b.time-a.time).slice(0,12)
}
export async function fetchNews(get,now=Date.now()){
  const feeds=await Promise.allSettled(newsFeeds.filter(spec=>legacySourceRights[spec[0]]?.status==='reviewed').map(async spec=>parseFeed(await get(spec[1],{redirect:'error'}),spec,now)))
  const urls=new Set(), titles=new Set()
  return feeds.flatMap(f=>f.status==='fulfilled'?f.value:[]).sort((a,b)=>b.time-a.time).filter(item=>{
    const key=item.title.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'')
    if(!validReviewedLegacyHeadline(item)||!key||urls.has(item.url)||titles.has(key))return false
    urls.add(item.url);titles.add(key);return true
  })
}
