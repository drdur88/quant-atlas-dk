import {strongest,deltaText,change} from './insights.mjs'
import {prioritizeGlobeOrder,mountGlobeGuide,mountGlobeLayout} from './globe-guide.mjs?v=800'

const $=s=>document.querySelector(s)
let mode='earth',browserKey=''
try{const saved=localStorage.getItem('qa-map-mode');if(['atlas','earth','intel'].includes(saved))mode=saved}catch{}
export const modeNow=()=>mode
export function setupModes(map,refresh){
 prioritizeGlobeOrder()
 mountGlobeLayout()
 const group=$('#viewModes')
 function set(value){
  mode=value
  try{localStorage.setItem('qa-map-mode',mode)}catch{}
  for(const button of group.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===mode))
  $('#worldBoard').dataset.mode=mode
  $('#earthSource').hidden=mode!=='earth'
  $('#intelReadout').hidden=mode!=='intel'
  map.mode(mode)
 }
 group.onclick=e=>{const b=e.target.closest('[data-view]');if(!b||mode===b.dataset.view)return;set(b.dataset.view);refresh()}
 set(mode)
 mountGlobeGuide(`<h2>Kortvisninger og genveje</h2>
 <h3>Udforsk og mål</h3><p>Klik på et land for at se børser, målinger og nyheder. Søg, gem og del steder med stedsøgningen. Tast L for at undersøge landet i midten. Brug hjulet, to fingre eller zoomskyderen. Hold + eller − nede for trinløs zoom. Dobbeltklik et sted uden en markør for at flyve tættere på. Træk for at dreje og stoppe automatisk rotation.</p>
 <p>Hold et sted på globussen i et halvt sekund for at sætte en nål. Vælg Mål afstand og tryk på det andet sted. Den korte bue følger en kugle og tager hverken højde for terræn eller sejlruter. Vælg en nål i listen for at finde den igen på tværs af kortlag. Vis begge tilpasser zoom til de to steder.</p>
 <p>Piletaster drejer kortet. Hold Shift nede for mindre trin. P fastgør midten, mellemrum styrer rotation, og Home vender tilbage til kortlagets startvisning.</p>
 <h3>Atlas</h3><p>Vælg et kortlag. Træk for at dreje, og vælg et punkt for at se kilden og de seneste tal.</p>
 <h3>Satellit</h3><p>Grundkortet bruger NASAs Blue Marble fra august 2004. Ved kraftig zoom hentes flere detaljer fra NASA GIBS, når der er netadgang. Vælg Satellitarkiv for at undersøge et døgn eller sammenligne to datoer. Sollys bruger historiske nattelys fra NASA Black Marble 2016. Markørerne opdateres uafhængigt af billedet. Sollys beregner dag og nat for det valgte tidspunkt. Det påvirker kun belysningen. Vælg et punkt for at åbne Google Earth eller forbinde Google Maps 3D.</p>
 <h3>Signaler</h3><p>På børskortet viser tiden næste åbning, pause eller lukning. Større ringe markerer kortere tid til næste skift. På de øvrige kort viser ringene større udsving, nyere rentebeslutninger eller flere nyhedsoverskrifter.</p>
 <p>Ringen når fuld størrelse ved 20 % ændring, 5 procentpoint for fyldningsgrad eller 10 overskrifter. Tallene er visuelle pejlemærker. Omtale måler hverken alvor eller sandsynlighed. Se dato og beregning ved at vælge et punkt.</p>`,show)
}
export function highlights(data,risks){
 const panel=$('#intelReadout')
 if(mode!=='intel'||!data){panel.replaceChildren();return}
 const news=null // Geopolitisk dækning sat på pause efter ændring af kildegrundlag.
 const cases=[['Skibspassager',strongest(data.passages?.items)],['Havneimport',strongest(data.ports?.items)],['Gaslagre i Europa',strongest(data.euGas?.items)],['Geopolitik · 72 t',news]]
 const selected=cases.filter(([,a])=>a)
 panel.hidden=!selected.length
 const last=panel.querySelector(':focus')?.dataset.highlight
 panel.innerHTML='<div class="intelHeader"><b>På tværs af kortlag</b><span>Største ugeændringer · geopolitisk omtale sat på pause</span></div><div class="intelCases">'+selected.map(([title,a])=>{
  const label=a.stories?a.value+(a.value===1?' artikel':' artikler'):deltaText(a)
  const date=new Date(a.date).toLocaleDateString('da-DK',{day:'numeric',month:'short'})
  const color=a.stories?'#ffab99':change(a)<0?'#ffd07e':'#72ffda'
  return '<button data-highlight="'+esc(a.id)+'"><small>'+title+' · '+date+'</small><span>'+esc(a.country||a.name)+'</span><strong style="color:'+color+'">'+label+'</strong></button>'
 }).join('')+'</div>'
 panel.onclick=e=>{const b=e.target.closest('[data-highlight]');if(b)window.focusMapPoint(b.dataset.highlight)}
 if(last)panel.querySelector('[data-highlight="'+CSS.escape(last)+'"]')?.focus({preventScroll:true})
}
export function placeTools(a,kind){
 const target=$('#modalTitle')
 if(!target)return
 const pin=document.createElement('button')
 pin.id='placePin'
 pin.textContent=$('#globeBox').classList.contains('measuring')?'Brug som slutpunkt':'Fastgør på globussen'
 pin.onclick=()=>{$('#modal').close();window.dispatchEvent(new CustomEvent('atlas:pin',{detail:a}))}
 if(mode!=='earth'){
  const group=document.createElement('div')
  group.className='placeTools';group.append(pin);target.after(group)
  return
 }
 const height=({region:5000000,area:900000,port:16000,passage:100000,exchange:5000,bank:5000})[kind]
 const url='https://earth.google.com/web/@'+a.lat+','+a.lon+',0a,'+height+'d,35y,0h,20t,0r'
 target.insertAdjacentHTML('afterend',`<div class="placeTools"><a href="${url}" rel="noopener noreferrer" target="_blank">Åbn i Google Earth</a><button id="show3d">Google Maps 3D</button></div><div id="geoDetail" hidden></div>`)
 $('#inner .placeTools').prepend(pin)
 const detail=$('#geoDetail'),button=$('#show3d'),modal=$('#modal')
 let remove
 function dispose(){remove?.();remove=null;detail.replaceChildren();detail.hidden=true;modal.classList.remove('has3d');button.textContent='Google Maps 3D'}
 modal.addEventListener('close',dispose,{once:true})
 async function launch(){
  modal.classList.add('has3d')
  detail.innerHTML='<div class="geoViewport"><span role="status">Indlæser Google Maps 3D…</span></div><small>Markøren viser kortlagets referencepunkt. Områder og byer er omtrentlige.</small>'
  const el=detail.firstElementChild
  function fail(message){
   if(!el.isConnected)return
   browserKey='';modal.classList.remove('has3d');el.className='geoError';el.textContent=message+' Genindlæs siden, før du prøver med en ny nøgle. Du kan stadig åbne stedet i Google Earth.'
  }
  try{
   const {mountGoogle}=await import('./google3d.mjs')
   if(!el.isConnected)return
   const clean=await mountGoogle(el,browserKey,{lat:a.lat,lon:a.lon,name:a.city||a.name,kind},fail)
   if(el.isConnected)remove=clean;else clean?.()
  }catch{fail('3D-visningen kunne ikke åbnes.')}
 }
 button.onclick=()=>{
  if(!detail.hidden)return dispose()
  detail.hidden=false;button.textContent='Luk 3D'
  if(browserKey)return launch()
  detail.innerHTML=`<form id="geoSetup"><label for="gKey">Google Maps-browsernøgle</label>
   <p>Aktivér Maps JavaScript API og fakturering i <a href="https://console.cloud.google.com/google/maps-apis/credentials" target="_blank" rel="noopener noreferrer">Google Cloud</a>. Begræns nøglen til Maps JavaScript API og <code>${esc(location.origin)}/*</code>.</p>
   <input type="password" id="gKey" required autocomplete="off" spellcheck="false" placeholder="Indsæt begrænset browsernøgle">
   <small>Nøglen bruges af Google i denne fane, indtil siden genindlæses. Google kan opkræve betaling for kortvisninger.</small>
   <button type="submit">Vis i 3D</button></form>`
  const input=$('#gKey')
  input.focus({preventScroll:true})
  $('#geoSetup').onsubmit=e=>{
   e.preventDefault()
   if(!/^AIza[\w-]{35}$/.test(input.value.trim())){input.setCustomValidity('Kontrollér Google Maps-nøglen.');input.reportValidity();return}
   browserKey=input.value.trim();input.value='';launch()
  }
  input.oninput=()=>input.setCustomValidity('')
 }
}
