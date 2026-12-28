import {readFile,writeFile} from 'node:fs/promises'
import {categories,checkTimeline,coverage,dateKey} from '../geo-history.mjs'
import {mapScores} from '../radar-data.mjs'

export function appendFrame(doc,{world,status,at=status.now,commit}){
  if(!Number.isSafeInteger(at)||!world||!status||status.now>at||doc.frames.at(-1)?.at>at)throw Error('Out of order globe archive')
  const rows=[]
  for(const kind of Object.keys(categories)){
    for(const entry of world[kind]?.items||[]){
      const {id,name,lat,lon,date,value,unit,detail,cached}=entry
      if(!id||!name||!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(Date.parse(date))||Date.parse(date)>at)continue
      if(kind==='banks'?!detail:!Number.isFinite(value))continue
      const key=kind+'/'+id
      const place=[kind,name,lon,lat,unit||'']
      // A change of coordinates, label or unit creates a new series.
      const prev=doc.places[key],same=!prev||JSON.stringify(prev)===JSON.stringify(place)
      const ref=same?key:key+'@'+JSON.stringify(place)
      doc.places[ref]=place
      rows.push([ref,date,kind==='banks'?detail:value,cached?1:0])
    }
  }
  const scores=mapScores(status).map(p=>[p.id,p.name,p.lon,p.lat,+p.value.toFixed(2),p.rows[0].label,p.date])
  const frame={at,commit,rows,scores,news:coverage(world.news,at)}
  if(doc.frames.length&&dateKey(doc.frames.at(-1).at)===dateKey(at))doc.frames.pop()
  doc.frames.push(frame)
  doc.frames=doc.frames.slice(-180)
  return checkTimeline(doc)
}
export async function publishGlobe(results,path='history/globe.json'){
  const doc=JSON.parse(await readFile(path,'utf8'))
  appendFrame(checkTimeline(doc),results)
  await writeFile(path,JSON.stringify(doc)+'\n')
  console.log('Globe archive:',doc.frames.length,'daily snapshots')
}
