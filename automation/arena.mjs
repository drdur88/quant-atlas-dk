// Predictions only. All raw observations and their revisions live in history/.
import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {arenaPoints,arenaScore} from '../radar-models.mjs'
import {ARENA_VERSION,settle} from '../radar-arena.mjs'

const empty=()=>({version:ARENA_VERSION,last:0,months:[],pending:[],skipped:{}})
export function advanceArena(previous,status,recorded){
  if(!Number.isSafeInteger(status?.now)||!Number.isSafeInteger(recorded)||recorded<status.now||
     !Array.isArray(status.feeds)||!status.feeds.length)throw Error('Ugyldigt dataudtræk til modelarena')
  const index=previous??empty()
  if(index.version!==ARENA_VERSION||recorded<index.last)throw Error('Ugyldig rækkefølge eller modelversion')
  const waiting=new Map(index.pending.map(p=>[p.id,p]))
  const skipped={...index.skipped}
  const rows=[]
  for(const feed of status.feeds){
    if(feed.status!=='ok')continue
    const points=arenaPoints(feed,status.now)
    const last=points.at(-1)
    if(!last)continue
    const old=waiting.get(feed.id)
    if(old){
      const same=old.unit===feed.unit&&old.label===feed.label
      if(same&&last[0]<=old.time)continue
      const i=points.findIndex(p=>p[0]===old.time)
      const next=points[i+1]
      // An absent anchor, revised definition, or delayed reporting period
      // cannot stand in for a genuine one-step post-registration outcome.
      if(same&&i>=0&&next&&next[0]>old.recorded)rows.push({...settle(old,next),settled:recorded})
      else skipped[feed.id]=(skipped[feed.id]||0)+1
      waiting.delete(feed.id)
    }
    const prediction=arenaScore(points)
    if(prediction)waiting.set(feed.id,{id:feed.id,label:feed.label,unit:feed.unit,recorded,...prediction})
  }
  const month=new Date(recorded).toISOString().slice(0,7)
  const months=rows.length?[...new Set([...index.months,month])]:[...index.months]
  return {index:{version:ARENA_VERSION,last:recorded,months,pending:[...waiting.values()],skipped},month,rows}
}

async function read(path){
  try{return JSON.parse(await readFile(path,'utf8'))}
  catch(e){if(e.code!=='ENOENT')throw e;return null}
}
async function store(file,data){
  const temp=file+'.'+randomUUID()+'.tmp'
  try{
    await writeFile(temp,JSON.stringify(data)+'\n',{flag:'wx'})
    await rename(temp,file)
  }finally{await rm(temp,{force:true})}
}

export async function appendArena(status,{dir='arena',clock=Date.now}={}){
  await mkdir(dir,{recursive:true})
  const file=join(dir,'index.json')
  const previous=await read(file)
  const {index,rows,month}=advanceArena(previous,status,clock())
  if(rows.length){
    const path=join(dir,month+'.json')
    const data=await read(path)
    if((!data&&previous?.months.includes(month))||(data&&data.version!==ARENA_VERSION))
      throw Error('Månedsfil mangler eller har en anden modelversion')
    const saved=data?.rows||[]
    const key=r=>r.id+'/'+r.recorded
    const existing=new Set(saved.map(key))
    await store(path,{version:ARENA_VERSION,rows:[...saved,...rows.filter(r=>!existing.has(key(r)))]})
  }
  await store(file,index)
  return index
}
