// Existing map guide, expanded with task-first paths. No extra services or
// global navigation component. Keep the visual globe first in keyboard order.
export function prioritizeGlobeOrder(doc=document){
 const space=doc.querySelector('#worldSpace'),board=doc.querySelector('#worldBoard')
 if(!space||!board)return false
 board.setAttribute('role','region');board.setAttribute('aria-label','Jordkloden og kortværktøjer')
 if(space.firstElementChild===board)return false
 // The visual CSS order is Board, Layers, Title, Tabs, Pulse. Move the other
 // existing siblings after the board, keeping the canvas attached/in place.
 const siblings=['#layers','.world-title','.world-tabs','#pulseStrip'].map(selector=>space.querySelector(selector)).filter(node=>node?.parentElement===space)
 if(siblings.length!==4)return false
 space.append(...siblings)
 return true
}
// On short portrait screens put the globe before the secondary analysis
// toolbar. Move the actual DOM, not only CSS order, so Tab follows the view.
// Once a tool is open, restore its existing toolbar-above-panel arrangement.
export function orderGlobeTools(doc,compact){
 const tools=doc.querySelector('#geoTools'),field=doc.querySelector('#geoField')
 const stack=field?.parentElement
 if(!stack||tools?.parentElement!==stack)return false
 const below=compact&&!field.classList.contains('gs-active')
 if(below?stack.lastElementChild===tools:tools.nextElementSibling===field)return false
 const focused=tools.contains(doc.activeElement)?doc.activeElement:null
 if(below)stack.append(tools)
 else stack.insertBefore(tools,field)
 if(focused){
  focused.focus({preventScroll:true})
  // Reparenting on resize can move a focused tool off-screen. Keep actual
  // keyboard focus visible, including above the fixed mobile navigation.
  focused.scrollIntoView?.({block:'center',inline:'nearest',behavior:'instant'})
 }
 return true
}
export function mountGlobeLayout(doc=document){
 const field=doc.querySelector('#geoField'),win=doc.defaultView
 if(!field||!win?.matchMedia)return
 const compact=win.matchMedia('(max-width:550px) and (max-height:740px) and (orientation:portrait)')
 const refresh=()=>orderGlobeTools(doc,compact.matches)
 refresh()
 compact.addEventListener('change',refresh)
 new win.MutationObserver(refresh).observe(field,{attributes:true,attributeFilter:['class']})
}
export function guideIntro(){return `<h2 id="modalTitle">Guide til jordkloden</h2>
 <section id="globeGuide" aria-label="Kom i gang med gratisværktøjer">
  <p>Brug publicerede data og indbyggede værktøjer uden egen API-nøgle. Udbydernes brugsvilkår kan variere.</p>
  <h3>1. Udforsk</h3><p>Vælg <strong>Søg efter land eller by</strong> for at finde eller gemme et sted. Vælg et lag, og brug <strong>Detaljer</strong> til at justere visningen. Home nulstiller kortet.</p>
  <h3>2. Kontrollér og hent data</h3>
  <div class="detailbuttons guideActions">
   <button class="outlined" type="button" data-guide-tool="coverage">Dækning og stikprøver</button>
   <button class="outlined" type="button" data-guide-tool="impact">Trafikanalyse og ugegrundlag</button>
   <a class="outlined" href="#marked/kildestatus" data-guide-nav>Kildestatus og CSV</a>
  </div>
  <h3>3. Afprøv din idé</h3>
  <div class="detailbuttons guideActions">
   <a class="outlined" href="#radar/forskning" data-guide-nav>Forskningsradar</a>
   <a class="outlined" href="#lab" data-guide-nav>Quant Lab</a>
  </div>
  <details><summary>Sådan finder du eksporterne og datagrundlaget</summary>
   <p>Under Dækning vælger du område og åbner arkivet. Trafikanalyse har ugegrundlag under Forklar afvigelsen. Kildestatus viser seneste observation, hentetid og kilde; filtrér før du henter CSV.</p>
   <p>Læs kilder og undersøgelser, eller afprøv en hypotese med det gemte datagrundlag. Et signal er ikke en prognose eller et investeringsråd. Eksterne tjenester kan kræve nøgle og betaling; de er ikke nødvendige for disse værktøjer.</p>
  </details>
 </section>`}
export function mountGlobeGuide(details,showDialog){
 const guideButton=document.querySelector('#modeHelp')
 if(!guideButton)return
 guideButton.textContent='Guide';guideButton.setAttribute('aria-label','Guide til jordkloden og gratisværktøjer');guideButton.setAttribute('aria-haspopup','dialog')
 guideButton.title='Guide: udforsk, kontrollér og hent data'
 guideButton.onclick=()=>{
  showDialog(guideIntro()+details)
  const guide=document.querySelector('#globeGuide')
  guide?.addEventListener('click',e=>{
   const action=e.target.closest('button[data-guide-tool]')
   if(action){
    const tool=Array.from(document.querySelectorAll('#geoTools button[data-tool]')).find(b=>b.dataset.tool===action.dataset.guideTool)
    if(!tool)return
    document.querySelector('#modal')?.close()
    if(tool.getAttribute('aria-pressed')!=='true')tool.click()
    // Opening a tool from a modal should put keyboard users at the newly
    // opened panel rather than back on the dismissed guide button.
    requestAnimationFrame(()=>{
     const heading=document.querySelector('#geoToolTitle')
     if(heading&&heading.getClientRects().length){heading.tabIndex=-1;heading.focus({preventScroll:true})}
    })
    return
   }
   const link=e.target.closest('a[data-guide-nav]')
   if(link&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
    window.addEventListener('hashchange',()=>requestAnimationFrame(()=>document.querySelector('#content')?.focus({preventScroll:true})),{once:true})
   }
  })
 }
}
