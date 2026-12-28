import {date,esc,notes} from './radar-common.mjs'
import {ranked} from './radar-data.mjs'

import {watchMonitor} from './radar-monitor.mjs'
import {snapshotWarning} from './radar-quality.mjs'

const $=id=>document.getElementById(id)
const tabs=[
  ['','Morgenblik','brief'],
  ['overblik','Mit dashboard','overblik'],
  ['sammenlign','Sammenlign','sammenlign'],
  ['agenter','Agentcenter','agenter'],
  ['analyser','Analyser','analyses'],
  ['afvigelser','Afvigelser','signals'],
  ['arena','Modelarena','arena'],
  ['test','Hypotesetest','test'],
  ['relationer','Sammenhænge','links'],
  ['netvaerk','Scenarier','network'],
  ['replay','Historik','replay'],
  ['ejerskab','Ejerændringer','filings'],
  ['forskning','Forskning','research'],
  ['portefoelje','Portefølje','portfolio'],
  ['overvaagning','Overvågning','monitor'],
  ['journal','Journal','journal']
]
const nav=$('rdTabs'),main=$('rdMain')
nav.innerHTML=tabs.map(([id,name])=>'<a href="#radar'+(id?'/'+id:'')+'">'+name+'</a>').join('')
const select=$('rdSelect')
for(const [id,name] of tabs)select.add(new Option(name,'#radar'+(id?'/'+id:'')))
select.onchange=()=>{location.hash=select.value}
let revision=0,cleanup,draft
const files=new Map()
function load(name,force){
  if(!files.has(name)||force||Date.now()-files.get(name).time>180000){
    const value=fetch('./'+name+'.json',{cache:'no-store',signal:AbortSignal.timeout(18000)})
      .then(resp=>{if(!resp.ok)throw Error(name);return resp.json()})
      .catch(()=>{files.delete(name);return null})
    files.set(name,{time:Date.now(),value})
  }
  return files.get(name).value
}
async function statusData(force){
  try{
    if(force)await readStatus()
    else await window.loadMeasurements()
    return window.radarStatus
  }catch{return null}
}
function record(entry){
  draft={...entry,href:entry.href||location.hash}
  location.hash='#radar/journal'+(entry.feedId?'/'+entry.feedId:'')
}
const map=async id=>{
  if(!await window.focusMapPoint(id))window.toast?.('Stedet er ikke med i dette udtræk.')
}
const decode=s=>{try{return decodeURIComponent(s)}catch{return ''}}
async function render(active,force=false){
  const run=++revision
  if(typeof cleanup==='function')cleanup()
  cleanup=null
  main.replaceChildren()
  if(!active)return
  const [path,...parts]=location.hash.split('/').slice(1).map(decode)
  const tab=tabs.find(([id])=>id===(path||''))||tabs[0]
  const [key,name,module]=tab
  select.selectedIndex=tabs.indexOf(tab)
  $('radar').dataset.view=key||'brief'
  // Only surface the related destinations in the horizontal tabs. The
  // compact selector also supports jumping directly across groups.
  const groups=[['overblik','sammenlign','portefoelje'],['','agenter','analyser','afvigelser','netvaerk','ejerskab','overvaagning'],['test','arena','relationer','replay','journal']]
  const siblings=groups.find(items=>items.includes(key))||[key]
  nav.hidden=siblings.length===1
  const prefill=key==='journal'?draft:undefined
  draft=null
  document.title=name+' · Radar · QuantAtlas'
  Array.from(nav.children).forEach((a,i)=>{
    a.hidden=!siblings.includes(tabs[i][0])
    if(tabs[i]===tab){
      a.setAttribute('aria-current','page')
      nav.scrollLeft+=a.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-a.offsetWidth)/2
    }else a.removeAttribute('aria-current')
  })
  $('rdAge').hidden=true
  $('rdDate').textContent='Henter data…'
  const root=document.createElement('div')
  root.className='rd-view'
  main.append(root)
  root.innerHTML='<div class="rd-empty" role="status">Indlæser '+name.toLocaleLowerCase('da')+'…</div>'
  try{
    const worldNeeded=!key||['netvaerk','portefoelje','overblik'].includes(key)
    const [page,status,world,energy,papers,filings,archive,research,maintenance]=await Promise.all([
      import('./radar-'+module+'.mjs?v=733'),statusData(force),
      worldNeeded?window.radarWorld(force).catch(()=>null):null,
      ['netvaerk','sammenlign'].includes(key)?load('energy',force):null,
      !key||key==='forskning'?load('papers',force):null,
      !key||key==='ejerskab'?load('filings',force):null,
      key==='replay'||key==='journal'||(!key&&notes().some(n=>n.forecast&&!n.result))?load('archive',force):null,
      ['analyser','agenter','overblik'].includes(key)?load('history/research',force):null,
      ['agenter','overblik'].includes(key)?load('history/maintenance',force):null
    ])
    if(run!==revision)return
    $('rdDate').textContent=status?'Dataudtræk · '+date(status.now,true)+' DK':'Markedsdata utilgængelige'
    const warning=status&&snapshotWarning(status.now)
    $('rdAge').hidden=!warning
    $('rdAge').textContent=warning||''
    if((!status&&['afvigelser','test','relationer'].includes(key))||(key==='netvaerk'&&!world)||(key==='forskning'&&!papers))
      throw Error('missing data')
    const ctx={status:status||{feeds:[]},world:world||{},energy,papers:papers||{items:[]},filings,archive,
      parts,record,map,prefill,research,maintenance,level:document.documentElement.dataset.level,signals:ranked(status)}
    root.replaceChildren()
    const result=await page.mount(root,ctx)
    if(run===revision)cleanup=result
    else if(typeof result==='function')result()
  }catch(error){
    if(run!==revision)return
    console.warn('Radar',error)
    root.innerHTML='<div class="rd-empty" role="alert"><h2>Kunne ikke åbne '+esc(name)+'</h2><p>Prøv at hente data igen, eller åbn en anden fane i Radar.</p><button class="rd-btn">Prøv igen</button></div>'
    root.querySelector('button').onclick=()=>render(true,true)
  }
}
$('rdRefresh').onclick=()=>render(true,true)
window.addEventListener('qa-level',()=>{
  // Other views (notably the journal) may contain unsaved work.
  if(!$('radar').hidden&&['agenter','analyser','sammenlign','overblik'].includes($('radar').dataset.view))render(true)
})
watchMonitor()
window.radarNotes=notes
window.radarRecord=record
window.switchRadar=render
render(!$('radar').hidden)
