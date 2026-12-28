// Fixed, reviewed publishers only. Feed editions may repeat the same story.
const reviewed='2026-12-28'
const gvRights='https://globalvoices.org/about/global-voices-attribution-policy/'
const gv=(lang,label,host)=>({id:'gv_'+lang.replace('-','_'),publisher:'Global Voices',label:'Global Voices · '+label,lang,host,url:'https://'+host+'/feed/',discovery:'https://globalvoices.org/feeds/',rights:gvRights,license:'CC BY 3.0',credit:'Global Voices',kind:'Borgermedie',authorRequired:true,translateAllowed:true,periodHours:12,reviewed})
const council=(lang,label)=>({id:'council_'+lang,publisher:'EU-Rådet',label:'EU-Rådet · '+label,lang,host:'www.consilium.europa.eu',url:'https://www.consilium.europa.eu/'+lang+'/rss/pressreleases.ashx',discovery:'https://www.consilium.europa.eu/'+lang+'/about-site/rss/',rights:'https://www.consilium.europa.eu/en/about-site/copyright/',license:'Tilladt genbrug med kildeangivelse',credit:'© Den Europæiske Union',kind:'Officiel meddelelse',scope:'Europa',pathPrefix:'/'+lang+'/press/',translateAllowed:true,periodHours:12,reviewed})
export const globalNewsSources=Object.freeze([
 gv('en','English','globalvoices.org'),gv('es','Español','es.globalvoices.org'),gv('fr','Français','fr.globalvoices.org'),gv('ar','العربية','ar.globalvoices.org'),gv('pt','Português','pt.globalvoices.org'),gv('ja','日本語','jp.globalvoices.org'),gv('zh-Hans','简体中文','zhs.globalvoices.org'),gv('bn','বাংলা','bn.globalvoices.org'),
 council('da','Dansk'),council('fr','Français'),
 {id:'sanews_en',publisher:'SAnews',label:'SAnews · English',lang:'en',host:'www.sanews.gov.za',url:'https://www.sanews.gov.za/south-africa-news-stories.xml',discovery:'https://www.sanews.gov.za/content/site-map',rights:'https://www.sanews.gov.za/content/sa-news',license:'Fri brug med kildeangivelse',credit:'SAnews',kind:'Officiel nyhedstjeneste',scope:'Afrika',translateAllowed:false,periodHours:12,reviewed},
 {id:'eia_en',publisher:'U.S. EIA',label:'U.S. EIA · English',lang:'en',host:'www.eia.gov',url:'https://www.eia.gov/rss/todayinenergy.xml',discovery:'https://www.eia.gov/tools/rssfeeds/',rights:'https://www.eia.gov/about/copyrights_reuse.php',license:'EIA-materiale: public domain',credit:'U.S. Energy Information Administration (EIA)',kind:'Officielle energianalyser',scope:'Amerika',pathPrefix:'/todayinenergy/',translateAllowed:true,periodHours:12,reviewed}
].map(Object.freeze))
export const collectionKey=s=>'globalNews_'+s.id
export const globalNewsMaxAge=30*86400000
export const globalNewsRegions=['Afrika','Europa','Amerika','Asien','Mellemøsten','Oceanien','Uklassificeret']
export const globalNewsLanguages={en:'English',da:'Dansk',es:'Español',fr:'Français',ar:'العربية',pt:'Português',ja:'日本語','zh-Hans':'简体中文',bn:'বাংলা'}
export function newsArticleUrl(value,s){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!==s.host||u.port||u.username||u.password||u.pathname==='/'||s.pathPrefix&&!u.pathname.startsWith(s.pathPrefix)||u.href.length>1200)return null;u.hash='';return u.href}catch{return null}
}
