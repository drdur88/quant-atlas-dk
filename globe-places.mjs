import {countries,cities} from './globe-gazetteer.mjs'
import {extraNewsCities} from './news-map.mjs?v=1'
import {archiveDates} from './globe-imagery.mjs?v=739'
import {encodeDetail,decodeDetail,identifyMasterLevel,masterLevels,identifyPreset} from './globe-detail-model.mjs?v=800'

const key='qa-globe-places-v1'
const modes={atlas:'Atlas',earth:'Earth',intel:'Intelligence'}
const layers={
  '#marked':'Børser','#marked/skibsruter':'Skibsruter','#marked/forsyning':'Forsyningskæder',
  '#marked/energi':'Energilagre','#marked/centralbanker':'Centralbanker',
  '#marked/geopolitik':'Geopolitik','#marked/afvigelser':'Afvigelser','#marked/nyhedskort':'Nyhedskort'
}
const danish=Intl.DisplayNames?new Intl.DisplayNames('da',{type:'region',style:'short',fallback:'none'}):null
const aliases={US:'usa united states amerika',GB:'uk storbritannien det forenede kongerige',FO:'faroes faroe islands',
  DK:'danmark',XK:'kosova kosovë',AE:'uae emiraterne',GL:'kalaallit nunaat',NL:'holland',KR:'sydkorea'}
const translated={
  Athens:'Athen',Rome:'Rom',Cairo:'Kairo',Tehran:'Teheran',Prague:'Prag',Moscow:'Moskva',
  Brussels:'Bruxelles',Warsaw:'Warszawa',Hamburg:'Hamborg',Vienna:'Wien',Lisbon:'Lissabon',
  Munich:'München',Venice:'Venedig',Milan:'Milano',Cologne:'Köln'
}
const otherNames={Pristina:'prishtinë prishtina',Kyiv:'kiev',Beijing:'peking',Copenhagen:'kbh koebenhavn',
  'New York':'nyc',Mumbai:'bombay',Florence:'firenze',Riga:'rīga',Belgrade:'beograd'}
const labelByCode=new Map(countries.map(([code,,,name])=>[code,danish?.of(code)||name]))
const format=(v,max=5)=>v.toLocaleString('da-DK',{maximumFractionDigits:max})
const coord=p=>format(Math.abs(p.lat))+'° '+(p.lat<0?'S':'N')+' · '+format(Math.abs(p.lon))+'° '+(p.lon<0?'V':'Ø')
const normal=s=>String(s).toLocaleLowerCase('da').normalize('NFD').replace(/\p{M}/gu,'')
  .replaceAll('ø','o').replaceAll('æ','ae').replaceAll('ł','l').replaceAll('ß','ss')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const positionOK=({lat,lon})=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180
// A saved/shared date must obey the same UTC bounds and distinctness rules
// as the archive's own date form. Do not silently restore a different map.
const satelliteOK=s=>typeof s==='string'&&s.length<=21&&archiveDates(s).length>0
const valid=p=>p&&positionOK(p)&&Number.isFinite(p.zoom)&&p.zoom>=1&&p.zoom<=96&&
  Object.hasOwn(modes,p.mode)&&Object.hasOwn(layers,p.layer)&&(!p.satellite||satelliteOK(p.satellite))

// Latitude first. Semicolon and spaces permit Danish decimal commas.
export function coordinates(input){
  if(typeof input!=='string'||input.length>90)return null
  const s=input.trim().replaceAll('−','-').replace(/°/g,'')
  const cardinal=s.match(/^(\d{1,3}(?:[.,]\d+)?)\s*([NS])\s*[,;·]?\s*(\d{1,3}(?:[.,]\d+)?)\s*([EVWØ])$/iu)
  if(cardinal){
    const lat=Number(cardinal[1].replace(',','.'))*(/s/i.test(cardinal[2])?-1:1)
    const lon=Number(cardinal[3].replace(',','.'))*(/[vw]/i.test(cardinal[4])?-1:1)
    return positionOK({lat,lon})?{lat,lon}:null
  }
  const pair=s.match(/^([+-]?\d{1,3}(?:[.,]\d+)?)\s*(?:;|\s)\s*([+-]?\d{1,3}(?:[.,]\d+)?)$/)
    || s.match(/^([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)$/)
  if(!pair)return null
  const [lat,lon]=pair.slice(1).map(v=>Number(v.replace(',','.')))
  return positionOK({lat,lon})?{lat,lon}:null
}
const entry=(p,...aliases)=>({...p,terms:normal([p.name,p.kind,...aliases].join(' ')),title:normal(p.name)})
// Search a fixed local index, including on an offline preview. Country points
// are general label positions and not administrative or population centroids.
let index
function geography(){
  if(!index){
    index=countries.map(([code,lat,lon,en])=>entry({
      code,lat,lon,name:labelByCode.get(code),kind:'Land eller område',
      zoom:['AU','CA','CN','US','BR','IN','RU','AQ'].includes(code)?1.9:['DK','XK','AL','LK'].includes(code)?8:4
    },code,en,aliases[code]))
    for(const [local,code,lat,lon,en] of [...cities,...extraNewsCities]){
      const name=Object.hasOwn(translated,local)?translated[local]:local
      index.push(entry({name,code,lat,lon,kind:'By · '+labelByCode.get(code),zoom:12},code,local,en,otherNames[en||local]))
    }
  }
  return index
}
export function findPlaces(query,marks=[],favorites=[]){
  const point=coordinates(query)
  if(point)return [{...point,name:coord(point),kind:'Koordinater',zoom:12}]
  const phrase=normal(query),words=phrase.split(' ')
  if(!phrase)return []
  const all=[...favorites.map(f=>entry({name:f.name,kind:'Gemt · '+layers[f.layer],favorite:f})),
    ...geography(),...marks.map(a=>entry({name:a.name,kind:a.layer,pointId:a.id},a.tags,a.id))]
  const score=p=>p.title===phrase?0:p.kind==='Land eller område'&&
    (p.code.toLowerCase()===phrase||aliases[p.code]?.split(' ').includes(phrase))?1:
    p.title.startsWith(phrase)?2:p.title.includes(phrase)?3:p.pointId?4:5
  return all.filter(p=>words.every(w=>p.terms.includes(w))).sort((a,b)=>score(a)-score(b)).slice(0,30)
}

// Share only the camera and its public data layers. Never copy a favorite's
// private title, the local preview path or unrelated URL parameters.
export function placeLink(href,view){
  if(!valid(view))return ''
  const source=new URL(href)
  const base=source.protocol==='file:'?'https://drdur88.github.io/quant-atlas-dk/':source.origin+source.pathname
  const point=[view.lat,view.lon,view.zoom].map(v=>Number(v.toFixed(6))).join(',')
  return base+'?globe='+point+','+(view.satellite?'earth':view.mode)+(view.satellite?'&sat='+view.satellite:'')+(decodeDetail(view.detail)?'&detail='+view.detail:'')+view.layer
}
export function sharedPlace(href){
  const {searchParams,hash}=new URL(href)
  const fields=(searchParams.get('globe')||'').split(',')
  if(fields.length!==4||!fields.slice(0,3).every(n=>/^-?\d{1,3}(?:\.\d{1,10})?$/.test(n)))return null
  const [lat,lon,zoom]=fields.slice(0,3).map(Number)
  const satellite=searchParams.get('sat')||''
  const detail=searchParams.get('detail')
  const view={lat,lon,zoom,mode:fields[3],layer:hash,satellite,...(decodeDetail(detail)?{detail}:{})}
  return valid(view)?{...view,mode:satellite?'earth':view.mode}:null
}
// A local bookmark may remember the inspected point even after panning.
// Never trust a stored label, attach a source to a guessed city or add the
// selection to placeLink. Recreate named places from the local gazetteer.
function savedPoint(p){
  if(!p||!positionOK(p))return
  const {lat,lon,code}=p
  return labelByCode.has(code)?{lat,lon,code}:{lat,lon}
}
function favorites(){
  try{
    const rows=JSON.parse(localStorage.getItem(key))
    return Array.isArray(rows)?rows.filter(p=>valid(p)&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=60).map(p=>{
      // Legacy saved places remain valid. Ignore a malformed presentation field
      // rather than discarding the location, and accept only public view keys.
      const {lat,lon,zoom,mode,layer,satellite,name,detail}=p
      return {lat,lon,zoom,mode,layer,satellite,name,point:savedPoint(p.point),...(decodeDetail(detail)?{detail}:{})}
    }):[]
  }catch{return []}
}
const symbol=d=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const search=symbol('M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5')
const star=symbol('m12 2.8 2.8 5.8 6.5 1-4.7 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4L2.7 9.6l6.5-1Z')
const link=symbol('M10 13.5a4 4 0 0 0 6 0l4-4a4 4 0 0 0-5.5-5.7l-2.2 2.1M14 10.5a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 5.5 5.7l2.2-2.1')
const cross=symbol('M6 6l12 12M6 18 18 6')
const arrow=symbol('M9 5l7 7-7 7')
const detailNames={auto:'Auto',clean:'Ren klode',research:'Analyse',light:'Let',custom:'Tilpasset'}
const detailName=value=>{
  const settings=decodeDetail(value)
  if(!settings)return ''
  const master=identifyMasterLevel(settings)
  return master===null?detailNames[identifyPreset(settings)]:masterLevels[master].name
}
const desc=v=>layers[v.layer]+' · '+modes[v.mode]+' · '+format(v.zoom,2)+'×'+(v.satellite?' · '+v.satellite.replace(',',' / '):'')+(detailName(v.detail)?' · '+detailName(v.detail):'')

export function mountPlaces(map,{selected,prepare}){
  const open=document.getElementById('openPlaces')
  const box=document.createElement('dialog')
  box.id='globePlaces'
  box.setAttribute('aria-labelledby','placesTitle')
  box.innerHTML=`
    <div class="gp-top"><h2 id="placesTitle">Steder</h2><button id="placesClose" type="button" aria-label="Luk steder">${cross}</button></div>
    <div class="gp-search">${search}<input type="search" id="placesSearch" maxlength="90" autofocus autocomplete="off" spellcheck="false"
      aria-label="Søg efter by, land, koordinater eller kortpunkt" placeholder="By, land, kortpunkt eller koordinater" aria-describedby="gpHint"></div>
    <small id="gpHint">Breddegrad og længdegrad, fx 55.68, 12.57</small>
    <div id="placesResults" hidden></div>
    <div id="gpHome">
      <section class="gp-view">
        <h3>Aktuel visning</h3><div id="placeCoords"></div><small id="placeDetails"></small>
        <form><input type="text" id="placeName" placeholder="Navngiv udsnittet" maxlength="60" aria-label="Navn på gemt udsnit" autocomplete="off" required>
        <button id="placeSave" type="submit">${star} Gem</button></form>
        <button id="placeShare" type="button">${link} Kopiér link til visningen</button>
        <input id="placeLink" hidden readonly aria-label="Link til visningen">
      </section>
      <section class="gp-list"><h3>Mine steder</h3><div id="placeSaved"></div></section>
    </div>
    <div id="placeFeedback" role="status"></div>
    <small class="gp-credit">Stednavne fra Natural Earth. Dine gemte udsnit og detaljevalg ligger i denne browser. Links viser kortets koordinater og valgte indstillinger til modtageren, men ikke dine gemte navne. Del ikke et privat sted.</small>`
  document.body.append(box)
  open.setAttribute('aria-haspopup','dialog')
  open.setAttribute('aria-controls',box.id)
  const $=s=>box.querySelector(s)
  const query=$('#placesSearch'),results=$('#placesResults'),saved=$('#placeSaved'),name=$('#placeName'),shared=$('#placeLink')
  const report=t=>{$('#placeFeedback').textContent=t}
  let snapshot,visited=false,loadedHash
  function move(view,restoreDetails=false){
    prepare()
    const button=document.querySelector('#viewModes [data-view="'+view.mode+'"]')
    if(button?.getAttribute('aria-pressed')!=='true')button?.click()
    if((view.satellite||'')!==(map.satellite||''))map.archive?.(view.satellite||'')
    if(restoreDetails&&decodeDetail(view.detail))map.setDetail?.(decodeDetail(view.detail))
    map.fly(view)
    document.getElementById('earth')?.focus({preventScroll:true})
    if(view.point){
      const {lat,lon,code}=view.point
      const named=code&&geography().find(p=>p.code===code&&p.lat===lat&&p.lon===lon)
      map.inspect(named||{lat,lon})
    }
  }
  function visit(){
    if(!visited){
      visited=true
      loadedHash=location.hash
      const view=sharedPlace(location.href)
      if(view)move(view)
      else if(new URL(location.href).searchParams.has('globe'))window.toast?.('Kontrollér linket. Kortet viser sin startposition.')
    }
    if(location.hash!==loadedHash){
      const url=new URL(location.href)
      if(url.searchParams.has('globe')){
        url.searchParams.delete('globe')
        url.searchParams.delete('sat')
        history.replaceState(history.state,'',url.href)
      }
    }
  }
  window.addEventListener('hashchange',()=>{
    if(box.open&&snapshot.layer!==location.hash)box.close()
    visit()
  })
  function restore(view){
    box.close()
    if(location.hash===view.layer)return move(view,true)
    // Let switchWorld activate the target layer before applying the bookmark.
    window.addEventListener('hashchange',()=>{if(location.hash===view.layer)move(view,true)},{once:true})
    location.hash=view.layer
  }
  function persist(list){
    try{localStorage.setItem(key,JSON.stringify(list));renderSaved();return true}
    catch{report('Browseren kunne ikke gemme ændringen. Kopiér linket i stedet.');return false}
  }
  function row(title,subtitle,icon,activate){
    const action=document.createElement('button')
    action.type='button'
    action.className='gp-item'
    action.innerHTML='<span><strong></strong><small></small></span>'+icon
    action.querySelector('strong').textContent=title
    action.querySelector('small').textContent=subtitle
    action.onclick=activate
    return action
  }
  function renderSaved(){
    const list=favorites()
    saved.replaceChildren()
    if(!list.length)saved.innerHTML='<small>Gem dit første udsnit ovenfor.</small>'
    for(const place of list){
      const container=document.createElement('div')
      const pick=row(place.name,desc(place),arrow,()=>restore(place))
      pick.dataset.placeOpen=''
      const remove=document.createElement('button')
      remove.type='button'
      remove.setAttribute('aria-label','Fjern '+place.name)
      remove.innerHTML=cross
      remove.onclick=()=>{
        if(persist(favorites().filter(p=>p.name!==place.name))){
          report(place.name+' er fjernet.')
          ;(saved.querySelector('button')||name).focus()
        }
      }
      container.append(pick,remove)
      saved.append(container)
    }
  }
  function matches(){
    report('')
    const active=!!query.value.trim()
    results.hidden=!active
    $('#gpHome').hidden=active
    results.replaceChildren()
    if(!active)return
    const hits=findPlaces(query.value,window.mapPoints?.()||[],favorites())
    if(!hits.length){
      report('Intet match. Prøv et andet stednavn eller to koordinater.')
      return
    }
    for(const hit of hits){
      const item=row(hit.name,hit.kind,arrow,async ()=>{
        if(hit.favorite)return restore(hit.favorite)
        box.close()
        if(hit.pointId){
          if(!await window.focusMapPoint(hit.pointId))window.toast?.('Kortpunktet er ikke længere tilgængeligt.')
          return
        }
        // Keep the current layer and satellite date when exploring a place.
        map.fly(hit)
        document.getElementById('earth')?.focus({preventScroll:true})
        map.inspect?.(hit)
      })
      results.append(item)
    }
    report(hits.length+' viste søgeresultater. Brug pil ned for at gennemgå dem eller Enter for det første.')
    results.scrollTop=0
  }
  function show(){
    if(box.open)return
    const mode=document.querySelector('#viewModes [aria-pressed=true]')?.dataset.view||'earth'
    snapshot={...map.view,point:savedPoint(selected()),layer:location.hash,mode,satellite:map.satellite||'',...(map.detail?{detail:encodeDetail(map.detail)}:{})}
    $('#placeCoords').textContent=coord(snapshot)
    $('#placeDetails').textContent=desc(snapshot)
    query.value=name.value=shared.value=''
    shared.hidden=true
    name.setCustomValidity('')
    matches()
    renderSaved()
    box.showModal()
    box.scrollTop=0
    query.focus({preventScroll:true})
    window.loadMapIndex?.().then(()=>{if(box.open&&document.activeElement===query)matches()}).catch(()=>{})
  }
  open.onclick=show
  $('#placesClose').onclick=()=>box.close()
  box.onclick=e=>{
    if(e.target!==box)return
    const r=box.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()
  }
  query.oninput=matches
  box.onkeydown=e=>{
    if(e.isComposing)return
    if(e.target!==query&&!results.contains(e.target))return
    if(e.key==='Enter'&&e.target===query){e.preventDefault();results.firstElementChild?.click()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      const current=e.target
      const next=e.key==='ArrowDown'?(current===query?results.firstElementChild:current.nextElementSibling):
        (current===query?results.lastElementChild:current.previousElementSibling)
      ;(next||query).focus()
    }
  }
  name.oninput=()=>name.setCustomValidity('')
  $('form').onsubmit=e=>{
    e.preventDefault()
    const title=name.value.trim(),items=favorites()
    if(!title||items.some(s=>s.name.toLocaleLowerCase('da')===title.toLocaleLowerCase('da'))){
      name.setCustomValidity(title?'Navnet er allerede i brug. Vælg et andet.':'Skriv et navn på udsnittet.')
      name.reportValidity()
      return
    }
    if(!valid(snapshot)){report('Denne visning kan ikke gemmes.');return}
    if(persist([{...snapshot,name:title},...items])){
      name.value=''
      report(title+' er gemt.')
    }
  }
  $('#placeShare').onclick=async()=>{
    shared.value=placeLink(location.href,snapshot)
    if(!shared.value){report('Denne visning kan ikke deles.');return}
    shared.hidden=false
    try{await navigator.clipboard.writeText(shared.value);report('Linket er kopieret. Kun kortvisningen deles.')}
    catch{shared.focus();shared.select();report('Kopiér det markerede link. Kun kortvisningen deles.')}
  }
  visit()
  return visit
}
