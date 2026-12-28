import {DETAIL_KEY,DETAIL_VERSION,fields,presets,normalizeDetail,identifyPreset,encodeDetail,decodeDetail,resolveDetail,centreScale} from './globe-detail-model.mjs?v=730'
import {placeLink} from './globe-places.mjs'
const titles={labels:'Etiketter',points:'Markører',routes:'Ruter',grid:'Gradnet',atmosphere:'Atmosfære',imagery:'Satellitdetaljer',motion:'Bevægelse'}
const options=[['auto','Auto'],['off','Fra'],['low','Lav'],['medium','Mellem'],['high','Høj']]
const presetNames={auto:'Auto',clean:'Ren jordklode',research:'Analyse',light:'Let visning',custom:'Tilpasset'}
const fmt=new Intl.NumberFormat('da-DK',{maximumFractionDigits:2})
export function setupGlobeDetail(box,redraw,view){
  let state=normalizeDetail()
  try{state=normalizeDetail(JSON.parse(localStorage.getItem(DETAIL_KEY)||'null'))}catch{}
  try{const shared=decodeDetail(new URL(location.href).searchParams.get('detail'));if(shared)state=shared}catch{}
  const controls=document.createElement('div')
  controls.id='globeDetail'
  controls.innerHTML='<button type="button" id="detailToggle" aria-expanded="false" aria-controls="detailPanel"><span aria-hidden="true">☷</span> Detaljer <b></b></button><section id="detailPanel" aria-label="Detaljer for jordkloden" hidden><div class="detailHeading"><div><strong>Detaljer</strong><small>Tilpas visningen, ikke datakilden.</small></div><button id="detailClose" type="button" aria-label="Luk detaljepanel">×</button></div><div class="detailPresets" role="group" aria-label="Detaljeprofiler"></div><div class="detailRows"></div><div id="detailCount" aria-live="off"></div><p class="detailNote">Auto tilpasser mængden til zoom og plads. Skjulte markører er ikke manglende data. Valgte punkter bevares. Satellitarkivet respekterer dit eksplicitte datovalg.</p><div class="detailFoot"><button type="button" id="detailReset">Nulstil</button><button type="button" id="detailShare">Kopiér visning</button></div><output id="detailMessage" aria-live="polite"></output><small class="detailVersion">QuantAtlas '+DETAIL_VERSION+' · Jordklode</small></section><div id="detailScale" aria-hidden="true"><i></i><span></span></div>'
  box.append(controls)
  const $=s=>controls.querySelector(s), toggle=$('#detailToggle'),panel=$('#detailPanel'),count=$('#detailCount'),scale=$('#detailScale')
  const buttons=$('.detailPresets'),rows=$('.detailRows')
  buttons.innerHTML=Object.keys(presets).map(k=>'<button type="button" data-preset="'+k+'" aria-pressed="false">'+presetNames[k]+'</button>').join('')
  rows.innerHTML=fields.map(k=>'<label class="detailRow"><span>'+titles[k]+'</span><select data-detail="'+k+'" aria-label="'+titles[k]+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>').join('')
  function render(){
    const profile=identifyPreset(state)
    toggle.querySelector('b').textContent=presetNames[profile]
    buttons.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===profile)))
    rows.querySelectorAll('select').forEach(el=>{el.value=state[el.dataset.detail]})
  }
  function persist(){
    try{localStorage.setItem(DETAIL_KEY,JSON.stringify(state))}catch{}
    try{const url=new URL(location.href);if(url.searchParams.has('detail')){url.searchParams.set('detail',encodeDetail(state));history.replaceState(history.state,'',url.href)}}catch{}
    render();redraw()
  }
  function open(value,focus=false){
    panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value))
    if(focus)(value?$('#detailClose'):toggle).focus({preventScroll:true})
  }
  toggle.onclick=()=>open(panel.hidden)
  $('#detailClose').onclick=()=>open(false,true)
  buttons.addEventListener('click',e=>{const key=e.target.closest('button')?.dataset.preset;if(key&&presets[key]){state=normalizeDetail(presets[key]);persist()}})
  rows.addEventListener('change',e=>{const k=e.target.dataset.detail;if(fields.includes(k)){state=normalizeDetail({...state,[k]:e.target.value});persist()}})
  $('#detailReset').onclick=()=>{state=normalizeDetail();persist()}
  $('#detailShare').onclick=async()=>{
    const v=view()
    const base=placeLink(location.href,{...v,layer:location.hash})||placeLink(location.href,{...v,layer:'#marked'})
    if(!base){$('#detailMessage').textContent='Visningen kunne ikke deles.';return}
    const url=new URL(base)
    url.searchParams.set('detail',encodeDetail(state))
    try{await navigator.clipboard.writeText(url.href);$('#detailMessage').textContent='Link kopieret.'}
    catch {
      const field=document.createElement('input');field.type='text';field.readOnly=true;field.value=url.href;field.setAttribute('aria-label','Kopiér link til visningen')
      $('#detailMessage').replaceChildren(field);field.focus();field.select()
    }
  }
  // Prevent a panel click from accidentally becoming a map gesture; Esc closes
  // this panel before the expanded-map handler receives it.
  box.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();open(false,true)}})
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!controls.contains(e.target))open(false)})
  render()
  return {
    settings:()=>normalizeDetail(state),resolve:settings=>resolveDetail(state,settings),
    update({radius,width,shown,total,labels}){
      const text=fmt.format(shown)+' / '+fmt.format(total)+' markører i udsnittet · '+fmt.format(labels)+' etiketter'
      if(count.textContent!==text)count.textContent=text
      const value=centreScale(radius,Math.min(115,width*.27))
      scale.hidden=!value
      if(value){scale.querySelector('i').style.width=value.px+'px';scale.querySelector('span').textContent=fmt.format(value.km)+' km ved centrum'}
    }
  }
}
