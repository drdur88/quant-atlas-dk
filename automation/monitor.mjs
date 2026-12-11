// Public state transitions only. No private thresholds, journal data or contact information.
import {readFile,writeFile,rename,rm} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {digest} from '../radar-data.mjs'

const read=async file=>{
  try{return JSON.parse(await readFile(file,'utf8'))}
  catch(error){if(error.code!=='ENOENT')throw error;return null}
}

function corrections(before,after,at){
  // Count revised values at identical observation times. Window expiry
  // and a normal append are not revisions. Keep the latest example.
  const values=new Map(before?.points||[])
  let time=-Infinity,change=null,count=0
  for(const [t,value] of after.points){
    if(t>at||!values.has(t)||values.get(t)===value)continue
    count++
    if(t>time){
      time=t
      change={time:t,from:values.get(t),to:value}
    }
  }
  return count?{...change,count}:null
}
const edge=s=>({time:s.time,value:s.value,status:s.status,score:s.score,flag:s.flag})
const validTime=t=>Number.isSafeInteger(t)&&t>=0&&t<8.64e15

export function buildMonitor(previous,status,before=null,limit=4000){
  const at=status?.now
  if(!validTime(at)||!Array.isArray(status.feeds)||!status.feeds.length||!Number.isInteger(limit)||limit<1)
    throw Error('Tomt eller ugyldigt udtræk')
  if(previous&&(previous.version!==1||!validTime(previous.at)||previous.at>at||!Array.isArray(previous.state)||!Array.isArray(previous.changes)))
    throw Error('Ugyldig tidslinje i overvågningen')
  const baseline=new Map((previous?.state||[]).map(r=>[r.id,r]))
  const old=new Map((before?.now===previous?.at?before?.feeds||[]:[]).map(r=>[r.id,r]))
  const scores=new Map((status.radar?.now===at&&Array.isArray(status.radar.signals)?status.radar:digest(status)).signals.map(row=>[row[0],row]))
  const state=new Map(),add=[]
  for(const f of status.feeds){
    if(!Number.isSafeInteger(f.id)||state.has(f.id)||typeof f.label!=='string'||typeof f.unit!=='string'||typeof f.status!=='string'||!Array.isArray(f.points))
      throw Error('Ugyldig eller gentagen kilde')
    let time=null,value=null
    for(const [t,v] of f.points){
      if(!validTime(t)||!Number.isFinite(v))throw Error('Ugyldig observation')
      if(t<=at&&(time===null||t>time)){time=t;value=v}
    }
    const row=scores.get(f.id)
    const hasScore=time!==null&&row?.[1]===time&&Number.isFinite(row[2])
    const current={id:f.id,label:f.label,unit:f.unit,time,value,status:f.status==='ok'&&time===null?'pending':f.status,
      score:hasScore?row[2]:null,flag:hasScore&&!!row[3]}
    state.set(f.id,current)
  }
  for(const [id,prev] of baseline){
    if(!state.has(id))state.set(id,{...prev,status:'missing'})
    const curr=state.get(id)
    // A definition change starts a new baseline, never a cross-unit comparison.
    if(curr.unit!==prev.unit||curr.label!==prev.label)continue
    // Retain the last observation through an outage. Losing an entire series
    // must not create another alert for an unchanged score on recovery.
    if(curr.time===null&&prev.time!==null)Object.assign(curr,{...edge(prev),status:curr.status})
    let edit=old.has(id)?corrections(old.get(id),status.feeds.find(f=>f.id===id)||{points:[]},at):null
    if(!edit&&prev.time!==null&&prev.time===curr.time&&prev.value!==curr.value)
      edit={time:curr.time,from:prev.value,to:curr.value,count:1}
    if(edit||Object.keys(edge(curr)).some(k=>curr[k]!==prev[k]))
      add.push({at,id,label:curr.label,unit:curr.unit,from:edge(prev),to:edge(curr),edit})
  }
  const rows=[...state.values()].sort((a,b)=>a.id-b.id)
  if(previous?.at===at){
    if(JSON.stringify(previous.state)!==JSON.stringify(rows)||add.length)throw Error('Modstridende udtræk på samme tidspunkt')
    return previous
  }
  let changes=[...(previous?.changes||[]),...add]
  let since=previous?.since??at
  // Drop entire batches to avoid presenting a fraction of a refresh.
  while(changes.length>limit&&changes[0].at!==at){
    since=changes[0].at
    changes=changes.filter(c=>c.at>since)
  }
  return {version:1,at,since,state:rows,changes}
}

export async function refreshMonitor({status},{file='monitor.json',statusFile='status.json'}={}){
  const next=buildMonitor(await read(file),status,await read(statusFile))
  const tmp=file+'.'+randomUUID()+'.tmp'
  try{
    await writeFile(tmp,JSON.stringify(next)+'\n',{flag:'wx'})
    await rename(tmp,file)
  }finally{await rm(tmp,{force:true})}
  return next
}
