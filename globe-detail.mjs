import {DETAIL_KEY,DETAIL_VERSION,fields,presets,normalizeDetail,identifyPreset,encodeDetail,decodeDetail,resolveDetail,centreScale,masterLevels,masterSettings,identifyMasterLevel,markerVisibility} from './globe-detail-model.mjs?v=800'
import {placeLink} from './globe-places.mjs?v=800'
const titles={labels:'Etiketter',points:'Markører',routes:'Ruter',grid:'Gradnet',atmosphere:'Atmosfære',imagery:'Satellitdetaljer',motion:'Bevægelse'}
const options=[['auto','Auto'],['off','Fra'],['low','Lav'],['medium','Mellem'],['high','Høj']]
const presetNames={auto:'Standard · auto',clean:'Ren jordklode',research:'Avanceret',light:'Overblik',custom:'Tilpasset'}
const fmt=new Intl.NumberFormat('da-DK',{maximumFractionDigits:2})
export function setupGlobeDetail(box,redraw,view){
  let state=normalizeDetail()
  try{state=normalizeDetail(JSON.parse(localStorage.getItem(DETAIL_KEY)||'null'))}catch{}
  try{const shared=decodeDetail(new URL(location.href).searchParams.get('detail'));if(shared)state=shared}catch{}
  const controls=document.createElement('div')
  controls.id='globeDetail'
  controls.innerHTML='<button type="button" id="detailToggle" aria-expanded="false" aria-controls="detailPanel"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6h6m4 0h8M3 12h12m4 0h2M3 18h2m4 0h12"/><circle cx="11" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/></svg> Detaljer <b></b><small id="detailCue" hidden></small></button><section id="detailPanel" aria-label="Detaljer for jordkloden" hidden><div class="detailHeading"><div><strong>Detaljer</strong><small>Visningsvalg ændrer kun kortet.</small></div><button id="detailClose" type="button" aria-label="Luk detaljepanel">×</button></div><div class="detailPresets" role="group" aria-label="Detaljeprofiler"></div><div class="detailMaster"><label for="detailMasterRange">Samlet detaljegrad <output id="detailMasterValue"></output></label><div class="detailRange"><div class="detailSlider"><input type="range" id="detailMasterRange" min="0" max="3" step="1" value="2" aria-describedby="detailMasterValue detailMasterNote"><div class="detailTicks" aria-hidden="true"><span>Ren</span><span>Let</span><span>Balance</span><span>Analyse</span></div></div><button type="button" id="detailMasterApply" hidden>Anvend</button></div><small id="detailMasterNote">Flyt skyderen for at vælge alle syv indstillinger. Zoom ændres ikke. Rul ned for at tilpasse lag.</small></div><div id="detailCount" aria-live="off"></div><p class="detailNote" id="detailVisibility">Visningen af markører opdateres med kortet.</p><div class="detailRows"></div><p class="detailNote">Auto tilpasser mængden til zoom og plads. Valgte punkter bevares. Satellitarkivet respekterer dit eksplicitte datovalg. Kystlinjer forenkles kortvarigt under bevægelse; den fulde kortgeometri gendannes bagefter.</p><div class="detailFoot"><button type="button" id="detailReset">Nulstil</button><button type="button" id="detailShare">Kopiér visning</button></div><output id="detailMessage" aria-live="polite"></output><small class="detailVersion">QuantAtlas '+DETAIL_VERSION+' · Jordklode</small></section><div id="detailScale" aria-hidden="true"><i></i><span></span></div>'
  box.append(controls)
  const $=s=>controls.querySelector(s), toggle=$('#detailToggle'),panel=$('#detailPanel'),count=$('#detailCount'),scale=$('#detailScale')
  const buttons=$('.detailPresets'),rows=$('.detailRows'),master=$('#detailMasterRange'),apply=$('#detailMasterApply'),cue=$('#detailCue')
  let masterTarget=identifyMasterLevel(state)??2
  buttons.innerHTML=Object.keys(presets).map(k=>'<button type="button" data-preset="'+k+'" aria-pressed="false">'+presetNames[k]+'</button>').join('')
  rows.innerHTML=fields.map(k=>'<label class="detailRow"><span>'+titles[k]+'</span><select data-detail="'+k+'" aria-label="'+titles[k]+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>').join('')
  function render(){
    const profile=identifyPreset(state)
    buttons.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===profile)))
    rows.querySelectorAll('select').forEach(el=>{el.value=state[el.dataset.detail]})
    const level=identifyMasterLevel(state)
    if(level!==null)masterTarget=level
    const desired=masterLevels[masterTarget].name
    const active=level===null?(profile==='auto'?'Auto':presetNames[profile]):masterLevels[level].name
    master.value=String(masterTarget)
    master.setAttribute('aria-valuetext',level===null?desired+' (ikke anvendt; aktiv: '+active+')':active)
    $('#detailMasterValue').textContent=level===null?active+' · '+desired+' klar':active
    toggle.querySelector('b').textContent=active
    apply.hidden=level!==null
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
  function applyMaster(value){
    const settings=masterSettings(value)
    if(!settings)return
    masterTarget=value;state=settings;persist()
  }
  master.addEventListener('input',()=>applyMaster(Number(master.value)))
  apply.onclick=()=>applyMaster(masterTarget)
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
  // The non-modal sheet can cover the previous controls in tab order.
  // Leave focus on the new target when the user exits with Tab or Shift+Tab.
  const dismissOutside=e=>{if(!panel.hidden&&!controls.contains(e.target))open(false)}
  document.addEventListener('pointerdown',dismissOutside)
  document.addEventListener('focusin',dismissOutside)
  render()
  return {
    settings:()=>normalizeDetail(state),set:settings=>{state=normalizeDetail(settings);persist()},resolve:settings=>resolveDetail(state,settings),
    update({radius,width,shown,total,labels,preview=false}){
      if(box.dataset.previewGeometry!==String(preview))box.dataset.previewGeometry=String(preview)
      const text=fmt.format(shown)+' / '+fmt.format(total)+' markører i udsnittet · '+fmt.format(labels)+' etiketter'
      if(count.textContent!==text)count.textContent=text
      const info=markerVisibility(shown,total)
      if(info){
        const compact=info.status==='empty'?'0 markører':fmt.format(shown)+'/'+fmt.format(total)+' markører'
        const message=info.status==='empty'?'Ingen markører i det aktuelle udsnit. Det viser ikke, om en kilde mangler data.':info.status==='hidden'?fmt.format(info.hidden)+' markører er skjult af detaljevalg eller pladshensyn. +tal ved et navn viser andre markører i samme kortfelt. Zoom ind eller brug listen. Kildedata er ikke ændret.':'Alle markører fra det aktuelle kortdatasæt i udsnittet vises. Fuld dækning er ikke bekræftet.'
        if(cue.textContent!==compact)cue.textContent=compact
        cue.hidden=false
        if(cue.title!==message)cue.title=message
        const hint=$('#detailVisibility')
        if(hint.textContent!==message)hint.textContent=message
      }
      const value=centreScale(radius,Math.min(115,width*.27))
      scale.hidden=!value
      if(value){scale.querySelector('i').style.width=value.px+'px';scale.querySelector('span').textContent=fmt.format(value.km)+' km ved centrum'}
    }
  }
}
