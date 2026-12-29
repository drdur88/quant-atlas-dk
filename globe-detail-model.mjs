// Display settings only: never alter or persist source datasets.
export const DETAIL_VERSION='7.3'
export const DETAIL_KEY='quantatlas.globe-detail.v1'
export const fields=['labels','points','routes','grid','atmosphere','imagery','motion']
const levels=['auto','low','medium','high','off']
const defaults=Object.freeze({labels:'auto',points:'auto',routes:'medium',grid:'medium',atmosphere:'medium',imagery:'auto',motion:'medium'})
export const presets=Object.freeze({
  auto:defaults,
  clean:Object.freeze({...defaults,labels:'off',points:'low',routes:'off',grid:'off',atmosphere:'high',imagery:'auto',motion:'off'}),
  research:Object.freeze({...defaults,labels:'high',points:'high',routes:'high',grid:'high',atmosphere:'low',imagery:'high',motion:'off'}),
  light:Object.freeze({...defaults,labels:'low',points:'low',routes:'low',grid:'off',atmosphere:'low',imagery:'off',motion:'off'})
})
export function normalizeDetail(raw={}){
  return Object.fromEntries(fields.map(k=>[k,levels.includes(raw?.[k])?raw[k]:defaults[k]]))
}
// A master level is an explicit choice of display settings; Auto and manual
// edits remain separate. Changing zoom never re-applies a master level.
export const masterLevels=Object.freeze([
  Object.freeze({name:'Ren klode',settings:presets.clean}),
  Object.freeze({name:'Let',settings:presets.light}),
  Object.freeze({name:'Balanceret',settings:Object.freeze({...defaults,labels:'medium',points:'medium',motion:'low'})}),
  Object.freeze({name:'Analyse',settings:presets.research})
])
export function masterSettings(value){
  return Number.isInteger(value)&&value>=0&&value<masterLevels.length?normalizeDetail(masterLevels[value].settings):null
}
export function identifyMasterLevel(value){
  const n=normalizeDetail(value)
  const index=masterLevels.findIndex(({settings})=>fields.every(k=>settings[k]===n[k]))
  return index<0?null:index
}
export function markerVisibility(shown,total){
  if(!Number.isInteger(total)||total<0||!Number.isInteger(shown)||shown<0||shown>total)return null
  return {shown,total,hidden:total-shown,status:total===0?'empty':shown<total?'hidden':'all'}
}
export function identifyPreset(value){
  const n=normalizeDetail(value)
  return Object.entries(presets).find(([,v])=>fields.every(k=>v[k]===n[k]))?.[0]||'custom'
}
export function encodeDetail(value){
  const n=normalizeDetail(value)
  return fields.map(k=>levels.indexOf(n[k])).join('')
}
export function decodeDetail(value){
  if(typeof value!=='string'||!new RegExp('^[0-4]{'+fields.length+'}$').test(value))return null
  return normalizeDetail(Object.fromEntries(fields.map((k,i)=>[k,levels[Number(value[i])]])))
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function resolveDetail(raw,{zoom=1,width=800,height=450,moving=false}={}){
  const settings=normalizeDetail(raw)
  const compact=width<470, area=Math.max(1,width*height)
  const autoLevel=zoom>=6&&width>=440?'high':zoom>=2?'medium':'low'
  const val=k=>settings[k]==='auto'?autoLevel:settings[k]
  const labelLevel=val('labels'), pointLevel=val('points')
  const cap=labelLevel==='off'?0:labelLevel==='low'?(compact?3:6):labelLevel==='medium'?(compact?5:10):Math.min(compact?12:32,Math.max(10,Math.floor(area/16000)))
  const gap=pointLevel==='low'?44:pointLevel==='medium'?23:pointLevel==='high'?9:Infinity
  const maxPoints=pointLevel==='off'?0:pointLevel==='low'?Math.min(90,Math.max(6,Math.floor(area/1800))):pointLevel==='medium'?Math.min(360,Math.max(12,Math.floor(area/450))):Math.min(1500,Math.max(20,Math.floor(area/110)))
  const opacity={off:0,low:.30,medium:.70,high:1}
  return {settings,labelLevel,pointLevel,cap,pointGap:gap,maxPoints,
    labelGap:labelLevel==='high'?12:labelLevel==='low'?36:compact?26:17,
    grid:val('grid'),routes:opacity[val('routes')],atmosphere:opacity[val('atmosphere')],
    imagery:settings.imagery==='off'?false:settings.imagery==='low'?zoom>=15:settings.imagery==='high'?zoom>=3:zoom>=5,
    motion:val('motion')!=='off'&&!moving,motionLevel:val('motion'),compact}
}
// Coordinates in CSS pixels. Stable priority order, selected markers always
// survive even at Off. Grid occupancy keeps crowded areas readable.
export function thinPoints(points,{maxPoints,pointGap},isImportant=()=>false,clusterCounts=null){
  const result=[],cells=new Map()
  const key=p=>Math.floor(p.x/pointGap)+':'+Math.floor(p.y/pointGap)
  const important=new Set(points.filter(isImportant))
  for(const p of important){result.push(p);cells.set(key(p),p)}
  if(!maxPoints||!Number.isFinite(pointGap))return result
  const limit=Math.max(maxPoints,result.length)
  for(const p of points){
    if(important.has(p))continue
    if(result.length>=limit&&!clusterCounts)break
    const k=key(p)
    if(cells.has(k)){
      const leader=cells.get(k)
      if(clusterCounts)clusterCounts.set(leader,1+(clusterCounts.get(leader)||0))
      continue
    }
    if(result.length<limit){cells.set(k,p);result.push(p)}
  }
  return result
}
// Orthographic projection scale at map centre, not at the distorted limb.
export function centreScale(radius,maxPx=110){
  if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(maxPx)||maxPx<=0)return null
  const maxDistance=Math.asin(clamp(maxPx/radius,0,.7))*6371.0088
  if(maxDistance<=0)return null
  const base=10**Math.floor(Math.log10(maxDistance))
  const km=[5,2,1].map(n=>n*base).find(n=>n<=maxDistance)||base/2
  return {km,px:radius*Math.sin(km/6371.0088)}
}

// Geographic graticule: small steps on parallels keep their curves accurate.
export function gridLines(spacing=10){
  if(![5,10,30].includes(spacing))return {type:'MultiLineString',coordinates:[]}
  const coordinates=[]
  for(let lon=-180;lon<180;lon+=spacing){
    const line=[]
    for(let lat=-90;lat<=90;lat+=5)line.push([lon,lat])
    coordinates.push(line)
  }
  for(let lat=-90+spacing;lat<90;lat+=spacing){
    const line=[]
    for(let lon=-180;lon<=180;lon+=2.5)line.push([lon,lat])
    coordinates.push(line)
  }
  return {type:'MultiLineString',coordinates}
}
