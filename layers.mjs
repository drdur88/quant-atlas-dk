import {legacyNewsNotice,validReviewedLegacyHeadline} from './legacy-news-rights.mjs'
import {layerSourceURL} from './public-source-link.mjs?v=748'
import {mapScores} from './radar-data.mjs'
import {modeNow,placeTools} from './map-modes.mjs?v=800'
import {change,onDate} from './insights.mjs'
import {newsMapPoints} from './news-map.mjs?v=1'
const $=s=>document.querySelector(s)
const day=86400000
const fmt=(n,d=1)=>n.toLocaleString('da-DK',{maximumFractionDigits:d})
const when=d=>new Date(d).toLocaleDateString('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const blue='#78daff',gold='#ffd07e',mint='#72ffda',coral='#ffab99'
const specs={
 marked:['Børser','M3 21h18M5 18V10m5 8V10m4 8V10m5 8V10M2 7l10-5 10 5Z',[-17,29]],
 nyhedskort:['Nyhedskort','M4 4h16v16H4zM7 8h10M7 12h10M7 16h6',[-17,29],'Nyhedskort','Vælg en blå landemarkør, en grøn bymarkør eller et andet land på kortet.','Markørerne angiver gennemgåede udgiversteder, aldrig hændelsens koordinater. Brug stedsøgningen for at undersøge andre byer.'],
 skibsruter:['Skibsruter','M2 19q2 3 5 0 2 3 5 0 2 3 5 0 3 3 5 0M5 16l-2-5 9-3 9 3-2 5M6 9V5h12v4M12 5V2m0 7v7',[45,17],'Skibspassager','Antal passager på syv dage sammenlignet med ugen før.','Linjerne viser udvalgte, skematiske sejlruter. Punkterne tæller skibspassager i begge retninger. Samme skib kan indgå ved flere passager. PortWatch bygger på AIS-data og offentliggøres med forsinkelse.'],
 forsyning:['Forsyningskæder','M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M8 5l9 5',[97,20],'Havneimport','Estimeret import i ton over syv dage sammenlignet med ugen før.','IMF PortWatch estimerer losset gods fra skibsdata for udvalgte havne. Et fald kan skyldes sæson, efterspørgsel eller forsinkelser og dokumenterer ikke i sig selv en flaskehals.'],
 energi:['Energilagre','M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',[-96,38,1.65],'Energilagre','Lagerbeholdning i USA sammenlignet med ugen før.','EIA opgør olie i millioner tønder og naturgas i milliarder kubikfod. Punkterne repræsenterer rapporteringsområder. Landstal og delområder overlapper og må ikke lægges sammen.'],
 centralbanker:['Centralbanker','M2 8l10-5 10 5H2Zm3 3v6m14-6v6M2 20h20M12 11v6m-3-6h6',[-33,48],'Rentebeslutninger','Senest fundne beslutning fra hver centralbank.','Datoen er offentliggørelsesdagen. Renterne kan træde i kraft senere. Åbn banken for at læse den oprindelige meddelelse.'],
 afvigelser:['Afvigelser','M22 12a10 10 0 1 1-10-10m6 10a6 6 0 1 1-6-6m0 6L22 2',[-31,40],'Afvigelser','Den højeste score blandt områdets målinger. Vælg et sted for at se forklaringen.','Placeringerne er geografiske pejlemærker for måleområdet, markedet eller udgiveren. Kun aktive serier med mindst 25 observationer og en geografisk tilknytning indgår. En score på mindst 65 udløser en markering.'],
 geopolitik:['Geopolitik','M12 3 2 20h20ZM12 9v4m0 3v.2',[35,26],'Geopolitisk omtale · pause','Aktuel vurdering er sat på pause efter ændring af kildegrundlaget.','Kun gennemgået EIA-energiindhold indgår i det tidligere markedsnyhedsfeed. EIA alene kan ikke sammenlignes med det historiske udvalg. Manglende markører er ikke bevis for fravær af hændelser. Daterede historiske optællinger er bevaret i Georadar.']
}
const corridors=[
 [[4,52],[2,51],[0,50],[-6,49],[-11,44],[-11,36],[-6,35.94],[-3,36],[6,38],[10,37.5],[12,37],[16,34.4],[26,33],[32.3,31.4],[32.55,29.9],[34,27],[38.5,20],[43.35,12.79],[45,12],[53,13],[65,8],[79,5.5],[88,5.5],[95,6],[99,4],[103.7,1.2],[105,1.4],[109,9],[115,15],[119.83,24.7],[123,27],[123,31],[121.7,31.2]],
 [[55,25],[56.86,26.3],[60,24],[63,18],[70,10],[79,5.5]],
 [[-11,36],[-20,24],[-20,10],[-10,-2],[8,-18],[15,-33],[19,-36],[25,-36],[37,-33],[51,-26],[64,-14],[79,5.5]],
 [[-74,40.5],[-72,39],[-45,46],[-20,49],[-6,49]],
 [[-74,40.5],[-71,33],[-73.7,20],[-79.8,9.3],[-79.5,8.7],[-80,6],[-85,6],[-96,13],[-110,20],[-116,24],[-120,32],[-118.25,33.75]],
 [[-118.25,33.75],[-126,35],[-157,43],[175,43],[148,37],[140,34],[135,32],[130,30],[123,31]],
 [[-6,49],[1.5,51],[4,53],[7,54],[7,57],[10,58],[11.9,56.5],[12.85,55.5],[14,55]]
]
const centers={Europa:[18,51],Asien:[100,34],Mellemøsten:[47,28],Amerika:[-83,16],Afrika:[21,2],Oceanien:[148,-24]}
export function risks(items,now=Date.now()){
 const risk=/\b(wars?|warfare|conflict\w*|missiles?|airstrikes?|strikes? on|drones?|sanctions?|embargo\w*|blockade\w*|tariffs?|clashes|ceasefire|truce|invasion|military|troops?|attacks?|coup|tensions?|nuclear|hostages?|krig\w*|konflikt\w*|våbenhvile\w*|angreb\w*|sanktion\w*|toldkrig\w*|militær\w*)\b/i
 return Object.entries(centers).flatMap(([name,[lon,lat]])=>{
  const stories=items.filter(s=>s.region===name&&s.time<=now&&now-s.time<=3*day&&risk.test(s.title))
  return stories.length?[{id:name,name,lon,lat,stories,value:stories.length,date:stories[0].time}]:[]
 }).sort((a,b)=>b.value-a.value)
}
const bankNames={fed:'Fed',ecb:'ECB',boe:'Bank of England',rba:'RBA',boc:'Bank of Canada'}
const delta=a=>a.previous>0?(a.value/a.previous-1)*100:null
const sign=n=>n==null?'–':(n>0?'+':'')+fmt(n)
const diff=a=>a.unit==='%'?sign(a.value-a.previous)+' pp.':delta(a)==null?'–':sign(delta(a))+' %'
const source=k=>({oil:'EIA',gas:'EIA',euGas:'KYOS',ports:'IMF PortWatch',passages:'IMF PortWatch',banks:'Centralbanken',news:'Nyhedskilder'})[k]
export function layerPoints(data){
 const groups={afvigelser:'afvigelser',passages:'skibsruter',ports:'forsyning',oil:'energi',gas:'energi',euGas:'energi',banks:'centralbanker',news:'geopolitik'}
 return [...newsMapPoints(data).map(a=>({id:a.id,name:a.name+' · Nyhedskort',layer:'Nyhedskort',tags:a.code+' '+a.name,hash:'#marked/nyhedskort',choice:0})),...Object.entries(groups).flatMap(([k,layer])=>{
  const rows=k==='afvigelser'?mapScores(window.radarStatus):data?.[k]?.items||[]
  return (k==='news'?[]:rows).map(a=>({
   id:a.id,name:a.name,layer:specs[layer][0],tags:[a.id,a.country,bankNames[a.id],source(k),a.detail].filter(Boolean).join(' '),
   hash:'#marked/'+layer,choice:k==='euGas'?2:k==='gas'?1:0
  }))
 })]
}
export function layers(){
 const nav=$('#layers'),panel=$('#layerPanel'),list=$('#layerList'),legend=$('.earth-key'),original=legend.innerHTML
 let key='marked',map,cache,items=[],choice=0,selected='',error=false,activated=false
 const enabled=()=>key!=='marked'
 let timer=null
 const slider=$('#dayIndex'),play=$('#playDays')
 function stop(reset=true){
   clearInterval(timer);timer=null
   play.textContent='Afspil';play.setAttribute('aria-label','Afspil dage')
   if(reset)slider.value=7
 }
 slider.oninput=()=>{stop(false);render(cache)}
 play.onclick=()=>{
  if(timer)return stop(false)
  if(+slider.value>=6)slider.value=0
  play.textContent='Pause';play.setAttribute('aria-label','Sæt på pause')
  render(cache)
  timer=setInterval(()=>{
   slider.value=+slider.value+1;render(cache)
   if(+slider.value>=6)stop(false)
  },1400)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(false)})
 const switcher=document.createElement('select')
 switcher.id='mapLayers'
 switcher.setAttribute('aria-label','Skift kortlag')
 for(const [k,[name]] of Object.entries(specs))switcher.add(new Option(name,k))
 switcher.onchange=()=>{location.hash=switcher.value==='marked'?'#marked':'#marked/'+switcher.value}
 $('#globeBox').append(switcher)
 nav.innerHTML=Object.entries(specs).map(([k,[name,path]])=>'<a data-layer="'+k+'" href="#marked'+(k==='marked'?'':'/'+k)+'"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'+name+'</a>').join('')
 function activate(k,m,data){
  const next=Object.hasOwn(specs,k)?k:'marked',changed=next!==key
  key=next;map=m;cache=data
  if(changed){
    choice=0;selected='';list.scrollTop=0
    const [lon,lat,zoom]=specs[key][2]
    // An initial direct layer link may use its default view. Once the globe
    // has been entered, switching data layers never changes the current camera.
    map.setHome(lon,lat,zoom,{recenter:!activated})
  }
  activated=true
  $('#mapLayers').value=key
  for(const a of nav.children)if(a.dataset.layer===key)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')
  panel.hidden=!enabled();$('#exchangePanel').hidden=enabled()
  if(!enabled())legend.innerHTML=original
  else render(data)
 }
 const maritime=()=>key==='skibsruter'||key==='forsyning'
 const dataset=()=>({skibsruter:'passages',forsyning:'ports',energi:['oil','gas','euGas'][choice],centralbanker:'banks',geopolitik:'news'})[key]
 function render(data){
  if(!enabled())return
  cache=data
  if(key==='nyhedskort'){
    const all=newsMapPoints(data),old=list.scrollTop,focus=document.activeElement?.dataset.point
    items=all.filter(a=>!choice||(choice===1?a.newsPlace==='country':a.newsPlace==='city'))
    $('#layerTitle').textContent='Nyhedskort';$('#layerSummary').textContent=specs[key][4]
    $('#layerFilters').innerHTML=['Alle steder','Lande','Byer'].map((s,i)=>'<button data-choice="'+i+'" aria-pressed="'+(choice===i)+'">'+s+'</button>').join('')
    $('#timeStrip').hidden=true
    map.update(items)
    legend.innerHTML='<span class="atlasDot" style="--tone:#8fc9ff">Udgiverland</span><span class="atlasDot" style="--tone:#84f1d0">Lokal udgiverby</span>'
    $('#layerCount').textContent=items.length+' udgiversteder'
    list.innerHTML=items.map((a,i)=>'<button data-point="'+i+'" data-globe-id="'+esc(a.id)+'" aria-pressed="'+(selected===a.id)+'"><span>'+esc(a.name)+'<small>'+ (a.newsPlace==='city'?'Lokal udgiver':'National udgiver')+' · '+a.publisherCount+' udgiver'+(a.publisherCount===1?'':'e')+' · '+a.editions+' udgave'+(a.editions===1?'':'r')+'</small></span><strong style="color:'+a.color+'">'+(data?a.value:'—')+'<small>overskrifter</small></strong></button>').join('')||'<p class="venue-none">Ingen gennemgåede udgiversteder i dette udvalg.</p>'
    list.scrollTop=old;if(focus!=null)list.children[+focus]?.focus({preventScroll:true})
    $('#layerNote').textContent='Gemt udtræk · lokale og nationale kilder. Punkterne er udgiversteder, ikke hændelser. Manglende markør betyder ikke ingen nyheder.'
    return
  }
  if(key==='afvigelser'){
    const status=window.radarStatus
    const points=mapScores(status,['all','all','fast','slow'][choice])
    items=choice===1?points.filter(a=>a.rows[0].flag):points
    $('#layerTitle').textContent=specs[key][3]
    $('#layerSummary').textContent=specs[key][4]
    $('#layerFilters').innerHTML=['Alle steder','65+ point','Time og dag','Uge og længere'].map((s,i)=>'<button data-choice="'+i+'" aria-pressed="'+(choice===i)+'">'+s+'</button>').join('')
    $('#timeStrip').hidden=true
    map.update(items)
    legend.innerHTML='<span class="atlasDot" style="--tone:#ffaf89">65+ point</span><span class="atlasDot" style="--tone:#81e4fa">Under 65</span>'
    $('#layerCount').textContent=items.length+' steder'
    list.innerHTML=items.map((a,i)=>'<button data-point="'+i+'" data-globe-id="'+a.id+'" aria-pressed="'+(selected===a.id)+'"><span>'+a.name+'<small>'+esc(a.rows[0].label)+' · '+a.rows[0].quality.frequency+' · '+when(a.date)+'</small></span><strong style="color:'+a.color+'">'+fmt(a.value)+' / 100</strong></button>').join('')||'<p class="venue-none">'+(!status?'Ingen målinger indlæst endnu.':choice===1?'Ingen steder over grænsen.':'Ingen brugbare målinger.')+'</p>'
    $('#layerNote').innerHTML='<a href="#radar/afvigelser" style="color:var(--mint)">Se alle målinger i Radar →</a> · Stederne er omtrentlige.'
    return
  }
  const k=dataset(),d=data?.[k],bank=k==='banks',geo=k==='news',sea=maritime(),eu=k==='euGas'
  const [, , ,title,summary]=specs[key]
  $('#layerTitle').textContent=title
  $('#layerSummary').textContent=eu?'Gaslagrenes fyldningsgrad i Europa. Ændring i procentpoint siden sidste uge.':summary
  const controls=sea?['Alle','Fald','Stigning']:key==='energi'?['Olie · USA','Gas · USA','Gas · Europa']:[]
  $('#layerFilters').innerHTML=controls.map((s,i)=>'<button data-choice="'+i+'" aria-pressed="'+(choice===i)+'">'+s+'</button>').join('')
  let all=d?.items||[]
  const intel=modeNow()==='intel'
  const timed=sea&&intel&&all.length>0
  $('#timeStrip').hidden=!timed
  if(timed){
   const end=Math.max(...all.map(a=>Date.parse(a.date)))
   const index=+slider.value
   const date=new Date(end-(6-index)*day).toISOString().slice(0,10)
   slider.setAttribute('aria-valuetext',$('#timeLabel').textContent=index===7?'Hele ugen':when(date))
   if(index!==7){
    all=all.map(a=>onDate(a,date)).filter(Boolean)
    $('#layerSummary').textContent=(k==='ports'?'Import i ton':'Antal passager')+' den '+when(date)+' sammenlignet med samme ugedag ugen før.'
   }
  }
  if(geo){all=[];$('#layerSummary').textContent=legacyNewsNotice}
  if(sea)all=all.filter(a=>!choice||(choice===1?a.value<a.previous:a.value>a.previous)).sort((a,b)=>b.value-a.value)
  if(bank)all=[...all].sort((a,b)=>b.date.localeCompare(a.date))
  if(intel&&!bank&&!geo)all=[...all].sort((a,b)=>(Math.abs(change(b)??0)-Math.abs(change(a)??0)))
  items=all.map(a=>({...a,color:geo?coral:bank?blue:a.value<a.previous?gold:a.value>a.previous?mint:'#c4d2e0',city:bank?bankNames[a.id]||a.name:geo?a.name+' · '+a.value:key==='energi'?a.country||a.name.split(' · ').at(-1).replace('USA uden strategisk reserve','USA ekskl. reserve').replace('48 sammenhængende stater','USA · 48 stater'):a.name}))
  map.update(items,k==='passages'?corridors:[])
  const dots=geo?[[coral,'Regional omtale']]:bank?[[blue,'Rentebeslutning']]:[[mint,'Stigning'],[gold,'Fald'],['#c4d2e0','Uændret']]
  legend.innerHTML=dots.map(([c,t])=>'<span class="atlasDot" style="--tone:'+c+'">'+t+'</span>').join('')+(k==='passages'?'<b class="routeKey">Ruteforløb</b>':'')
  $('#layerCount').textContent=items.length+' '+(geo?'regioner med vurdering (pause)':bank?'banker':k==='ports'?'havne':k==='passages'?'punkter':'områder')
  const old=list.scrollTop,focus=document.activeElement?.dataset.point
  list.innerHTML=items.map((a,i)=>{
   const label=bank?a.detail:geo?a.stories[0].title:when(a.date)
   const metric=bank?when(a.date):geo?a.value+(a.value===1?' artikel':' artikler'):fmt(a.value,sea?0:2)+' '+esc(k==='passages'&&a.value===1?'passage':a.unit)
   return '<button data-point="'+i+'" data-globe-id="'+esc(a.id)+'" aria-pressed="'+(selected===a.id)+'"><span>'+esc(bank?a.city:a.name)+'<small class="bankTitle">'+esc(label)+(a.cached?' · Tidligere gemt':'')+'</small></span><strong style="color:'+a.color+'">'+metric+(geo||bank?'':'<small style="color:inherit">'+diff(a)+'</small>')+'</strong></button>'
  }).join('')||'<p class="venue-none">'+(geo?'Geopolitisk omtale er sat på pause: tidligere kildesæt kan ikke sammenlignes med EIA alene.':!data&&!error?'Henter observationer…':!d?.success?'Ingen gemte observationer endnu. Prøv Opdatér igen senere.':geo?'Ingen regionale omtaler matcher de seneste 72 timer.':'Ingen observationer i dette udvalg.')+'</p>'
  if(!items.length&&data&&d?.success){
   if(geo)list.insertAdjacentHTML('beforeend','<a class="mapReset" href="#marked/nyheder">Åbn verdensnyheder</a>')
   else if(sea&&choice)list.insertAdjacentHTML('beforeend','<button class="mapReset" data-all>Vis alle</button>')
  }
  list.scrollTop=old
  if(focus!=null)list.children[+focus]?.focus({preventScroll:true})
  $('#layerNote').textContent=source(k)+(d?.success?' · '+(d.attempted>d.success||d.due+3600000<Date.now()?'Sidst gemt ':'Hentet ')+when(d.success)+' kl. '+new Date(d.success).toLocaleTimeString('da-DK',{timeZone:'Europe/Copenhagen',hour:'2-digit',minute:'2-digit'}):'')+(k==='passages'?' · Forsinkede tal. Lysene viser skematiske ruter, ikke skibspositioner eller sejlretninger.':'')
 }
 $('#layerFilters').onclick=e=>{
  if(e.target.dataset.choice==null)return
  choice=+e.target.dataset.choice;list.scrollTop=0;selected=''
  if(key==='energi')map.setHome(...(choice===2?[12,50,2.1]:specs[key][2]))
  else map.holdView()
  render(cache);$('#layerFilters').children[choice].focus({preventScroll:true})
 }
 function open(id,move=true){
  const a=items.find(a=>a.id===id);if(!a)return
  if(key==='nyhedskort'){
    stop(false);selected=id;map.focus(a,move)
    for(const b of list.children)b.setAttribute('aria-pressed',String(items[b.dataset.point]?.id===id))
    map.inspect(a);return
  }
  const k=dataset()
  stop(false);selected=id;map.focus(a,move)
  for(const b of list.children)b.setAttribute('aria-pressed',String(items[b.dataset.point]?.id===id))
  let html='<h2 id="modalTitle">'+esc(a.name)+'</h2>'
  if(a.rows){
    html+='<p>'+specs[key][5]+'</p>'+a.rows.map(r=>'<a class="layer-story" href="#radar/afvigelser/'+r.id+'"><small>'+when(r.time)+' · '+r.quality.frequency+' · '+fmt(r.score)+' / 100</small>'+esc(r.label)+' →</a>').join('')
  }else if(a.stories){
   html+='<p>'+specs[key][4]+' '+specs[key][5]+'</p>'+a.stories.filter(validReviewedLegacyHeadline).map(s=>'<a class="layer-story" target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'"><small>'+esc(s.source)+' · '+new Date(s.time).toLocaleString('da-DK',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Copenhagen'})+' dansk tid</small>'+esc(s.title)+'</a>').join('')
  }else{
   html+='<p class="sub">'+source(k)+' · '+when(a.date)+(a.cached?' · Tidligere gemt':'')+'</p>'
   if(k==='banks')html+='<h3>'+esc(a.title)+'</h3><p>'+esc(a.detail)+'</p>'
   else{
    const sea=maritime(),unit=' '+esc(a.unit)
    html+='<h3>'+fmt(a.value,sea?0:2)+unit+'</h3>'
    if(sea){
     const max=Math.max(1,...a.points)
     html+='<div class="layer-chart">'+a.points.map((n,i)=>'<i title="'+when(Date.parse(a.periodEnd||a.date)-(13-i)*day)+' · '+fmt(n,0)+unit+'" style="height:'+100*n/max+'%"></i>').join('')+'</div><div class="mFoot"><span>'+when(Date.parse(a.periodEnd||a.date)-13*day)+'</span><span>'+when(a.periodEnd||a.date)+'</span></div>'
    }
    html+='<dl><div><dt>'+(a.periodEnd?'Valgt dag':sea?'Seneste syv dage':'Beholdning')+'</dt><dd>'+fmt(a.value,sea?0:2)+unit+'</dd></div><div><dt>'+(a.periodEnd?'Samme ugedag ugen før':'Ugen før')+'</dt><dd>'+fmt(a.previous,sea?0:2)+unit+'</dd></div><div><dt>Ændring</dt><dd>'+diff(a)+'</dd></div></dl>'
   }
   const url=layerSourceURL(k,a.id,a.url)
   html+='<p>'+(k==='euGas'?'Fyldningsgrad pr. land. Ændringen vises i procentpoint i forhold til ugen før.':specs[key][5])+'</p>'+(url?'<div class="detailbuttons"><a class="primary" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+(k==='banks'?'Læs beslutningen':'Se hos '+source(k))+'</a></div>':'<p class="sub">Kildelinket kunne ikke valideres.</p>')
  }
  if(['passages','ports','oil','gas','euGas'].includes(k))
    html+='<div class="detailbuttons"><a class="primary" href="#radar/netvaerk/'+encodeURIComponent(id)+'">Simulér et scenarie →</a></div>'
  if(a.rows)html+='<button class="outlined" data-open-tool="xai" data-series="'+a.rows[0].id+'">Forklar den højeste score på globussen</button>'
  if(a.stories)html+='<button class="outlined" data-open-tool="radar" data-series="'+esc(a.id)+'">Undersøg afvigelser i omtalen</button>'
  if(k==='passages'&&['chokepoint1','chokepoint2','chokepoint4','chokepoint10'].includes(id))html+='<button class="outlined" data-open-tool="scenario" data-series="'+esc(id)+'">Vis omvejen på globussen</button>'
  show(html)
  placeTools(a,({passages:"passage",ports:"port",banks:"bank",news:"region"})[k]||"area")
 }
 list.onclick=e=>{if(e.target.closest('[data-all]'))return $('#layerFilters').children[0].click();const b=e.target.closest('[data-point]');if(b)open(items[b.dataset.point].id)}
 $('#layerHelp').onclick=()=>show('<h2 id="modalTitle">'+specs[key][3]+'</h2><p>'+$('#layerSummary').textContent+'</p><p>'+(dataset()==='euGas'?'Markørerne viser landenes samlede fyldningsgrad.':specs[key][5])+'</p><p>Vælg et punkt på kortet eller i listen for at se datoer og kilder. Træk for at dreje globussen, eller brug piletasterne.</p>')
 window.addEventListener('atlas:measurements',()=>{if(key==='afvigelser'&&!$('#market').hidden)render(cache)})
 return {activate,render,enabled,open,stop,reveal(id,index){
   stop()
   choice=index
   if(key==='energi')map.setHome(...(choice===2?[12,50,2.1]:specs[key][2]))
   render(cache);open(id)
   const row=list.querySelector('[aria-pressed=true]')
   if(row)list.scrollTop=row.offsetTop-list.offsetTop
  },failed(){error=true;render(cache)}}
}
