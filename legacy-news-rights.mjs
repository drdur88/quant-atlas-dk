// Reviewed forward-only source regime; older aggregates retain their original scope.
export const LEGACY_NEWS_REGIME='legacy-8-feed-v0'
export const REVIEWED_NEWS_REGIME='reviewed-eia-only-v1'
export const legacyNewsNotice='Begrænset kildedækning: kun officielle EIA-energioverskrifter med gennemgåede genbrugsvilkår. Ikke generelle verdensnyheder. Det tidligere udvalg konfigurerede otte feedudgaver; EIA alene kan ikke sammenlignes med dette historiske grundlag. Ingen vurdering er ikke det samme som ingen hændelser.'
export const legacySourceRights=Object.freeze({
 'DR Udland':{status:'unverified',policy:'https://www.dr.dk/nyheder/dr-nyheder-som-rss-feed'},
 'BBC World':{status:'restricted',policy:'https://downloads.bbc.co.uk/usingthebbc/bbc_terms_of_use_19September2022english.pdf#page=20'},
 'BBC Business':{status:'restricted',policy:'https://downloads.bbc.co.uk/usingthebbc/bbc_terms_of_use_19September2022english.pdf#page=20'},
 'Al Jazeera':{status:'restricted',policy:'https://www.aljazeera.com/terms-and-conditions'},
 DW:{status:'conditional',policy:'https://amp.dw.com/en/about-gns/a-65945240'},
 'UN News':{status:'conditional',policy:'https://www.un.org/en/node/133488'},
 WTO:{status:'conditional',policy:'https://www.wto.org/english/info_e/copyrights_permissions_e.htm'},
 EIA:{status:'reviewed',policy:'https://www.eia.gov/about/copyrights_reuse.php'}
})
export function validReviewedLegacyHeadline(a){
 if(a?.source!=='EIA'||a.rightsRegime!==REVIEWED_NEWS_REGIME||typeof a.title!=='string'||!a.title.trim()||!Number.isFinite(a.time))return false
 try{const u=new URL(a.url);return u.protocol==='https:'&&u.hostname==='www.eia.gov'&&!u.username&&!u.password&&!u.port&&u.pathname.startsWith('/todayinenergy/')}catch{return false}
}
// Old cached success cannot be attributed to the EIA-only source regime.
export function reviewedLegacyNews(news={},now=Date.now()){
 news??={}
 const items=(Array.isArray(news.items)?news.items:[]).filter(a=>validReviewedLegacyHeadline(a)&&a.time<=now&&now-a.time<=30*86400000)
 const success=items.length&&Number.isFinite(news.success)&&news.success>0?news.success:null
 return {items,attempted:success?news.attempted??null:null,success,due:news.due??0,
  regime:REVIEWED_NEWS_REGIME,geoComparable:false,approvedSources:['EIA'],
  previousAttempted:news.previousAttempted??(!success?news.attempted??null:null),notice:legacyNewsNotice}
}
export const newsRegime=n=>n?.regime||LEGACY_NEWS_REGIME

// The reviewed EIA global source is exactly the same endpoint as the original
// EIA legacy feed. Reuse its validated cached metadata, not an extra request.
export function legacyNewsFromGlobal(eia={},prior={},now=Date.now()){
 eia??={};prior??={}
 const items=(Array.isArray(eia.items)?eia.items:[]).filter(a=>a?.sourceId==='eia_en'&&a.lang==='en'&&a.timeKind==='published')
  .map(({title,url,time})=>({title,url,time,source:'EIA',topic:'Energi',region:'Globalt',lang:'en',rightsRegime:REVIEWED_NEWS_REGIME}))
 return reviewedLegacyNews({...eia,items,previousAttempted:prior.previousAttempted??(prior.regime===REVIEWED_NEWS_REGIME?null:prior.attempted??null)},now)
}
