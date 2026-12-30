import {reviewedLegacyNews,legacyNewsNotice} from './legacy-news-rights.mjs'
import {paintGlobalNews} from './global-news-ui.mjs?v=7'
import {setupStudio} from './geo-studio.mjs?v=800'
import {mountPlaces} from './globe-places.mjs?v=800'
import {mountCountry} from './globe-country.mjs?v=800'
import {setupModes,modeNow,highlights,placeTools} from './map-modes.mjs?v=800'
import {exchanges,session} from './world-exchanges.mjs'
import {earth} from './earth.mjs?v=811'
import {showSourceStatus} from './source-status.mjs?v=751'
import {layers,layerPoints,risks} from './layers.mjs?v=800'
const atlas=layers()
const $=s=>document.querySelector(s)
const dk='Europe/Copenhagen',minute=60000
const format=(time,opts,zone=dk)=>new Date(time).toLocaleString('da-DK',{timeZone:zone,...opts})
const clock=(t,z=dk)=>format(t,{hour:'2-digit',minute:'2-digit'},z).replace('.',':')
const date=(t,z=dk)=>format(t,{day:'numeric',month:'short'},z)
const stamp=t=>date(t)+' '+clock(t)
const num=v=>Number.isFinite(v)?v.toLocaleString('da-DK',{maximumFractionDigits:4}):'–'
const external=(url,label)=>`<a class="primary" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${label} ↗</a>`
const nameState={open:'Åben',break:'Pause',closed:'Lukket'}
const action={open:'Åbner',close:'Lukker',break:'Pause'}
const regionCenter={Europa:[14,53],Amerika:[-83,18],Asien:[111,28],Afrika:[20,4],Oceanien:[160,-25],Mellemøsten:[49,24]}
const marketNames={XNYS:'NYSE',XNAS:'Nasdaq',XTSE:'TSX',XMEX:'BMV',BVMF:'B3',XJSE:'JSE',XBOM:'BSE',XSHG:'SSE',XTKS:'JPX',XSES:'SGX',XKRX:'KRX',XASX:'ASX',XNZE:'NZX',XLON:'LSE',XETR:'Xetra',XHKG:'HKEX',XSAU:'Tadawul',XDFM:'DFM',XSWX:'SIX',XPAR:'Euronext'}
const flags={XCSE:'🇩🇰',XSTO:'🇸🇪',XHEL:'🇫🇮',XOSL:'🇳🇴',XLON:'🇬🇧',XETR:'🇩🇪',XPAR:'🇫🇷',XSWX:'🇨🇭',XNYS:'🇺🇸',XNAS:'🇺🇸',XTSE:'🇨🇦',XMEX:'🇲🇽',BVMF:'🇧🇷',XJSE:'🇿🇦',XSAU:'🇸🇦',XDFM:'🇦🇪',XBOM:'🇮🇳',XSES:'🇸🇬',XSHG:'🇨🇳',XHKG:'🇭🇰',XTKS:'🇯🇵',XKRX:'🇰🇷',XASX:'🇦🇺',XNZE:'🇳🇿'}
let active=false,pageKey='',marketState='all',venues=[],map,data=null,pending=false,lastRead=0,topic='Alle',group='Alle',limit=18
const region=$('#venueRegion'),rows=$('#venueRows')
for(const k of Object.keys(regionCenter))region.add(new Option(k,k))
const globe=$('#globeBox')
$('.earth-controls').insertAdjacentHTML('afterbegin','<button id="pointSearch" aria-label="Søg på globussen" title="Søg på globussen" aria-expanded="false" aria-controls="mapSearch"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>')
const normalize=s=>s.toLocaleLowerCase('da').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ø','o').replaceAll('æ','ae')
const list=$('#geoList'),listToggle=$('#togglePlaces')
let selection,disposeCountry,visit,studio
const countryPanel=$('#globeCountry')
function closeCountry(){
 selection=null
 disposeCountry?.()
 disposeCountry=null
 countryPanel.hidden=true
 countryPanel.replaceChildren()
 map?.outline('')
}
// The list, inspector and analysis tools share panel space. Switching panels
// must not discard the selected place, news scope or scroll position.
function showList(open){
 if(open)studio?.close()
 list.hidden=!open
 countryPanel.hidden=open||!selection||!$('#geoStation').hidden
 listToggle.setAttribute('aria-expanded',String(open))
 listToggle.querySelector('span').textContent=open?'Skjul liste':atlas.enabled()?'Vis liste':'Børsur'
}
function countryInfo(place){
 closeCountry()
 if(!place)return
 studio?.close()
 showList(false)
 selection=place
 map.outline(place.country,place)
 countryPanel.hidden=false
 disposeCountry=mountCountry(countryPanel,{
   ...place,initialNews:location.hash==='#marked/nyhedskort',world:data,status:window.radarStatus,close:()=>{
     const restore=countryPanel.contains(document.activeElement)
     closeCountry()
     if(restore)$('#earth').focus({preventScroll:true})
   },
   zoom:()=>{map.fly({...place,zoom:Math.min(96,Math.max(map.view.zoom*2,4))})}
 })
 // A keyboard search or L on the canvas leads directly to the selected
 // country's named heading, not back to an unchanged canvas announcement.
 if(document.activeElement===$('#earth'))countryPanel.querySelector('#gcTitle')?.focus({preventScroll:true})
}
$('#pointSearch').removeAttribute('aria-expanded')
$('#pointSearch').removeAttribute('aria-controls')
$('#pointSearch').setAttribute('aria-haspopup','dialog')
$('#pointSearch').onclick=()=>$('#openPlaces').click()
listToggle.onclick=()=>showList(list.hidden)
$('#geoDismiss').onclick=()=>{showList(false);listToggle.focus()}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.defaultPrevented||!active||pageKey!=='overblik'||document.querySelector('dialog[open]'))return
 if(!countryPanel.hidden){closeCountry();e.preventDefault();$('#earth').focus({preventScroll:true})}
 else if(!list.hidden){showList(false);e.preventDefault();listToggle.focus()}
})
globe.addEventListener('pointerdown',e=>{if(e.target.id==='earth')showList(false)})
window.mapPoints=()=>[
 ...exchanges.map(a=>({id:a.id,name:a.city+' · '+(marketNames[a.id]||a.id),layer:'Børser',tags:[a.id,a.name,a.region,a.zone].join(' '),hash:'#marked'})),
 ...layerPoints(data)
]
window.radarWorld=async(force=false)=>{if(force||!data||Date.now()-lastRead>minute)await read();return data}
window.loadMapIndex=async()=>{if(!data)await read().catch(()=>{});return window.mapPoints()}
window.focusMapPoint=async id=>{
 const hit=window.mapPoints().find(p=>p.id===id)||(!data&&(await window.loadMapIndex()).find(p=>p.id===id))
 if(!hit)return false
 studio?.close();closeCountry()
 if(location.hash!==hit.hash){
  await new Promise(done=>{window.addEventListener('hashchange',done,{once:true});location.hash=hit.hash})
 }
 if(!active||pageKey!=='overblik'||document.querySelector('dialog[open]'))return false
 $('#earth').focus({preventScroll:true})
 if(hit.hash==='#marked'){
  region.value='';$('#venueSwitch [data-status=all]').click()
  const b=rows.querySelector('[data-venue="'+id+'"]')
  if(b)rows.scrollTop=b.offsetTop-rows.offsetTop
  showVenue(id)
 }else atlas.reveal(id,hit.choice)
 return true
}
$('#newsTools').insertAdjacentHTML('afterend','<div id="newsStatus" class="world-status" hidden><span role="status"></span><button hidden class="worldClear">Nulstil filtre</button></div>')
$('#rawTools').firstElementChild.remove()
$('#rawTools').insertAdjacentHTML('afterbegin','<input id="rawQuery" type="search" aria-label="Søg efter råvare, symbol eller børs" placeholder="Søg efter råvare, symbol eller børs…"><select aria-label="Sortér råvarer" id="rawSort"><option value="">Standardrækkefølge</option><option value="name">Navn A–Å</option><option value="volume">Flest kontrakter</option></select>')
$('#rawTools').insertAdjacentHTML('afterend','<div id="rawStatus" class="world-status" hidden><span role="status"></span><button hidden class="worldClear">Nulstil filtre</button></div>')
function summary(id,visible,filtered,count,total,feed){
 const box=$(id);box.hidden=!visible
 box.children[0].textContent=count+' af '+total+(id==='#rawStatus'?' råvarer':' nyheder')+(feed.success?' · '+(stale(feed)?'Senest gemt ':'Hentet ')+stamp(feed.success)+' dansk tid':'')
 box.children[1].hidden=!filtered
}
$('#newsStatus button').onclick=()=>{topic='Alle';limit=18;$('#newsQuery').value=$('#newsSource').value=$('#newsRegion').value='';paintNews();$('#newsQuery').focus()}
$('#rawStatus button').onclick=()=>{group='Alle';$('#rawQuery').value=$('#rawSort').value='';paintRaw();$('#rawQuery').focus()}
$('#rawQuery').oninput=$('#rawSort').onchange=()=>paintRaw()

function nextChange(a){
 const when=date(a.next)===date(Date.now())?'':date(a.next)===date(Date.now()+86400000)?'i morgen ':date(a.next)+' '
 return action[a.nextType]+' '+when+clock(a.next)
}
function showVenue(id,grouped=false){
 const target=venues.find(a=>a.id===id)
 if(!target)return
 map.focus(target,!grouped)
 const chosen=grouped?venues.filter(a=>a.city===target.city):[target]
 show(`<h2 id="modalTitle">${target.city}</h2>${chosen.map(a=>`<h3>${a.name} · ${a.id}</h3>
 <p class="venue-detail">${nameState[a.state]}${a.holiday?' · Børshelligdag':''} · ${nextChange(a)} dansk tid</p>
 <dl><div><dt>Lokalt nu</dt><dd>${date(Date.now(),a.zone)} ${clock(Date.now(),a.zone)}</dd></div><div><dt>Handelstid lokalt</dt><dd>${a.hours}</dd></div><div><dt>Næste skift lokalt</dt><dd>${date(a.next,a.zone)} ${clock(a.next,a.zone)}</dd></div><div><dt>Tidszone</dt><dd>${a.zone}</dd></div></dl>
 <div class="detailbuttons">${external(a.url,'Børsens hjemmeside')}</div>`).join('')}
 <div class="exploreVenue">${['XCSE','XSTO','XHEL','XOSL'].includes(target.id)?'<a href="#samlinger/4">Nordiske markeder</a>':'<a href="#samlinger/1">Ordrebøger</a>'}<a href="#viden/likviditet">Likviditet</a><a href="#marked/signaler">Kurser og signaler</a></div>
 <p class="sub">${target.estimated?'Estimeret ud fra de sædvanlige åbningstider. ':''}Planlagt aktiehandel. Gældende åbningstider kan afvige ved ekstraordinære lukninger.</p>`)
 placeTools(target,"exchange")
}
function clockBoard(){
 if(!active||pageKey!=='overblik'||atlas.enabled())return
 const now=Date.now()
 venues=exchanges.map(a=>({...a,...session(a,now)}))
 const order={open:0,break:1,closed:2}
 venues.sort((a,b)=>order[a.state]-order[b.state]||a.next-b.next)
 const subset=venues.filter(a=>!region.value||a.region===region.value)
 const filtered=subset.filter(a=>marketState==='all'||a.state==='open')
 const n=subset.filter(a=>a.state==='open').length
 $('#openCount').textContent=n+' af '+subset.length+' åbne'
 const prev=document.activeElement?.dataset.venue
 const top=rows.scrollTop
 rows.innerHTML=filtered.map(a=>`<button class="venue-row" data-venue="${a.id}" title="${a.name}">
    <span class="country-flag" aria-hidden="true">${Array.from(flags[a.id]||'',c=>String.fromCharCode(c.codePointAt(0)-127397)).join('')}</span>
    <span class="venue-city">${a.city}<small>${marketNames[a.id]||a.id} · ${clock(now,a.zone)} lokalt</small></span>
    <span class="venue-state ${a.state}">${nameState[a.state]}${a.estimated?'*':''}<small>${nextChange(a)}</small></span><span class="venue-chevron">›</span></button>`).join('')||'<p class="venue-none">Ingen åbne børser i dette udvalg. <button class="mapReset" data-all>Vis alle åbningstider</button></p>'
 rows.scrollTop=top
 if(prev)rows.querySelector('[data-venue="'+prev+'"]')?.focus({preventScroll:true})
 map.update(filtered)
}
rows.onclick=e=>{if(e.target.closest('[data-all]'))return $('#venueSwitch [data-status=all]').click();const b=e.target.closest('[data-venue]');if(b)showVenue(b.dataset.venue)}
$('#venueSwitch').onclick=e=>{
 if(!e.target.dataset.status)return
 marketState=e.target.dataset.status
 for(const b of $('#venueSwitch').children)b.setAttribute('aria-pressed',String(marketState===b.dataset.status))
 rows.scrollTop=0;map.holdView();clockBoard()
}
region.onchange=()=>{rows.scrollTop=0;map.setHome(...(regionCenter[region.value]||[-17,29]));clockBoard()}
$('#venueHelp').onclick=()=>show(`<h2 id="modalTitle">Børsur og globus</h2><p>Træk i globussen, eller brug piletasterne. Klik på et punkt for at se åbningstider og børsens eget link. New York har to børser på samme punkt.</p>
<h3>Planlagte åbningstider</h3><p>Uret følger ordinær aktiehandel, lokale tidszoner, sommertid, planlagte pauser og særlige lukkedage. Åbning og lukning vises i dansk tid. Før- og eftermarked samt uventede handelsstop er ikke med.</p>
<p>Kalenderen dækker 2026 og for de fleste børser også 2027. For Dubai, Mumbai, Singapore og Shanghai slutter den i 2026. En stjerne markerer et skøn uden for kalenderen.</p>
<p>Kort fra Natural Earth. Børstider bygger på exchange_calendars og børsernes egne kalendere. <a class="lab-jump" href="./globe-licenses.txt" target="_blank" rel="noopener">Kortlicenser ↗</a></p>`)
function tabs(id,options,selected){
 const control=$(id)
 if(control.children.length){for(const b of control.children)b.setAttribute('aria-pressed',String(b.dataset.filter===selected));return}
 control.innerHTML=options.map(k=>`<button aria-pressed="${selected===k}" data-filter="${k}">${k}</button>`).join('')
}
function updateSelect(id,values,placeholder){
 const control=$(id),prev=control.value
 control.replaceChildren(new Option(placeholder,''),...[...new Set(values)].sort((a,b)=>a.localeCompare(b,'da')).map(k=>new Option(k,k)))
 if(values.includes(prev))control.value=prev
}
function age(t){
 const diff=Math.max(0,Math.floor((Date.now()-t)/minute))
 if(diff<60)return diff===0?'Nu':diff+' min.'
 if(diff<1440)return Math.floor(diff/60)+' t.'
 return date(t)
}
const stale=s=>!s.success||s.attempted>s.success||s.due+3600000<Date.now()
function paintNews(){
 if(!data)return
 const {news}=data,full=pageKey==='nyheder',q=full?normalize($('#newsQuery').value.trim()):''
 $('#worldNews .w-heading h2').textContent=full?'Verdensnyheder':'Energinyt · EIA'
 const items=news.items.filter(a=>(topic==='Alle'||a.topic===topic)&&(!full||((!$('#newsRegion').value||a.region===$('#newsRegion').value)&&(!$('#newsSource').value||a.source===$('#newsSource').value)&&normalize(a.title+' '+a.source).includes(q))))
 summary('#newsStatus',full,topic!=='Alle'||q||$('#newsRegion').value||$('#newsSource').value,items.length,news.items.length,news)
 const count=full?limit:7
 tabs('#newsTabs',['Alle','Geopolitik','Økonomi','Handel','Energi','Verden'],topic)
 $('#newsList').innerHTML=items.slice(0,count).map(a=>`<a class="story" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">
   <div class="story-head"><span class="news-topic" data-topic="${esc(a.topic)}">${esc(a.topic)}</span><span>${esc(a.source)}${full?' · '+esc(a.region):''}</span><time title="${stamp(a.time)} dansk tid">${full?stamp(a.time):age(a.time)}</time></div>
   <div class="story-title"><span lang="${a.lang==='da'?'da':'en'}">${esc(a.title)}</span><span aria-hidden="true">↗</span></div></a>`).join('')||
   '<div class="w-empty">'+(news.items.length?'Ingen nyheder matcher dit valg.':'Ingen tilgængelige overskrifter lige nu.')+'</div>'
 $('#newsMore').hidden=!full||items.length<=count
 $('#newsNote').textContent=(news.success?(stale(news)?'Senest gemt ':'Hentet ')+stamp(news.success)+' · ':'')+legacyNewsNotice+' Overskrifter på originalsproget.'
}
function bars(points){
 const p=points.slice(-22),max=Math.max(...p.map(x=>x[1]),1)
 return `<svg viewBox="0 0 105 34" class="w-bars" aria-hidden="true">${p.map((a,i)=>{
   const h=Math.max(1,32*a[1]/max),dx=105/p.length
   return `<rect x="${i*dx}" y="${33-h}" width="${dx*.7}" height="${h}" rx=".9" fill="${i===p.length-1?'#008e78':'#8bc7be'}"/>`
 }).join('')}</svg>`
}
const recent=a=>a.latest&&a.latest.time>=a.points.at(-1)[0]?a.latest:null
function selectedRaw(){
 const full=pageKey==='raavarer',q=full?normalize($('#rawQuery').value.trim()):''
 const items=data.volumes.items.filter(a=>(group==='Alle'||a.group===group)&&normalize([a.name,a.venue,a.symbol,a.group].join(' ')).includes(q))
 const vol=a=>recent(a)?.volume??a.points.at(-1)[1]
 if(full&&$('#rawSort').value==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'da'))
 if(full&&$('#rawSort').value==='volume')items.sort((a,b)=>vol(b)-vol(a))
 return items
}
function paintRaw(){
 if(!data)return
 const {volumes}=data,full=pageKey==='raavarer',items=selectedRaw()
 tabs('#rawTabs',['Alle','Energi','Metaller','Landbrug'],group)
 summary('#rawStatus',full,group!=='Alle'||$('#rawQuery').value||$('#rawSort').value,items.length,volumes.items.length,volumes)
 $('#rawExport').disabled=!items.length
 $('#rawList').innerHTML=items.length?`<div class="raw-row raw-label"><span>Råvare</span><span class="v-trace">Daglig volumen</span>${full?'<span class="v-session">Afsluttet dag</span><span class="v-price">Pris</span>':''}<span>Kontrakter</span><span></span></div>`+items.map(a=>{
  const daily=a.points.at(-1),latest=recent(a)
  return `<button class="raw-row" data-raw="${esc(a.id)}"><span>${esc(a.name)}<small>${esc(a.venue)} · ${esc(a.symbol)}</small></span><span class="v-trace">${bars(a.points)}</span>${full?`<span class="v-session">${num(daily[1])}<small>${date(daily[0],'UTC')}</small></span><span class="v-price">${num(latest?latest.price:a.price)}<small>${esc(a.priceUnit)}</small></span>`:''}<span>${num(latest?latest.volume:daily[1])}<small>${latest?stamp(latest.time):date(daily[0],'UTC')+' · dag'}</small></span><span class="raw-chevron">›</span></button>`
 }).join(''):'<div class="w-empty">Ingen handelsmængder tilgængelige for dette udvalg.</div>'
 $('#rawNote').textContent=(volumes.success?(stale(volumes)?'Senest gemt ':'Hentet ')+stamp(volumes.success)+' · ':'')+'Yahoo Finance. Antal futureskontrakter i den viste serie. Tal med klokkeslæt er forsinkede øjebliksbilleder. Søjlerne viser afsluttede handelsdage.'
}
function rawDetails(a){
 const latest=recent(a),last=a.points.at(-1),v=latest||{volume:last[1],price:a.price}
 show(`<h2 id="modalTitle">${esc(a.name)} · ${esc(a.symbol)}</h2><p class="sub">${esc(a.venue)} · ${esc(a.group)} · Yahoo Finance</p>
 <div class="signalHead"><div class="bigPrice">${num(v.volume)} <span class="unitText">kontrakter</span></div></div>
 <p class="sub">${latest?'Forsinket tal · '+stamp(latest.time)+' dansk tid':'Afsluttet handelsdag · '+date(last[0],'UTC')}</p>
 <h3>Daglig handelsvolumen</h3><div class="mPlot">${chart(a.points,true)}<div class="mFoot"><span>${date(a.points[0][0],'UTC')}</span><span>${date(last[0],'UTC')}</span></div></div>
 <dl><div><dt>Pris</dt><dd>${num(v.price)} ${esc(a.priceUnit)}</dd></div><div><dt>Seneste hele dag · ${date(last[0],'UTC')}</dt><dd>${num(last[1])} kontrakter</dd></div>
 <div><dt>Gennemsnit · ${a.points.length} dage</dt><dd>${num(Math.round(a.points.reduce((s,p)=>s+p[1],0)/a.points.length))} kontrakter</dd></div></dl>
 <p>Hver kontrakt har sin egen størrelse. Volumen viser, hvor mange kontrakter der blev handlet i den valgte futureserie. Det er hverken fysisk leveret mængde eller samlet handel for alle udløb. Skift mellem udløb kan give store spring.</p>
 <div class="detailbuttons">${external(a.url,'Se hos Yahoo Finance')}</div>`)
}
$('#rawList').onclick=e=>{const b=e.target.closest('[data-raw]');if(b)rawDetails(data.volumes.items.find(a=>a.id===b.dataset.raw))}
$('#rawTabs').onclick=e=>{if(e.target.dataset.filter){group=e.target.dataset.filter;paintRaw()}}
$('#newsTabs').onclick=e=>{if(e.target.dataset.filter){topic=e.target.dataset.filter;limit=18;paintNews()}}
for(const id of ['#newsRegion','#newsSource','#newsQuery'])$(id).oninput=()=>{limit=18;paintNews()}
$('#newsMore').onclick=()=>{limit+=18;paintNews()}
$('#rawExport').disabled=true
$('#rawExport').onclick=()=>{
 const records=selectedRaw().flatMap(a=>[...a.points.map(([t,v])=>[a.name,a.symbol,a.venue,new Date(t).toISOString().slice(0,10),'dag',v]),...(a.latest?[[a.name,a.symbol,a.venue,new Date(a.latest.time).toISOString(),'forsinket',a.latest.volume]]:[])])
 const csv=['Råvare;Serie;Børs;Dato_UTC;Type;Kontrakter',...records.map(r=>r.join(';'))].join('\r\n')
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));link.download='QuantAtlas-raavarevolumen.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function paint(){
 if(!data)return
 updateSelect('#newsRegion',data.news.items.map(a=>a.region),'Alle regioner')
 updateSelect('#newsSource',data.news.items.map(a=>a.source),'Alle kilder')
 paintGlobalNews(data,pageKey==='nyheder');paintNews();paintRaw()
 if(active&&pageKey==='overblik'){atlas.render(data);highlights(data,risks)}
}
let request
function read(){
 if(!request)request=loadWorld().finally(()=>{request=null})
 return request
}
async function loadWorld(){
 const resp=await fetch('./world.json',{cache:'no-store',signal:AbortSignal.timeout(20000)})
 if(!resp.ok)throw Error()
 data=await resp.json();data.news=reviewedLegacyNews(data.news);lastRead=Date.now();paint()
}
async function reload(manual=false){
 if(pending||!active||document.hidden||pageKey==='signaler'||pageKey==='kildestatus')return
 pending=true;$('#worldRefresh').disabled=true;$('#worldRefresh').setAttribute('aria-busy','true')
 try{
  await read()
  if(manual)toast('Seneste publicerede data indlæst')
 }catch{
   if(!data){atlas.failed();$('#newsList').textContent=$('#rawList').textContent='Kunne ikke hente data. Prøv Opdatér igen.'}
   if(manual)toast('Kunne ikke gennemføre opdateringen')
 }finally{pending=false;$('#worldRefresh').disabled=false;$('#worldRefresh').removeAttribute('aria-busy')}
}
$('#worldRefresh').onclick=()=>{reload(true);window.refreshPulse?.()}
window.switchWorld=(on,section)=>{
 studio?.close();showList(false);active=on
 atlas.stop();if(!active){map?.close();return}
 pageKey=['nyheder','raavarer','signaler','kildestatus'].includes(section)?section:'overblik'
 for(const b of document.querySelectorAll('[data-world]')){
   if(b.dataset.world===pageKey)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 const home=pageKey==='overblik',signals=pageKey==='signaler',sources=pageKey==='kildestatus'
 $('#worldDate').textContent=pageKey==='nyheder'?'Nyhedskilder · se individuelle tidsstempler':'Dataudtræk: '+format(Number(document.querySelector('meta[name=atlas-snapshot]').content),{dateStyle:'long',timeStyle:'short'})+' · dansk tid'
 $('#worldRefresh').hidden=signals||sources
 $('#layers').hidden=$('#worldBoard').hidden=!home;$('#worldData').hidden=signals||sources;$('#signalPage').hidden=!signals
 $('#sourceStatus').hidden=!sources
 if(sources)showSourceStatus(location.hash.split('/')[2]??'')
 $('#worldData').classList.toggle('w-full',!home)
 $('#worldNews').hidden=pageKey==='raavarer';$('#worldRaw').hidden=pageKey==='nyheder'
 $('#newsTools').hidden=$('#rawTools').hidden=home
 if(home){
   if(!map){
    map=earth($('#earth'),(id,g)=>{
      closeCountry()
      if(atlas.enabled())atlas.open(id,!g)
      else showVenue(id,g)
    },countryInfo)
    studio=setupStudio(map,{
     load:async()=>{if(!data)await read();return data},
     prepare:()=>{showList(false);countryPanel.hidden=true;atlas.stop()},
     finish:()=>{countryPanel.hidden=!selection}
    })
    setupModes(map,()=>{atlas.stop();atlas.render(data);clockBoard();highlights(data,risks);hint()})
   }
   map.resume()
   hint()
   atlas.activate(section,map,data)
   showList(false)
   clockBoard()
   if(section==='nyhedskort'&&selection)countryPanel.querySelector('[data-gc-tab=nyt][aria-pressed=false]')?.click()
   if(!visit)visit=mountPlaces(map,{
    selected:()=>selection,
    prepare:()=>{studio.close();showList(false);closeCountry()}
   })
   visit?.()
   studio.start()
 }else map?.close()
 if(!signals&&!sources){
   paint()
   if(Date.now()-lastRead>minute)reload()
 }
}
function hint(){
 const el=$('#signalHint')
 el.hidden=modeNow()!=='intel'
 const k=location.hash.split('/')[1]
 el.textContent=({afvigelser:'Større ringe viser en højere afvigelsesscore.',centralbanker:'Større ringe viser nyere rentebeslutninger.',nyhedskort:'Markørerne viser udgiversteder, ikke hændelser. Ingen størrelsesbaseret risikovurdering.',geopolitik:'Aktuel geopolitisk omtale er sat på pause; manglende markering er ikke bevis for fravær af hændelser.',skibsruter:'Ringstørrelsen viser ændringen i antal passager.',forsyning:'Ringstørrelsen viser ændringen i havneimport.',energi:'Større ringe viser større lagerændringer.'})[k]||'Tid til næste åbning, pause eller lukning. Større ringe viser kortere tid.'
}
function tick(){
 if(!active||document.hidden)return
 clockBoard()
 if(Date.now()-lastRead>=minute)reload()
}
document.addEventListener('visibilitychange',tick)
setInterval(tick,15000)
window.switchWorld(location.hash.split('/')[0]==='#marked'||!location.hash,location.hash.split('/')[1])

