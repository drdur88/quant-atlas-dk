// The drawer delegates to the existing controls. The map, deep-link handlers,
// permissions and lazy data loaders still have a single owner.
const by=id=>document.getElementById(id)
const drawer=by('exploreDrawer'),search=by('drawerSearch'),results=by('drawerResults')
const field=by('geoField'),layers=by('layers'),tools=by('geoTools')
const groups=[
  ['Tid og sted',['time','weather','terrain']],
  ['Trafik og handel',['traffic','coverage','flows','impact']],
  ['Analyse',['xai','scenario','radar']]
]
const hints={
  time:'Udforsk tidligere udtræk',weather:'Observationer og prognoser',terrain:'Terræn og bygninger i 3D',
  traffic:'Skibe og fly i et område',coverage:'Stikprøver og datakvalitet',flows:'Dansk import og eksport',
  impact:'Passager og markedsserier',xai:'Forklar en modelscore',scenario:'Beregn et tænkt forløb',
  radar:'Historisk omtale · aktuel vurdering på pause'
}
const fold=value=>value.toLocaleLowerCase('da').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ø','o').replaceAll('æ','ae')
let browsingLayers=false
const controls=by('worldBoard').querySelector('.map-options')
controls.append(by('viewModes'),by('openArchive'))

function renderDrawer(){
  results.replaceChildren()
  const query=fold(search.value.trim())
  let count=0
  function group(title,entries){
    const section=document.createElement('section')
    const heading=document.createElement('h3')
    heading.textContent=title
    section.append(heading)
    for(const [target,label,description] of entries){
      if(!target||!fold([title,label,description].join(' ')).includes(query))continue
      const button=document.createElement('button')
      button.type='button'
      const icon=target.querySelector('svg')?.cloneNode(true)
      if(icon){icon.setAttribute('aria-hidden','true');button.append(icon)}
      const text=document.createElement('span')
      text.textContent=label
      if(description){
        const note=document.createElement('small')
        note.textContent=description
        text.append(note)
      }
      button.append(text)
      if(target.matches('[aria-current=true],[aria-pressed=true]'))button.setAttribute('aria-current','true')
      button.onclick=()=>{
        drawer.close()
        if(target.dataset.layer){
          target.click()
          by('earth').focus({preventScroll:true})
        }else if(target.dataset.tool){
          by('openTools').focus({preventScroll:true})
          if(target.getAttribute('aria-pressed')!=='true')target.click()
          if(target.dataset.tool!=='terrain'){
            const title=by('geoToolTitle')
            title.tabIndex=-1
            title.focus({preventScroll:true})
          }
        }else target.click()
      }
      section.append(button)
      count++
    }
    if(section.childElementCount>1)results.append(section)
  }
  if(browsingLayers){
    group('Vælg kortlag',[...layers.children].map(node=>[node,node.textContent]))
  }else{
    for(const [label,keys] of groups)group(label,keys.map(key=>{
      const node=tools.querySelector('[data-tool="'+key+'"]')
      return [node,node?.title,hints[key]]
    }))
    group('Visning',[[by('openArchive'),'Satellitarkiv','Sammenlign to billeddatoer'],[by('openPlaces'),'Gemte udsnit','Find, gem eller del et sted']])
  }
  by('drawerMessage').textContent=count?(query?count+' resultater':''):'Ingen resultater. Prøv et andet ord.'
}
function openDrawer(isLayers){
  browsingLayers=isLayers
  by('drawerHeading').textContent=isLayers?'Kortlag':'Værktøjer'
  search.hidden=isLayers
  search.value=''
  renderDrawer()
  drawer.showModal()
  const first=results.querySelector('[aria-current]')||results.querySelector('button')
  if(isLayers)first?.focus()
  else if(matchMedia('(pointer:fine)').matches)search.focus()
}
by('openTools').onclick=()=>openDrawer(false)
by('openLayers').onclick=()=>openDrawer(true)
by('closeDrawer').onclick=()=>drawer.close()
drawer.addEventListener('click',e=>{
  if(e.target!==drawer)return
  const r=drawer.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close()
})
search.oninput=renderDrawer
search.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='Enter'){
    e.preventDefault()
    const first=results.querySelector('button')
    if(e.key==='Enter')first?.click()
    else first?.focus()
  }
}
by('earth').addEventListener('keydown',e=>{
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='f'){
    e.preventDefault()
    by('pointSearch').click()
  }
})
by('earth').setAttribute('aria-keyshortcuts','F')
by('openPlaces').title='Find, gem og del steder · F med fokus på kortet'

// The heading follows the actual layer and its filters. A coverage count
// never stands in for freshness, and an unavailable feed is not a zero.
function updateContext(){
  const current=layers.querySelector('[aria-current=true]')
  if(!current)return
  const key=current.dataset.layer
  const layerButton=by('openLayers')
  layerButton.querySelector('span').textContent=current.textContent
  layerButton.setAttribute('aria-label',current.textContent+' · Skift kortlag')
  const compact={
    marked:'Planlagte åbningstider',nyhedskort:'Udgiversteder · ikke hændelser',
    skibsruter:by('timeStrip').hidden?'Passager · 7 dage':'Passager · '+by('timeLabel').textContent,
    forsyning:by('timeStrip').hidden?'Estimeret import · ton pr. uge':'Import i ton · '+by('timeLabel').textContent,
    energi:['Olie · mio. tønder','Naturgas · mia. kubikfod','Fyldningsgrad · %'][Number(by('layerFilters').querySelector('[aria-pressed=true]')?.dataset.choice||0)],
    centralbanker:'Senest registrerede rentebeslutning',afvigelser:'Modelscore · point',geopolitik:'Aktuel vurdering sat på pause'
  }
  const context=by('layerContext')
  const title=document.createElement('b')
  title.textContent=current.textContent
  const note=by('layerNote').textContent
  const failed=key!=='marked'&&/kunne ikke hente|kan ikke hente|fejl ved hentning/i.test(note)
  context.replaceChildren(title,failed?'Udtrækket kunne ikke hentes':compact[key]||'')
}
const observer=new MutationObserver(updateContext)
observer.observe(layers,{subtree:true,attributes:true,attributeFilter:['aria-current'],childList:true})
for(const id of ['timeLabel','layerFilters','layerNote'])observer.observe(by(id),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']})
updateContext()
window.addEventListener('hashchange',()=>{if(drawer.open)drawer.close()})

// Keep the actual toolbar as an inline, keyboard-accessible directory below
// the globe. Bring the map back when an inline or drawer action opens a tool.
new MutationObserver(()=>{
  if(field.classList.contains('gs-active')){
    by('worldBoard').scrollIntoView({block:'start',behavior:'instant'})
  }else if(tools.contains(document.activeElement)){
    document.activeElement.scrollIntoView({block:'nearest',behavior:'instant'})
  }
}).observe(field,{attributes:true,attributeFilter:['class']})
