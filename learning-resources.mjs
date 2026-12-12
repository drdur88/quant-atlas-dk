import {byTopic,paths,url} from './learning-model.mjs'
import {lessons,courses} from './learning-links.mjs'

export const resources=[...courses,...lessons]
export const byLesson=new Map(lessons.map(item=>[item.id,item]))
export const languages={DA:'Dansk',EN:'Engelsk'}
export const formats=[...new Set(resources.map(r=>r.type))].sort((a,b)=>a.localeCompare(b,'da'))
export const resourceUrl=p=>'#learning-paths/resources'+(p?'/'+p.id:'')
export const subjects=r=>r.topics||[r.id]
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ø','o').replaceAll('æ','ae')
const keywords={
  makro:'makroøkonomi pengepolitik',rente:'renter nutidsværdi',obligationer:'renter bonds fixed income',
  rentefoelsomhed:'renter duration',afkast:'aktier',statistik:'matematik',xai:'forklarlig AI explainable AI',
  tidsserier:'quant time series',regression:'quant CAPM',ml:'AI machine learning',backtest:'quant backtesting',
  dcf:'værdiansættelse valuation',multipler:'værdiansættelse valuation',hedging:'hedge afdækning'
}
const index=new Map(resources.map(r=>[r,normalize([
  r.title,r.provider,r.hint,r.type,languages[r.lang],...subjects(r).flatMap(id=>[id,byTopic.get(id).title,keywords[id]])
].join(' ')).split(/[^a-z0-9]+/)]))

export function filterResources({track,lang,format,term=''}={}){
  const words=normalize(term).trim().split(/[^a-z0-9]+/).filter(Boolean)
  // Under a track, keep the same learning order as its map.
  const pool=track?[...track.ids.map(id=>byLesson.get(id)),...courses.filter(r=>r.topics.some(id=>track.ids.includes(id)))]:resources
  return pool.filter(r=>(!lang||r.lang===lang)&&(!format||r.type===format)&&words.every(w=>index.get(r).some(token=>w.length<3?token===w:token.includes(w))))
}

export function linkedLesson(item,track){
  const id=track?track.ids.find(k=>subjects(item).includes(k)):subjects(item)[0]
  const p=track||paths.find(x=>x.kind==='skill'&&x.ids.includes(id))||paths.find(x=>x.ids.includes(id))
  return {title:byTopic.get(id).title,href:url(p,id)}
}
