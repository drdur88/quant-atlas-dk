import {countries} from './globe-gazetteer.mjs'
import {exchanges,session} from './world-exchanges.mjs'
import {distance} from './globe-tools.mjs?v=740'
import {ranked} from './radar-data.mjs'
import {qualityOf} from './radar-quality.mjs'
import {countryNews,countryNewsGroups} from './country-news.mjs'
import {queueNewsHeadline} from './global-news-ui.mjs?v=6'
import {countrySeriesRows,saveCsv,utc} from './free-data-export.mjs?v=749'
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
  const {stories,available:newsAvailable}=countryNews(world,code,now)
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
  return {code,local,nearest,measures,stories,newsAvailable,markers}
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
  const note=score?'Serieafvigelse '+num(score.score,1)+'/100':quality.ready?'Se kilde':quality.state
  const when=date(time,quality.period==='intraday')+(quality.period==='intraday'?' DK':'')
  const href=score?'#radar/afvigelser/'+f.id:'#marked/kildestatus/'+f.id
  return `<div class="gc-measure">
    <a class="gc-item" href="${href}"><span><b>${title}</b><span class="gc-figure">${num(value,4)} ${esc(f.unit)} ${line(f.points)}</span>
    <small>${scope?esc(scope)+' · ':''}${when} · <em class="${score?.flag?'gc-flag':''}">${note}</em></small></span>${arrow}</a>
    ${watch?`<button type="button" data-gc-watch="${f.id}" aria-pressed="${followed}" aria-label="Favorit · ${title}">${followed?'★':'☆'}</button>`:''}</div>`
}
function headline(s,index){
  const label=s.matchName?'Navn i overskriften: '+s.matchName:''
  const publisher=s.publisherCountry?'Udgiverens land: '+(places.get(s.publisherCountry)||s.publisherCountry):''
  const when=({published:'Publiceret',updated:'Opdateret','source-date':'Kildedato'}[s.timeKind]||'Dato')+' '+date(s.time,true)+' DK'
  const rights='<a target="_blank" rel="noopener noreferrer" href="'+esc(s.licenseLink)+'">'+esc(s.license)+'</a>'+(s.licenseLink!==s.rights?' <a target="_blank" rel="noopener noreferrer" href="'+esc(s.rights)+'">Brugsvilkår</a>':'')
  return `<article class="gc-news-card"><p class="gc-news-basis">${esc([label,publisher].filter(Boolean).join(' · '))}</p>${external(s.url,`<span><b lang="${esc(s.lang)}" dir="auto">${esc(s.title)}</b><small>${esc(s.source)} · ${esc(s.kind)}<br>Sprogudgave: ${esc(s.language)} · <time datetime="${new Date(s.time).toISOString()}">${esc(when)}</time></small></span>`)}<div class="gc-news-credit"><small>${esc(s.credit)}${s.scope?' · Udgiverens regionale fokus: '+esc(s.scope):''} · ${esc(s.status)}</small><div class="gc-news-links">${rights}<a href="#marked/nyheder" data-gc-news="${index}">${s.translateAllowed?'Find i Nyheder · evt. oversæt':'Find i Nyheder · original'} →</a></div></div></article>`
}
function overview({local,nearest,measures,stories,markers},loaded){
  const nearby=nearest?message('Ingen lokal børs på kortet. Den nærmeste vises her, '+num(nearest.km,0)+' km fra dit punkt.')+exchangeRow(nearest):''
  // The compact overview retains the previous literal-headline semantics.
  // Publisher-only announcements are listed in Nyt, not asserted as local events.
  const named=stories.findIndex(s=>s.matchName)
  return local.map(exchangeRow).join('')+(measures.length?measureRow(measures[0]):'')+
    markers.map(markerRow).join('')+(named>=0?headline(stories[named],named):'')+
    (!loaded?message('Henter landeoplysninger…'):'')+nearby
}
function seriesTab({measures,code},status){
  if(!measures.length)return message(!status?'Målingerne er utilgængelige.':'Ingen måleserier for dette område i det aktuelle udtræk.')+'<a class="gc-more" href="#marked/kildestatus">Se alle kilder →</a>'
  const compare=comparisons[code]
  return '<button type="button" class="gc-more" data-gc-export>Hent viste serier (CSV) ↓</button>'+
    message('Gemt, landerelateret udsnit. Se kildevilkår i CSV.')+
    (compare?`<a class="gc-more" href="#radar/sammenlign/${compare[0]}">${compare[1]} →</a>`:'')+
    measures.map(row=>measureRow(row,true)).join('')+message('Dette er udvalgte landerelaterede serier, ikke en samlet national måling. Prognoser, markedspriser og delområder er adskilt i titlerne. Afvigelsen måler de seneste fem ændringers usædvanlighed for den enkelte serie, ikke for landet. Stjernen gemmer serien i dine favoritter.')
}

export function mountCountry(root,ctx){
  const {lon,lat,close,zoom}=ctx
  const country=places.get(ctx.code)||ctx.country||ctx.name||'Valgt sted'
  const city=ctx.code&&ctx.name&&ctx.name!==country?esc(ctx.name)+' · ':''
  let {world,status}=ctx
  let disposed=false,tab='overblik',profile,loaded=!!(world&&status)
  root.classList.add('gc-country')
  root.classList.remove('gc-browse')
  root.setAttribute('aria-labelledby','gcTitle')
  root.innerHTML=`<div class="gc-head">
    <div><h2 id="gcTitle" class="gc-title" tabindex="-1">${esc(country)}</h2><small>${city}${coords(lat,lon)}</small></div>
    <button type="button" data-gc-fold aria-expanded="true" aria-controls="gcTabs gcBody" aria-label="Fold landepanel sammen" title="Fold landepanel sammen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    <button type="button" data-gc-zoom aria-label="Zoom ind på ${esc(country)}" title="Zoom ind"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3 3V7"/></svg></button>
    <button type="button" data-gc-close aria-label="Luk landepanel" title="Luk landepanel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    </div><div id="gcTabs" class="gc-tabs" role="group" aria-label="Landepanel">
      <button type="button" data-gc-tab="overblik">Overblik</button>
      <button type="button" data-gc-tab="maalinger">Målinger <span></span></button>
      <button type="button" data-gc-tab="nyt">Nyt <span></span></button>
    </div><div id="gcBody" class="gc-scroll" tabindex="0" role="region" aria-label="Oplysninger om ${esc(country)}"></div>`
  const body=root.querySelector('.gc-scroll')
  const tabs=[...root.querySelectorAll('[data-gc-tab]')]
  function render(){
    for(const button of tabs)button.setAttribute('aria-pressed',String(button.dataset.gcTab===tab))
    if(tab==='overblik')body.innerHTML=overview(profile,loaded)
    if(tab==='maalinger')body.innerHTML=loaded?seriesTab(profile,status):message('Henter målinger…')
    if(tab==='nyt'){
      const groups=countryNewsGroups(profile.stories)
      const titles=groups.filter(g=>g.total).map(g=>`<h3 class="gc-news-group">${g.kind==='name'?'Navn i overskriften':'Udgiverens land · intet navnematch'} <small>Viser ${g.items.length} af ${g.total}</small></h3>${g.items.map(s=>headline(s,profile.stories.indexOf(s))).join('')}`).join('')
      const intro='Navnematch og udgiverland fastslår ikke hændelsens sted. Gemt, ikke realtid.'
      const empty=!loaded?'Henter nyheder…':!world?'Nyhederne er utilgængelige.':!profile.newsAvailable?'Ingen validerede overskrifter i det gemte udtræk.':'Ingen navnematch eller udgivere fra landet i dette udtræk.'
      body.innerHTML=message(intro)+(titles||message(empty+' Det viser ikke, at der ingen hændelser er.'))+(titles?message('Begrænset dækning. Navne kan være flertydige, og sprogudgaver kan gentage historier.'):'')+
        '<a class="gc-more" href="#marked/nyheder">Verdensnyheder · filtrér og se evt. oversættelse →</a>'
    }
    body.scrollTop=0
  }
  function update(){
    profile=countryProfile({country,lon,lat,world,status})
    tabs[1].querySelector('span').textContent=loaded?profile.measures.length:'…'
    tabs[2].querySelector('span').textContent=loaded?profile.stories.length:'…'
    render()
  }
  function click(e){
    const button=e.target.closest('button,a')
    if(!button)return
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
    const {gcPoint,gcWatch,gcTab,gcNews}=button.dataset
    if(gcNews!==undefined&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.button===0){
      const story=profile.stories[Number(gcNews)]
      if(story)queueNewsHeadline(story)
    }
    if(gcTab){tab=gcTab;root.classList.add('gc-browse');render()}
    if(gcPoint){close();window.focusMapPoint(gcPoint)}
    if(gcWatch&&toggleWatch(Number(gcWatch))){
      const on=watchlist().includes(Number(gcWatch))
      button.setAttribute('aria-pressed',String(on))
      button.textContent=on?'★':'☆'
    }
    if(button.hash&&!button.target&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.button===0)close()
  }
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
  return ()=>{disposed=true;clearInterval(ticker);root.removeEventListener('click',click)}
}
