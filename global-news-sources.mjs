// Fixed, reviewed publishers only. Feed editions may repeat the same story.
// publisherCountry is the national institution/publisher, never an event location.
const reviewed='2026-12-28'
const gvRights='https://globalvoices.org/about/global-voices-attribution-policy/'
const gv=(lang,label,host)=>({id:'gv_'+lang.replace('-','_'),publisher:'Global Voices',label:'Global Voices · '+label,lang,host,url:'https://'+host+'/feed/',discovery:'https://globalvoices.org/feeds/',rights:gvRights,license:'CC BY 3.0',credit:'Global Voices',kind:'Borgermedie',authorRequired:true,translateAllowed:true,periodHours:12,reviewed})
const council=(lang,label)=>({id:'council_'+lang,publisher:'EU-Rådet',label:'EU-Rådet · '+label,lang,host:'www.consilium.europa.eu',url:'https://www.consilium.europa.eu/'+lang+'/rss/pressreleases.ashx',discovery:'https://www.consilium.europa.eu/'+lang+'/about-site/rss/',rights:'https://www.consilium.europa.eu/en/about-site/copyright/',license:'Tilladt genbrug med kildeangivelse',credit:'© Den Europæiske Union',kind:'Officiel meddelelse',scope:'Europa',pathPrefix:'/'+lang+'/press/',translateAllowed:true,periodHours:12,reviewed})
export const globalNewsSources=Object.freeze([
 gv('en','English','globalvoices.org'),gv('es','Español','es.globalvoices.org'),gv('fr','Français','fr.globalvoices.org'),gv('ar','العربية','ar.globalvoices.org'),gv('pt','Português','pt.globalvoices.org'),gv('ja','日本語','jp.globalvoices.org'),gv('zh-Hans','简体中文','zhs.globalvoices.org'),gv('bn','বাংলা','bn.globalvoices.org'),
 council('da','Dansk'),council('fr','Français'),
 {id:'sanews_en',publisherCountry:'ZA',publisher:'SAnews',label:'SAnews · English',lang:'en',host:'www.sanews.gov.za',url:'https://www.sanews.gov.za/south-africa-news-stories.xml',discovery:'https://www.sanews.gov.za/content/site-map',rights:'https://www.sanews.gov.za/content/sa-news',license:'Fri brug med kildeangivelse',credit:'SAnews',kind:'Officiel nyhedstjeneste',scope:'Afrika',translateAllowed:false,periodHours:12,reviewed},
 {id:'nz_beehive_en',publisherCountry:'NZ',publisher:'NZ Beehive',label:'NZ Beehive · English',lang:'en',host:'beehive.govt.nz',url:'https://beehive.govt.nz/releases/feed',discovery:'https://beehive.govt.nz/feeds',rights:'https://www.beehive.govt.nz/copyright',license:'Crown-materiale: korrekt gengivelse med kildeangivelse',credit:'New Zealand Government · Beehive',kind:'Officiel regeringsmeddelelse',scope:'Oceanien',pathPrefix:'/release/',translateAllowed:false,periodHours:12,reviewed},
 {id:'rba_en',publisherCountry:'AU',publisher:'Reserve Bank of Australia',label:'Reserve Bank of Australia · English',lang:'en',host:'www.rba.gov.au',url:'https://www.rba.gov.au/rss/rss-cb-media-releases.xml',discovery:'https://www.rba.gov.au/updates/rss-feeds.html',rights:'https://www.rba.gov.au/copyright/',license:'CC BY 4.0 (med undtagelser)',credit:'Source: Reserve Bank of Australia',creditPathYear:true,kind:'Officiel centralbankmeddelelse',scope:'Oceanien',pathPrefix:'/media-releases/',pathPattern:/^\/media-releases\/\d{4}\/mr-[\d-]+\.html$/,translateAllowed:true,periodHours:12,reviewed},
 {id:'mof_ja',publisherCountry:'JP',publisher:'Japans finansministerium',label:'財務省 · 日本語',lang:'ja',host:'www.mof.go.jp',url:'https://www.mof.go.jp/news.rss',discovery:'https://www.mof.go.jp/about_mof/rss/index.html',rights:'https://www.mof.go.jp/about_mof/notice/index.html',licenseUrl:'https://www.digital.go.jp/resources/open_data/public_data_license_v1.0',license:'PDL 1.0 (med undtagelser)',credit:'財務省 · Japans finansministerium',kind:'Officielle finansmeddelelser',scope:'Asien',pathPattern:/^\/(?:jgbs\/(?:auction\/calendar|issuance_plan|topics\/press_release|individual\/kojinmuke\/houdouhappyou)|policy\/budget|about_mof\/mof_budget\/budget)\/[\w\/-]+\.html?$/,publishedAsSourceDate:true,translateAllowed:true,periodHours:12,reviewed},
 {id:'eia_en',publisherCountry:'US',publisher:'U.S. EIA',label:'U.S. EIA · English',lang:'en',host:'www.eia.gov',url:'https://www.eia.gov/rss/todayinenergy.xml',discovery:'https://www.eia.gov/tools/rssfeeds/',rights:'https://www.eia.gov/about/copyrights_reuse.php',license:'EIA-materiale: public domain',credit:'U.S. Energy Information Administration (EIA)',kind:'Officielle energianalyser',scope:'Amerika',pathPrefix:'/todayinenergy/',translateAllowed:true,periodHours:12,reviewed}
].map(Object.freeze))
export const collectionKey=s=>'globalNews_'+s.id
export const globalNewsMaxAge=30*86400000
export const globalNewsRegions=['Afrika','Europa','Amerika','Asien','Mellemøsten','Oceanien','Uklassificeret']
export const globalNewsLanguages={en:'English',da:'Dansk',es:'Español',fr:'Français',ar:'العربية',pt:'Português',ja:'日本語','zh-Hans':'简体中文',bn:'বাংলা'}
export function newsArticleUrl(value,s){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!==s.host||u.port||u.username||u.password||u.pathname==='/'||s.pathPrefix&&!u.pathname.startsWith(s.pathPrefix)||s.pathPattern&&!s.pathPattern.test(u.pathname)||u.href.length>1200)return null;u.hash='';return u.href}catch{return null}
}

// RBA attribution terms require the year. Use the validated original release path,
// not the reader's timezone or a newly fetched article body.
export function newsSourceCredit(s,a){
 const year=s.creditPathYear?newsArticleUrl(a?.url,s)?.match(/\/media-releases\/(\d{4})\//)?.[1]:null
 return [s.credit+(year?' '+year:''),a?.author].filter(Boolean).join(' · ')
}
