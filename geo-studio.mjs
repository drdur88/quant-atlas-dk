import {sharedAnalysis,openShare} from './geo-share.mjs?v=800'
import {sharedPlace} from './globe-places.mjs?v=800'

const tools=[
 ['time','Tidsmaskine','M3 11a9 9 0 1 1 2.8 7M3 5v6h6M12 7v5l3 2'],
 ['traffic','Trafik','M3 13v-2l7-3 1-5q1-3 2 0l1 5 7 3v2l-7-1v6l3 2v1l-5-1-5 1v-1l3-2v-6Z'],
 ['coverage','Dækning','M3 19h2v-3H3zM8 19h2v-7H8zM13 19h2V8h-2zM18 19h2V4h-2z'],
 ['weather','Vejr','M6 17a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6H6M7 20v1m5-1v1m5-1v1'],
 ['impact','Trafikanalyse','M3 19h18M3 4v15M6 14l4-6 4 4 6-8M16 4h4v4'],
 ['radar','Georadar','M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12 20 4M12 12h.1'],
 ['flows','Handel','M3 8h17l-5-5M21 16H4l5 5'],
 ['scenario','Scenarier','M4 13h7c5 0 0-8 9-8l-3-3M20 5l-3 3M11 13c5 0 0 6 9 6l-3-3M20 19l-3 3M4 13h.1'],
 ['xai','Forklar AI','M3 4v16h18M7 15l4-5 4 2 5-7M15 5h5v5'],
 ['terrain','3D-terræn','M2 19 9 5l4 7 3-5 6 12ZM6 11l3 2 2-3']
]
const $=id=>document.getElementById(id)
const registry=new Map(tools.map(([id,label])=>[id,label]))
export function setupStudio(map,{load,prepare,finish}){
  const tabs=$('geoTools'),station=$('geoStation'),body=$('geoContent'),badge=$('geoBadge'),min=$('geoMin')
  let key='',generation=0,cleanup,started=false,fromDrawer=false
  const compact={coverage:'Dækning',weather:'Vejr',impact:'Analyse',time:'Tid',traffic:'Trafik',radar:'Radar',flows:'Handel',scenario:'Scenarie',xai:'AI',terrain:'3D'}
  tabs.innerHTML=tools.map(([id,label,d])=>'<button type="button" data-tool="'+id+'" title="'+label+'" '+(id==='terrain'?'aria-haspopup="dialog"':'aria-controls="geoStation" aria-pressed="false"')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg><span>'+label+'</span><span class="gs-short">'+compact[id]+'</span></button>').join('')
  function query(id){
    if(location.protocol==='file:')return
    const u=new URL(location.href)
    u.searchParams.delete('qa')
    if(id)u.searchParams.set('tool',id)
    else u.searchParams.delete('tool')
    if(u.href!==location.href)history.replaceState(history.state,'',u.href)
  }
  function fold(folded){
    station.classList.toggle('gs-folded',folded)
    min.setAttribute('aria-expanded',String(!folded))
    min.title=folded?'Vis panel':'Fold panel sammen'
    min.setAttribute('aria-label',min.title)
    min.textContent=folded?'+':'−'
  }
  function close(focus=false,keepLink=false){
    if(!key)return
    const last=key
    key='';generation++
    cleanup?.();cleanup=null
    body.replaceChildren()
    map.plot(null)
    station.hidden=badge.hidden=true
    finish()
    $('geoField').classList.remove('gs-active')
    tabs.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
    if(focus){
      const target=fromDrawer?$('openTools'):tabs.querySelector('[data-tool="'+last+'"]')
      target?.focus({preventScroll:true})
      if(fromDrawer)target?.scrollIntoView({block:'nearest',behavior:'instant'})
    }
    fromDrawer=false
    if(!keepLink)query('')
  }
  async function open(id,params={},shared=null,drawer=document.activeElement===$('openTools')){
    if(!registry.has(id))return
    if(id==='terrain'){
      try{
        const {openTerrain}=await import('./geo-terrain.mjs?v=739')
        if(!document.querySelector('dialog[open]')&&!$('worldBoard').hidden&&document.body.classList.contains('globe-home'))openTerrain(map.view,view=>map.fly(view))
      }catch{window.toast?.('3D-visningen kunne ikke åbnes. Indlæs siden igen.')}
      return
    }
    // Keep the initiating control when one analysis links to another. The
    // drawer delegates to the inline buttons, which may be below the fold.
    close(false,!!shared)
    fromDrawer=drawer
    map.holdView()
    prepare()
    key=id
    $('geoShare').disabled=true
    const current=++generation
    if(!shared)query(id)
    const button=tabs.querySelector('[data-tool="'+id+'"]')
    button.setAttribute('aria-pressed','true')
    if(!fromDrawer)button.scrollIntoView({block:'nearest',inline:'nearest'})
    station.hidden=badge.hidden=false
    fold(false)
    $('geoField').classList.add('gs-active')
    badge.textContent=$('geoToolTitle').textContent=registry.get(id)
    const root=document.createElement('div')
    root.className='gs-'+id
    body.replaceChildren(root)
    root.textContent='Henter visning…'
    body.scrollTop=0
    map.plot({points:[]})
    try{
      const data=async name=>{
        const r=await fetch('./'+name+'.json',{cache:'no-store',signal:AbortSignal.timeout(20000)})
        if(!r.ok)throw Error('Missing data')
        return r.json()
      }
      const [mod,world,status,history]=await Promise.all([
        id==='traffic'?import('./geo-traffic.mjs?v=800'):
        id==='coverage'?import('./geo-coverage.mjs?v=800'):
        id==='weather'?import('./geo-weather.mjs?v=800'):
        id==='impact'?import('./geo-impact.mjs?v=800'):
        id==='flows'||id==='scenario'?import('./geo-flows.mjs?v=800'):import('./geo-lens.mjs?v=800'),
        ['flows','scenario','radar','impact'].includes(id)?load():null,
        ['xai','flows','scenario'].includes(id)?window.radarStatus||data('status'):null,
        ['time','radar'].includes(id)?data('history/globe'):['coverage','impact'].includes(id)?data('history/'+id):null
      ])
      if(current!==generation)return
      const init={coverage:mod.mountCoverage,weather:mod.mountWeather,impact:mod.mountImpact,traffic:mod.mountTraffic,scenario:mod.mountScenario,flows:mod.mountFlows,time:mod.mountTime,radar:mod.mountRadar,xai:mod.mountXai}[id]
      root.replaceChildren()
      const valid=()=>current===generation
      // Mounting an analysis must never fly to its first/default result.
      // The place router already applied any shared camera before we loaded.
      let mounting=true
      cleanup=init(root,{world,status,history,params,view:()=>map.view,close:()=>valid()&&close(true),open:(k,p)=>valid()&&open(k,p,null,drawer),
        fly:p=>{if(valid()&&!mounting)map.fly(p)},
        badge:label=>{if(valid())badge.textContent=label},
        plot:overlay=>{if(valid())map.plot(overlay||{points:[]})}})
      mounting=false
      if(shared&&valid()){
        const display=cleanup?.share?.()||{}
        if((params.at&&display.at!==params.at)||(params.date&&display.date!==params.date)){
          window.toast?.('Tidspunktet er uden for arkivet. Kontrollér den viste dato.')
        }
      }
      $('geoShare').disabled=false
      if(matchMedia('(max-width: 899px)').matches)requestAnimationFrame(()=>{
        if(valid())$('geoField').scrollIntoView({block:'start',behavior:'instant'})
      })
    }catch(error){
      if(current!==generation)return
      console.warn('Kortværktøj',id,error.message)
      root.innerHTML='<p>Visningen kunne ikke hentes. Kontrollér forbindelsen, og prøv igen.</p><button class="gs-action">Prøv igen</button>'
      root.querySelector('button').onclick=()=>open(id,params,shared,drawer)
    }
  }
  tabs.onclick=e=>{
    const id=e.target.closest('[data-tool]')?.dataset.tool
    if(!id)return
    if(key===id)close()
    else open(id)
  }
  $('geoShare').onclick=()=>openShare(map,key,registry.get(key),cleanup?.share?.()||{})
  $('geoExit').onclick=()=>close(true)
  min.onclick=()=>fold(!station.classList.contains('gs-folded'))
  document.addEventListener('keydown',e=>{
    if(!e.defaultPrevented&&key&&e.key==='Escape'&&!document.querySelector('dialog[open],#globeBox.enlarged')){e.preventDefault();close(true)}
  })
  $('layers').addEventListener('click',()=>close())
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-open-tool]')
    if(!trigger||$('worldBoard').hidden)return
    trigger.closest('dialog')?.close()
    if($('globeBox').classList.contains('enlarged'))$('expandEarth').click()
    open(trigger.dataset.openTool,{id:trigger.dataset.series})
  })
  return {close:()=>close(),start(){
    if(started)return
    started=true
    const params=new URL(location.href).searchParams,id=params.get('tool')
    if(!registry.has(id))return
    const shared=sharedAnalysis(location.href)
    // Malformed imported analyses must not fall through to a full live tool
    // request for an unrelated default location. Plain ?tool= links remain valid.
    if(params.has('qa')&&!shared||params.has('globe')&&!sharedPlace(location.href)){
      query('');window.toast?.('Analyselinket er ufuldstændigt eller ugyldigt. Åbn værktøjet manuelt.');return
    }
    open(id,shared?.params||{},shared)
  }}
}
