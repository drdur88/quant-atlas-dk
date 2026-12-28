import {placeLink,sharedPlace} from './globe-places.mjs?v=736'
import {encodeDetail,normalizeDetail} from './globe-detail-model.mjs?v=731'

// A shared analysis is a public view, never a dump of preferences, storage or API responses.
const keys={
  time:['layer','at','id'],coverage:['at','id','now'],impact:['id','date','market'],
  radar:['at','region'],xai:['id'],weather:['lat','lon','layer','hour','event','date','spot'],
  traffic:['lat','lon','kind','hub','moving','estimate','track'],
  flows:['tab','group','dir','prior','id'],scenario:['id','closed','days','divert','knots']
}
export function publicParams(tool,state){
  const out={}
  if(!Object.hasOwn(keys,tool)||!state||typeof state!=='object')return out
  for(const key of keys[tool]){
    const v=state[key]
    if(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<9e15)out[key]=v
    else if(typeof v==='boolean')out[key]=v
    else if(typeof v==='string'&&/^[\p{L}\p{M}0-9 ,:./+_@~-]{1,90}$/u.test(v)&&!['constructor','prototype','__proto__'].includes(v))out[key]=v
  }
  return out
}
export function analysisLink(href,view,tool,state,detail){
  const base=placeLink(href,view)
  if(!base||!Object.hasOwn(keys,tool))return ''
  const link=new URL(base)
  link.searchParams.set('tool',tool)
  link.searchParams.set('qa',JSON.stringify(publicParams(tool,state)))
  if(detail&&typeof detail==='object')link.searchParams.set('detail',encodeDetail(normalizeDetail(detail)))
  return link.href
}
export function sharedAnalysis(href){
  try{
    const view=sharedPlace(href)
    const p=new URL(href).searchParams,tool=p.get('tool'),raw=p.get('qa')
    if(!view||!Object.hasOwn(keys,tool)||!raw||raw.length>1400)return null
    return {view,tool,params:publicParams(tool,JSON.parse(raw))}
  }catch{return null}
}
export function openShare(map,tool,title,state){
  const mode=document.querySelector('#viewModes [aria-pressed=true]')?.dataset.view||'earth'
  const view={...map.view,layer:location.hash||'#marked',mode,satellite:map.satellite||''}
  const link=analysisLink(location.href,view,tool,state,map.detail)
  if(!link){window.toast?.('Kortudsnittet kan ikke deles.');return}
  const dialog=document.createElement('dialog')
  dialog.id='geoSharing'
  dialog.setAttribute('aria-labelledby','qaShareTitle')
  dialog.innerHTML='<form method="dialog"><h2 id="qaShareTitle"></h2><p></p><input aria-label="Analyselink" readonly><div><button>Luk</button><button type="button" data-copy>Kopiér link</button></div><small role="status"></small></form>'
  const field=dialog.querySelector('input'),status=dialog.querySelector('small')
  dialog.querySelector('h2').textContent='Del · '+title
  const saved=['time','radar','impact'].includes(tool)||(tool==='coverage'&&state.now!=='1')
  dialog.querySelector('p').textContent='Modtageren får dit kortudsnit og dine valgte indstillinger. '+(saved?'Den valgte dato følger med, så længe den findes i arkivet.':'Aktuelle data hentes på ny og kan ændre sig. Lokale spor og private noter deles ikke.')
  field.value=link
  field.onfocus=()=>field.select()
  dialog.querySelector('[data-copy]').onclick=async()=>{
    try{await navigator.clipboard.writeText(link);status.textContent='Linket er kopieret.'}
    catch{field.focus();field.select();status.textContent='Kopiér det markerede link.'}
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
