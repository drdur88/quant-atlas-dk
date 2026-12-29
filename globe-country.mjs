import {countries} from './globe-gazetteer.mjs'
import {exchanges,session} from './world-exchanges.mjs'
import {distance} from './globe-tools.mjs?v=751'
import {ranked} from './radar-data.mjs'
import {qualityOf} from './radar-quality.mjs'
import {countryNews,cityNewsFromCountry,countryNewsGroups,COUNTRY_NEWS_GROUP_LIMIT,COUNTRY_NEWS_GROUP_CAP,COUNTRY_NEWS_SOURCE_LIMIT} from './country-news.mjs?v=800'
import {queueNewsHeadline,translateHeadline} from './global-news-ui.mjs?v=7'
import {countrySeriesRows,saveCsv,utc} from './free-data-export.mjs?v=751'
import {date,esc,line,num,watchlist,toggleWatch} from './radar-common.mjs'

// A click selects a country, rather than a nearby map marker. Use the same
// localized names as the world topology. A port's centre may lie offshore.
const names=Intl.DisplayNames&&new Intl.DisplayNames('da',{type:'region',style:'short',fallback:'none'})
const codes=new Map(),places=new Map()
for(const [code,,,english] of countries){
  if(!/^[A-Z]{2}$/.test(code))continue
  const name=names?.of(code)||english
  places.set(code,name)
  codes.set(name,{code,english})
  if(english)codes.set(english,{code,english})
}
const market={
  XCSE:'DK',XSTO:'SE',XHEL:'FI',XOSL:'NO',XLON:'GB',XETR:'DE',XPAR:'FR',XSWX:'CH',
  XNYS:'US',XNAS:'US',XTSE:'CA',XMEX:'MX',BVMF:'BR',XJSE:'ZA',XSAU:'SA',XDFM:'AE',
  XBOM:'IN',XSES:'SG',XSHG:'CN',XHKG:'HK',XTKS:'JP',XKRX:'KR',XASX:'AU',XNZE:'NZ'
}
// Keep exposure explicit. A regional statistic does not become a national
// statistic just because it is published by a bank in that country.
const series={
  DK:[23,13,27,84,85,88,55,60,70],NO:[28,61],SE:[53],GB:[34,59],JP:[33],
  EG:[79],NL:[86],SA:[72],
  US:[14,11,1,18,19,24,25,30,31,32,35,36,37,38,49,52,68,71,75,83,98,10,21,64,65,66]
}
// Source-specific scope from the existing feed definitions, not the location
// of the publisher; a local example or modeled value is not a country total.
const scope={
  23:'Vestdanmark (DK1) · offentliggjort leveringspris, DKK',70:'Vestdanmark (DK1) · samme prisområde i EUR; ikke en ekstra geografisk måling',
  27:'Valutakurs · DKK pr. USD',28:'Valutakurs · NOK pr. USD',33:'Valutakurs · JPY pr. USD, Tokyo kl. 17 lokal tid',53:'Valutakurs · SEK pr. EUR',
  84:'København · modelprognose, gyldighedstid; ikke observeret vind',
  85:'København · reanalyse af UTC-døgnet, ikke direkte stationsmåling',
  88:'København · arkiveret 24-timers prognose, gyldighedstid; ikke observeret temperatur',
  86:'Rotterdam · skydække for satellitscener; ikke nationalt vejr',
  83:'New York · lokalt døgnmaksimum; ikke nationalt vejr',
  55:'Registrerede LEI-koder, ikke alle virksomheder',59:'Aktive PLC-selskaber, ikke alle virksomheder',
  60:'Rækker i referenceudtræk, ikke alle virksomheder',61:'AS-selskaber med konkursstatus, ikke alle konkurser',
  11:'Spotpris i Cushing, ikke national oliepris',14:'S&P 500-forventet volatilitet, ikke nationalt afkast',
  19:'SPX-optioner på Cboe, ikke alle optioner',21:'Største søgetrend · nedre skøn, ikke samlet søgeaktivitet',
  10:'Amerikansk aktiefaktor · merafkast',64:'Amerikansk aktiefaktor · månedsafkast',
  65:'Amerikansk aktiefaktor · månedsafkast',66:'Amerikansk aktiefaktor · book-to-market',
  36:'Modelskøn for USA, ikke offentliggjort BNP',68:'Estimeret amerikansk risikopræmie, ikke realiseret afkast',
  79:'Suezkanalen · passager, ikke hele Egyptens skibstrafik'
}
export const countryMeasureScope=id=>scope[id]||null
const port={
  port1188:'CN',port1114:'NL',port664:'US',port1201:'SG',port815:'US',port446:'DE',
  port67:'DK',port1065:'KR',port311:'ZA',port744:'AE',port1160:'BR',port729:'AU',
  port776:'IN',port1350:'CA',port481:'US',port254:'LK',port908:'GR',port1305:'JP',
  port184:'AR',port824:'CN'
}
const banks={fed:'US',boe:'GB',rba:'AU',boc:'CA'}
const comparisons={DK:['DK1/DK2','Sammenlign elpriser i øst og vest'],US:['WTI/Brent','Sammenlign WTI og Brent'],NO:['28/27','Sammenlign USD/NOK og USD/DKK'],SE:['53/50','Sammenlign EUR/SEK og EUR/USD'],JP:['33/27','Sammenlign USD/JPY og USD/DKK']}
const labels={open:'Åben',break:'Pause',closed:'Lukket'}
const next={open:'åbner',close:'lukker',break:'pause'}
const lists=(world,key)=>Array.isArray(world?.[key]?.items)?world[key].items:[]
const coords=(lat,lon)=>num(Math.abs(lat),2)+'° '+(lat<0?'S':'N')+' · '+num(Math.abs(lon),2)+'° '+(lon<0?'V':'Ø')
const arrow='<span class="gc-arrow" aria-hidden="true">›</span>'
const external=(url,content)=>'<a class="gc-item" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+content+'<span class="gc-arrow" aria-hidden="true">↗</span></a>'
const message=text=>'<p class="gc-message">'+text+'</p>'

export function countryProfile({country,lon,lat,world,status,now=Date.now()}){
  const identity=codes.get(country)||{},code=identity.code
  const local=exchanges.filter(a=>code&&market[a.id]===code)
  const nearest=local.length?null:exchanges.map(a=>({...a,km:distance({lon,lat},a)})).sort((a,b)=>a.km-b.km)[0]
  const {stories,sources:newsSources,available:newsAvailable}=countryNews(world,code,now)
  const ids=series[code]||[]
  const feeds=new Map((Array.isArray(status?.feeds)?status.feeds:[]).filter(f=>ids.includes(f.id)).map(f=>[f.id,f]))
  const scores=new Map(feeds.size?ranked(status).filter(s=>s.quality.ready).map(s=>[s.id,s]):[])
  const measures=ids.flatMap(id=>{
    const f=feeds.get(id)
    if(!Array.isArray(f?.points)||!f.points.length)return []
    const [time,value]=f.points.at(-1)
    if(!Number.isFinite(time)||!Number.isFinite(value)||time>status.now)return []
    const quality=qualityOf(f,status)
    if(quality.state==='Ugyldige observationer')return []
    return [{f,time,value,quality,scope:countryMeasureScope(id),score:scores.get(id)}]
  })
  // Strongest validated score first. Keep original order for unscored rows.
  measures.sort((a,b)=>(b.score?.score??-1)-(a.score?.score??-1))
  const markers=[
    ...lists(world,'banks').filter(a=>code&&banks[a.id]===code),
    ...lists(world,'euGas').filter(a=>code&&a.id==='gas-eu-'+code.toLowerCase()),
    ...lists(world,'ports').filter(a=>code&&port[a.id]===code)
  ]
  return {code,local,nearest,measures,stories,newsSources,newsAvailable,markers}
}

function exchangeLabel(a){
  const t=session(a)
  const at=new Date(t.next).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
  return `<span><b>${esc(a.name)}</b><small><em class="gc-${t.state}">${labels[t.state]}</em> · ${next[t.nextType]} ${at} DK${t.estimated?' · skøn':''}</small></span>${arrow}`
}
function exchangeRow(a){
  return `<button type="button" class="gc-item gc-venue" data-gc-point="${a.id}">${exchangeLabel(a)}</button>`
}
function markerRow(a){
  const harbor=a.id.startsWith('port')
  const label=harbor?'Estimeret havneimport · '+a.name:a.name
  const value=a.detail||num(a.value)+' '+a.unit+(harbor?' på 7 dage':'')
  return `<button type="button" class="gc-item" data-gc-point="${esc(a.id)}"><span>
    <b>${esc(label)}</b><small>${esc(value)} · ${date(a.date)}${a.cached?' · gemt tal':''}</small></span>${arrow}</button>`
}
function measureRow({f,time,value,quality,scope,score},watch=false){
  const title=esc(f.label),followed=watchlist().includes(f.id)
  const note=score?'Serieafvigelse '+num(score.score,1)+'/100':quality.state
  const basis=[23,70].includes(f.id)?'Leveringsstart':[84,88].includes(f.id)?'Gyldig':quality.period==='intraday'?'Tidspunkt':'Periode'
  const when=date(time,quality.period==='intraday')+(quality.period==='intraday'?' DK':'')
  const href=score?'#radar/afvigelser/'+f.id:'#marked/kildestatus/'+f.id
  const fetched=Number.isFinite(f.success)&&f.success>0?'Hentet '+date(f.success,true)+' DK':'Ukendt hentetid'
  return `<div class="gc-measure"><div class="gc-row">
    <a class="gc-item" href="${href}"><span><b>${title}</b><span class="gc-figure">${num(value,4)} ${esc(f.unit)} ${line(f.points)}</span>
    <small>${scope?esc(scope)+'<br>':''}${basis} ${when} · <em class="${score?.flag?'gc-flag':''}">${note}</em></small></span>${arrow}</a>
    ${watch?`<button type="button" data-gc-watch="${f.id}" aria-pressed="${followed}" aria-label="Favorit · ${title}">${followed?'★':'☆'}</button>`:''}</div>
    ${watch?`<div class="gc-meta"><small>${fetched} · ${esc(quality.frequency)}</small><a href="#marked/kildestatus/${f.id}" aria-label="Kilde til ${title}">Kilde</a></div>`:''}</div>`
}
function headline(s,index,country){
  const label=s.cityMatch?'Bynavn i overskriften: '+s.cityMatch:s.matchName?'Navn i overskriften: '+s.matchName:''
  const publisher=s.publisherCountry?'Udgiverens land: '+(places.get(s.publisherCountry)||s.publisherCountry):''
  const coverage=s.coverageMatch?'Kildens dokumenterede dækningsområde: '+country:''
  const locality=s.locality?'Udgiverens lokalitet: '+s.locality:''
  const when=({published:'Publiceret',updated:'Opdateret','source-date':'Kildedato'}[s.timeKind]||'Dato')+' '+date(s.time,true)+' DK'
  const rights='<a target="_blank" rel="noopener noreferrer" href="'+esc(s.licenseLink)+'">'+esc(s.license)+'</a>'+(s.licenseLink!==s.rights?' <a target="_blank" rel="noopener noreferrer" href="'+esc(s.rights)+'">Brugsvilkår</a>':'')
  const translation=s.translateAllowed&&s.lang!=='da'
    ?`<button type="button" data-gc-translate="${index}">Oversæt til dansk</button><small>Browseren kan hente en sprogpakke.</small><p role="status" class="gc-translation"></p>`:''
  const fetched=Number.isFinite(s.success)&&s.success>0?'Sidst hentet '+date(s.success,true)+' DK':'Ukendt hentetid'
  const kind=!s.locality&&s.publisherMatch?'National udgiver':''
  const language=s.source.includes(s.language)?'':esc(s.language)+' · '
  return `<article class="gc-news-card">
    ${external(s.url,`<span><b lang="${esc(s.lang)}" dir="auto">${esc(s.title)}</b><small>${esc(s.source)} · ${esc(s.kind)}<br>${language}<time datetime="${new Date(s.time).toISOString()}">${esc(when)}</time></small></span>`)}
    <p class="gc-news-basis">${esc([label,kind,publisher,coverage,locality].filter(Boolean).join(' · '))}</p>
    <div class="gc-news-credit"><small>${esc(s.credit)}${s.scope?' · Udgiverens regionale fokus: '+esc(s.scope):''} · ${s.status==='Hentet'?'':esc(s.status)+' · '}${fetched}</small>
    <div class="gc-news-links">${rights}<a href="#marked/nyheder" data-gc-news="${index}">Find i Nyheder · original →</a></div></div>${translation}</article>`
}
function overview({local,nearest,measures,markers},loaded,country,cityName){
  // Only the news scope is municipal. A venue, port or a measured series may
  // refer to another part of the selected country, including another city.
  const nearby=nearest?message('Ingen børs i landet på kortet. Den nærmeste viste børs ligger '+num(nearest.km,0)+' km fra dit punkt.')+exchangeRow(nearest):''
  const layers=[['nyhedskort','Nyhedskort'],['skibsruter','Skibsruter'],['centralbanker','Centralbanker']]
  if(markers.some(m=>m.id.startsWith('port')))layers.push(['forsyning','Forsyningskæder'])
  if(markers.some(m=>m.id.startsWith('gas-eu-')))layers.push(['energi','Energilagre'])
  return local.map(exchangeRow).join('')+nearby+
    (cityName?message('Børser og serier er knyttet til '+esc(country)+'. Se byens kilder under Nyt.'):'')+
    (measures.length?measureRow(measures[0]):!loaded?message('Henter landeoplysninger…'):'')+
    '<details class="gc-layers"><summary>Kortlag i samme udsnit</summary>'+
    layers.map(([key,name])=>`<a data-gc-layer="${key}" class="gc-item" href="#marked/${key}">${name}${arrow}</a>`).join('')+'</details>'+
    (markers.length?`<details class="gc-layers"><summary>Punkter i ${esc(country)} · ${markers.length}</summary>${markers.map(markerRow).join('')}</details>`:'')
}
function analysisTab({measures,code},country){
  const pair=comparisons[code]
  const test=measures.find(({quality,f})=>quality.ready&&f.points.length>=40)
  return `<a class="gc-item" href="#radar/sammenlign${pair?'/'+pair[0]:''}"><span><b>${pair?pair[1]:'Sammenlign to serier'}</b><small>Vælg en fælles periode og undersøg ændringer.</small></span>${arrow}</a>
    ${test?`<a class="gc-item" href="#radar/test/${test.f.id}"><span><b>Test en hypotese</b><small>${esc(test.f.label)} · kræver 40 sammenhængende målinger.</small></span>${arrow}</a>`:message('Ingen klar serie med mindst 40 målinger for '+esc(country)+' i udtrækket.')}
    <a class="gc-item" href="#lab"><span><b>Quant Lab</b><small>Test en strategi på de tilgængelige markeder.</small></span>${arrow}</a>`
}
const newsGroupLabels={'city-local':'Lokale kilder','city-name':'Bynavn i overskriften',name:'Navn i overskriften',local:'Lokale kilder',editorial:'Redaktionelle kilder',official:'Officielle kilder',other:'Andre kilder'}
const sourceTime=t=>Number.isFinite(t)&&t>0?date(t,true)+' DK':'Ikke endnu'
function sourceRow(s,country){
  const association=[s.publisherMatch?'Udgiverens land: '+country:'',s.coverageMatch?'Dokumenteret dækningsområde: '+country:'',s.locality?'Udgiverens lokalitet: '+s.locality:''].filter(Boolean).join(' · ')
  return `<li class="gc-news-source"><a target="_blank" rel="noopener noreferrer" href="${esc(s.discovery)}"><b>${esc(s.source)}</b></a>
    <small>${esc(s.kind)} · ${esc(s.language)} · ${esc(association)}</small>
    <small>${esc(s.status)} · ${s.accepted} aktuelle i kilden</small>
    <small>Seneste validerede hentning: ${esc(sourceTime(s.success))}<br>Seneste forsøg: ${esc(sourceTime(s.attempted))}</small>
    <div class="gc-news-links"><a target="_blank" rel="noopener noreferrer" href="${esc(s.licenseLink)}">${esc(s.license)}</a>${s.licenseLink!==s.rights?'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.rights)+'">Brugsvilkår</a>':''}</div></li>`
}
function sourceDetails(sources,country){
  const count=sources.filter(s=>s.accepted>0).length,publishers=new Set(sources.map(s=>s.publisher)).size
  return `<details class="gc-news-sources"><summary>Kildestatus <small>${count}/${sources.length} udgaver med overskrifter · ${publishers} udgiver${publishers===1?'':'e'}</small></summary>`+
    (sources.length?message('Kun kilder med gennemgået udgiverland eller dokumenteret landedækning. Lokal udgiver er ikke national dækning. Tallene er kildens aktuelle accepterede overskrifter, ikke hændelser i landet.')+
      '<ul class="gc-news-source-list">'+sources.slice(0,COUNTRY_NEWS_SOURCE_LIMIT).map(s=>sourceRow(s,country)).join('')+'</ul>'+
      (sources.length>COUNTRY_NEWS_SOURCE_LIMIT?'<button type="button" class="gc-more" data-gc-source-more>Vis flere kilder</button>':'')
      :message('Ingen gennemgået kilde med eksplicit landetilknytning; navnematch fra andre kilder kan stadig forekomme.'))+'</details>'
}
function groupSummary(g){return newsGroupLabels[g.kind]+' <small>'+g.items.length+'/'+g.total+' · '+g.publishers+' udgiver'+(g.publishers===1?'':'e')+' · '+g.editions+' udgave'+(g.editions===1?'':'r')+'</small>'}
function newsGroup(g,stories,country,open){
  return `<details class="gc-news-section" data-gc-news-group="${g.kind}"${open?' open':''}><summary class="gc-news-group">${groupSummary(g)}</summary><div class="gc-news-items">${g.items.map(s=>headline(s,stories.indexOf(s),country)).join('')}</div>`+
    (g.total>g.items.length?'<button type="button" class="gc-more" data-gc-news-more="'+g.kind+'">Vis flere overskrifter</button>':'')+'</details>'
}
function seriesTab({measures},status,country){
  if(!measures.length)return message(!status?'Målingerne er utilgængelige.':'Ingen måleserier for dette område i det aktuelle udtræk.')+'<a class="gc-more" href="#marked/kildestatus">Se alle kilder →</a>'
  return '<button type="button" class="gc-more" data-gc-export>Hent viste serier (CSV) ↓</button>'+
    message('Økonomi og andre målinger · '+esc(country)+'<br>Udtræk fra '+date(status.now,true)+' DK. Se kildevilkår i CSV.')+
    measures.map(row=>measureRow(row,true)).join('')+message('Dette er udvalgte landerelaterede serier, ikke en samlet national måling. Prognoser, markedspriser og delområder er adskilt i titlerne. Afvigelsen måler de seneste fem ændringers usædvanlighed for den enkelte serie, ikke for landet. Stjernen gemmer serien i dine favoritter.')
}

export function mountCountry(root,ctx){
  const {lon,lat,close,zoom}=ctx
  const country=places.get(ctx.code)||ctx.country||ctx.name||'Valgt sted'
  const cityName=ctx.code&&ctx.kind?.startsWith('By · ')&&ctx.name?ctx.name:null
  const title=cityName||country
  const subtitle=cityName?esc(country)+' · ':''
  let {world,status}=ctx
  let disposed=false,tab=ctx.initialNews?'nyt':'overblik',profile,cityProfile,newsScope=cityName?'city':'country',newsLanguage='',loaded=!!(world&&status)
  const scoped=()=>newsScope==='city'&&cityName?cityProfile:{stories:profile.stories,sources:profile.newsSources,available:profile.newsAvailable}
  root.classList.add('gc-country')
  root.classList.toggle('gc-browse',!!ctx.initialNews)
  root.setAttribute('aria-labelledby','gcTitle')
  root.innerHTML=`<div class="gc-head">
    <div><h2 id="gcTitle" class="gc-title" tabindex="-1">${esc(title)}</h2><small>${subtitle}${coords(lat,lon)}</small></div>
    <button type="button" data-gc-fold aria-expanded="true" aria-controls="gcTabs gcBody" aria-label="Fold landepanel sammen" title="Fold landepanel sammen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    <button type="button" data-gc-zoom aria-label="Zoom ind på ${esc(title)}" title="Zoom ind"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3 3V7"/></svg></button>
    <button type="button" data-gc-close aria-label="Luk landepanel" title="Luk landepanel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    </div><div id="gcTabs" class="gc-tabs" role="group" aria-label="Landepanel">
      <button type="button" data-gc-tab="overblik">Overblik</button>
      <button type="button" data-gc-tab="maalinger">Serier <span></span></button>
      <button type="button" data-gc-tab="nyt">Nyt <span></span></button>
      <button type="button" data-gc-tab="analyse">Analyse</button>
    </div><div id="gcBody" class="gc-scroll" tabindex="0" role="region" aria-label="Oplysninger om ${esc(title)}"></div>`
  const body=root.querySelector('.gc-scroll')
  const tabs=[...root.querySelectorAll('[data-gc-tab]')]
  for(const button of tabs)button.setAttribute('aria-controls',body.id)
  const currentNews=()=>newsLanguage?scoped().stories.filter(s=>s.lang===newsLanguage):scoped().stories
  const count=(source,items)=>!loaded?'…':source?items.length:'–'
  function languageFilter(){
    const languages=new Map()
    for(const s of scoped().stories){
      const entry=languages.get(s.lang)||{label:s.language,count:0}
      entry.count++;languages.set(s.lang,entry)
    }
    if(languages.size<2)return ''
    return '<label class="gc-news-language">Sprog <select data-gc-news-lang><option value="">Alle ('+scoped().stories.length+')</option>'+
      [...languages].sort((a,b)=>a[1].label.localeCompare(b[1].label,'da')).map(([code,{label,count}])=>'<option value="'+esc(code)+'"'+(code===newsLanguage?' selected':'')+'>'+esc(label)+' ('+count+')</option>').join('')+'</select></label>'
  }
  function render(){
    for(const button of tabs)button.setAttribute('aria-pressed',String(button.dataset.gcTab===tab))
    root.classList.toggle('gc-news-map',tab==='nyt')
    body.setAttribute('aria-busy',String(!loaded))
    if(tab==='overblik')body.innerHTML=overview(profile,loaded,country,cityName)
    if(tab==='maalinger')body.innerHTML=loaded?seriesTab(profile,status,country):message('Henter målinger…')
    if(tab==='analyse')body.innerHTML=loaded?analysisTab(profile,country):message('Henter målinger…')
    if(tab==='nyt'){
      const {stories,sources,available}=scoped(),groups=countryNewsGroups(currentNews()).filter(g=>g.total)
      const cityScope=!!cityName&&newsScope==='city'
      const empty=!loaded?'Henter nyheder…':!world?'Nyhederne er utilgængelige.':!available?'Ingen validerede overskrifter i det gemte udtræk.':cityScope?'Ingen validerede lokale overskrifter eller bynavnematch i dette udtræk.':'Ingen navnematch eller kilder med landetilknytning i dette udtræk.'
      const scopes=cityName?'<div role="group" aria-label="Nyhedsområde" class="gc-news-scopes"><button data-gc-scope="city" aria-pressed="'+cityScope+'">'+esc(cityName)+' <small>'+count(world,cityProfile.stories)+'</small></button><button data-gc-scope="country" aria-pressed="'+(!cityScope)+'">'+esc(country)+' <small>'+count(world,profile.stories)+'</small></button></div>':''
      const fallback=cityScope&&loaded&&world&&!stories.length?'<button type="button" class="gc-more" data-gc-scope="country">Se i stedet nyheder om '+esc(country)+' →</button>':''
      const controls='<div class="gc-map-news-toolbar">'+languageFilter()+(loaded&&world?'<button type="button" class="gc-news-source-jump" data-gc-source-jump>Kilder '+sources.filter(s=>s.accepted>0).length+'/'+sources.length+'</button>':'')+'</div>'
      body.innerHTML=scopes+controls+
        (groups.map((g,i)=>newsGroup(g,stories,country,i===0)).join('')||message(!loaded?empty:empty+' Det viser ikke, at der ingen hændelser er.'))+fallback+
        message('Gemt udtræk. Navne og kilder fastslår ikke hændelsens sted.')+
        (loaded&&world?sourceDetails(sources,country):'')+
        (groups.length?message('Navnematch og kildetilknytning er adskilt. Begrænset dækning. Navne kan være flertydige. Udgaver kan gentage historier. Seneste pr. udgiver vises først.'): '')+
        '<a class="gc-more" href="#marked/nyheder">Verdensnyheder · filtrér og se evt. oversættelse →</a>'
    }
    body.scrollTop=0
  }
  function update(){
    profile=countryProfile({country,lon,lat,world,status})
    cityProfile=cityName?cityNewsFromCountry({stories:profile.stories,sources:profile.newsSources,available:profile.newsAvailable},profile.code,cityName):null
    tabs[1].querySelector('span').textContent=count(status,profile.measures)
    tabs[2].querySelector('span').textContent=count(world,scoped().stories)
    render()
  }
  async function translate(button){
    const story=scoped().stories[Number(button.dataset.gcTranslate)]
    if(!story?.translateAllowed||story.lang==='da'||button.disabled)return
    const out=button.closest('article').querySelector('.gc-translation')
    button.disabled=true
    out.textContent='Oversætter på enheden…'
    const result=await translateHeadline(story.title,story.lang,'da',globalThis.Translator,
      progress=>{out.textContent='Henter sprogpakke · '+progress+' %'})
    if(disposed||!root.contains(button))return
    button.disabled=false
    out.textContent=result?'Maskinoversat af QuantAtlas via browseren · ikke verificeret. '+result:
      'Oversættelse er ikke tilgængelig her. Åbn originalen via overskriften.'
  }
  function click(e){
    const button=e.target.closest('button,a')
    if(!button)return
    if(button.hasAttribute('data-gc-translate'))return translate(button)
    if(button.hasAttribute('data-gc-close'))return close()
    if(button.hasAttribute('data-gc-zoom'))return zoom()
    if(button.hasAttribute('data-gc-export')){
      if(!loaded||!profile.code||!profile.measures.length)return
      const rows=countrySeriesRows(profile,status,typeof data==='undefined'?[]:data)
      if(rows.length>1)saveCsv('QuantAtlas-land-'+profile.code+'-'+(utc(status?.now).slice(0,10)||'ukendt')+'.csv',rows)
      return
    }
    if(button.hasAttribute('data-gc-fold')){
      body.hidden=root.querySelector('#gcTabs').hidden=!body.hidden
      if(!body.hidden)root.classList.remove('gc-browse')
      button.setAttribute('aria-expanded',String(!body.hidden))
      button.title=body.hidden?'Vis landepanel':'Fold landepanel sammen'
      button.setAttribute('aria-label',button.title)
      return
    }
    if(button.hasAttribute('data-gc-scope')){
      const scope=button.dataset.gcScope;if(!cityName||!['city','country'].includes(scope))return
      newsScope=scope;newsLanguage='';tabs[2].querySelector('span').textContent=count(world,scoped().stories);render();body.querySelector('[data-gc-scope="'+scope+'"]')?.focus({preventScroll:true});return
    }
    if(button.hasAttribute('data-gc-source-jump')){
      const section=body.querySelector('.gc-news-sources')
      if(section){
        section.open=true
        body.scrollTop+=section.getBoundingClientRect().top-body.getBoundingClientRect().top
        section.querySelector('summary')?.focus({preventScroll:true})
      }
      return
    }
    if(button.hasAttribute('data-gc-source-more')){
      const list=body.querySelector('.gc-news-source-list'),old=list.children.length
      const next=scoped().sources.slice(old,old+COUNTRY_NEWS_SOURCE_LIMIT)
      list.insertAdjacentHTML('beforeend',next.map(s=>sourceRow(s,country)).join(''))
      if(list.children.length>=scoped().sources.length)button.hidden=true
      list.children[old]?.querySelector('a')?.focus()
      return
    }
    if(button.hasAttribute('data-gc-news-more')){
      const kind=button.dataset.gcNewsMore,section=button.closest('details'),list=section.querySelector('.gc-news-items'),old=list.children.length
      const g=countryNewsGroups(currentNews(),{[kind]:old+COUNTRY_NEWS_GROUP_LIMIT}).find(x=>x.kind===kind)
      if(!g)return
      list.insertAdjacentHTML('beforeend',g.items.slice(old).map(s=>headline(s,scoped().stories.indexOf(s),country)).join(''))
      section.querySelector('summary').innerHTML=groupSummary(g)
      if(g.items.length>=Math.min(g.total,COUNTRY_NEWS_GROUP_CAP))button.hidden=true
      if(g.total>COUNTRY_NEWS_GROUP_CAP&&g.items.length>=COUNTRY_NEWS_GROUP_CAP)section.insertAdjacentHTML('beforeend','<a class="gc-more" href="#marked/nyheder">Se flere i Verdensnyheder →</a>')
      list.children[old]?.querySelector('.gc-item')?.focus()
      return
    }
    const {gcPoint,gcWatch,gcTab,gcNews}=button.dataset
    if(gcNews!==undefined&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.button===0){
      const story=scoped().stories[Number(gcNews)]
      if(story)queueNewsHeadline(story)
    }
    if(gcTab){tab=gcTab;root.classList.add('gc-browse');render()}
    if(gcPoint){close();window.focusMapPoint(gcPoint)}
    if(gcWatch&&toggleWatch(Number(gcWatch))){
      const on=watchlist().includes(Number(gcWatch))
      button.setAttribute('aria-pressed',String(on))
      button.textContent=on?'★':'☆'
    }
    if(button.hash&&!button.dataset.gcLayer&&!button.target&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.button===0)close()
  }
  function change(e){
    if(!e.target.hasAttribute('data-gc-news-lang'))return
    const code=e.target.value
    if(code&&!scoped().stories.some(s=>s.lang===code))return
    newsLanguage=code;render();body.querySelector('[data-gc-news-lang]')?.focus({preventScroll:true})
  }
  root.addEventListener('change',change)
  root.addEventListener('click',click)
  update()
  if(!loaded){
    Promise.allSettled([world||window.radarWorld?.(),status||window.loadMeasurements?.()]).then(([result])=>{
      if(disposed)return
      world=result.value
      status=status||window.radarStatus
      loaded=true
      update()
    })
  }
  const ticker=setInterval(()=>{
    if(tab!=='overblik'||document.hidden)return
    for(const row of body.querySelectorAll('.gc-venue')){
      const venue=exchanges.find(a=>a.id===row.dataset.gcPoint)
      if(!venue)continue
      row.innerHTML=exchangeLabel(venue)
    }
  },30000)
  return ()=>{disposed=true;clearInterval(ticker);root.removeEventListener('click',click);root.removeEventListener('change',change)}
}
