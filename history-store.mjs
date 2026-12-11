// An archive consists of an independent checkpoint and ordered deltas.
// Recorded time (run.at) stays distinct from the period a value describes.
const valid=t=>Number.isSafeInteger(t)&&Math.abs(t)<=8640000000000000
export const monthKey=t=>new Date(t).toISOString().slice(0,7)

// Revised entries are [timestamp, new value, old value]. Removed entries
// include observations that simply rolled outside the source's data window.
export function diffPoints(before,after) {
  const prior = new Map(before)
  const added = [], revised = []
  for (const [t,v] of after) {
    if (!prior.has(t)) added.push([t,v])
    else if (prior.get(t)!==v) revised.push([t,v,prior.get(t)])
    prior.delete(t)
  }
  return {added,revised,removed:[...prior]}
}

function apply(state,run,ids){
  for(const patch of run.changes){
    const {id,label,unit}=patch
    if(!Number.isSafeInteger(id)||id<1)throw Error('Ugyldig serie')
    if(ids&&!ids.has(id))continue
    if(patch.drop){state.delete(id);continue}
    if(label!==undefined){
      if(typeof label!=='string'||typeof unit!=='string')throw Error('Ugyldig seriedefinition')
      const feed={id,label,unit,values:new Map()}
      for(const field of ['kind','seriesType'])if(typeof patch[field]==='string')feed[field]=patch[field]
      state.set(id,feed)
    }
    const feed=state.get(id)
    if(!feed)throw Error('Ukendt basisserie')
    if('success' in patch)feed.success=patch.success
    if('status' in patch)feed.status=patch.status
    for(const t of patch.remove||[])feed.values.delete(t)
    for(const block of patch.blocks||[]){
      const [start,step]=block
      if(!valid(start)||!Number.isSafeInteger(step)||step<0||block.length<3||(!step&&block.length>3))
        throw Error('Ugyldigt interval')
      for(let i=2;i<block.length;i++){
        const value=block[i],time=start+(i-2)*step
        if(!Number.isFinite(value)||!valid(time))throw Error('Ugyldig arkivværdi')
        feed.values.set(time,value)
      }
    }
  }
}

function* snapshots(archive,ids,from,to,excludeFuture){
  if(archive?.version!==1||!Array.isArray(archive.runs))throw Error('Ukendt arkivformat')
  if(archive.runs.some((run,i)=>!valid(run.at)||i>0&&archive.runs[i-1].at>=run.at))
    throw Error('Ugyldig tidslinje')
  const wanted=ids?new Set(ids):null,state=new Map()
  for(const run of archive.runs){
    if(run.at>to)break
    apply(state,run,wanted)
    if(run.at<from)continue
    const feeds=[...state.values()].map(({values,...fields})=>({
      ...fields,points:[...values].filter(([t])=>!excludeFuture||t<=run.at).sort((a,b)=>a[0]-b[0])
    })).sort((a,b)=>a.id-b.id)
    yield {now:run.at,feeds}
  }
}

// Replay reconstructs the exact original payload, even a dated forecast.
// Forward evaluations must instead exclude observations after recording time.
export function snapshotAt(archive,cutoff){
  if(archive?.version!==1||!Array.isArray(archive.runs)||!(Number.isFinite(cutoff)||cutoff===Infinity))
    throw Error('Ukendt arkivformat eller tidspunkt')
  const last=archive.runs.findLast(r=>r.at<=cutoff)?.at??Infinity
  return snapshots(archive,null,last,cutoff,false).next().value??null
}
export function iterateArchive(archive,ids){
  return snapshots(archive,ids,-Infinity,Infinity,true)
}

export function validateIndex(index){
  if(index?.version!==1||!Array.isArray(index.months)||!index.months.length)
    throw Error('Ukendt historikformat')
  let previous=null
  for(const m of index.months){
    if(!valid(m.first)||!valid(m.last)||m.first>m.last||m.key!==monthKey(m.first)||m.key!==monthKey(m.last)
      ||!/^\d{4}-\d\d$/.test(m.key)||!Number.isSafeInteger(m.count)||m.count<1
      ||m.previous!==(previous?.last??null)||previous&&previous.key>=m.key||!/^[a-f0-9]{64}$/.test(m.sha256))
      throw Error('Ugyldig måned eller manglende arkivled')
    previous=m
  }
  return index.months
}

export async function verifyMonth(archive,m){
  const runs=archive?.runs
  if(archive?.version!==1||!Array.isArray(runs)||runs.length!==m.count||runs[0]?.at!==m.first||runs.at(-1)?.at!==m.last||
    runs.some((r,i)=>!valid(r.at)||!Array.isArray(r.changes)||i>0&&runs[i-1].at>=r.at))
    throw Error('Ufuldstændig arkivmåned '+m.key)
  // The writer and reader hash the canonical JSON, independent of line endings.
  if(!globalThis.crypto?.subtle)throw Error('Kan ikke kontrollere historikkens integritet')
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(archive)))
  const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  if(hex!==m.sha256)throw Error('Uoverensstemmelse i historik '+m.key)
  return archive
}

// Fetch the directory once. Load only relevant months, never a global history
// file. Multiple requests during one visit can reuse an in-flight download.
export async function openHistory({request=fetch,base='./history/',signal}={}){
  async function load(name){
    const timeout=AbortSignal.timeout(20000)
    const resp=await request(base+name+'.json',{cache:'no-cache',signal:signal?AbortSignal.any([signal,timeout]):timeout})
    if(!resp.ok)throw Error('Kunne ikke hente historik '+name)
    return resp.json()
  }
  const months=validateIndex(await load('index'))
  const first=months[0].first,last=months.at(-1).last
  const files=new Map()
  function month(m){
    if(!files.has(m.key)){
      files.set(m.key,load(m.key).then(a=>verifyMonth(a,m)).catch(error=>{files.delete(m.key);throw error}))
      if(files.size>8)files.delete(files.keys().next().value)
    }
    return files.get(m.key)
  }
  async function at(cutoff=Infinity){
    if(!Number.isFinite(cutoff)&&cutoff!==Infinity)throw RangeError('Ugyldigt tidspunkt')
    const m=months.findLast(m=>m.first<=cutoff)
    return m?snapshotAt(await month(m),cutoff):null
  }
  async function loadMonth(key){
    const m=months.find(m=>m.key===key)
    if(!m)throw RangeError('Ukendt arkivmåned')
    return month(m)
  }
  function relevant(from,to){
    if(!(from<=to))throw RangeError('Ugyldig periode')
    if(to<first)return []
    const offset=Math.max(0,months.findLastIndex(m=>m.first<from))
    return months.slice(offset).filter(m=>m.first<=to)
  }
  // The first result may be one pre-registration snapshot. No observations
  // are emitted before the initial checkpoint, or after the requested cutoff.
  async function* vintages(from=-Infinity,to=Infinity,ids){
    for(const m of relevant(from,to)){
      const a=await month(m)
      const floor=a.runs.findLast(r=>r.at<from)?.at??from
      yield* snapshots(a,ids,floor,to,true)
    }
  }
  async function archive(from=-Infinity,to=Infinity,id){
    const runs=[],active=new Set()
    for(const m of relevant(from,to)){
      for(const run of (await month(m)).runs){
        if(run.at>to)break
        const changes=run.changes.filter(x=>id==null||x.id===id)
        if(run.at===m.first){
          const live=new Set(changes.map(x=>x.id))
          for(const stale of active)if(!live.has(stale))changes.push({id:stale,drop:true})
        }
        for(const x of changes)if(x.drop)active.delete(x.id);else active.add(x.id)
        runs.push({at:run.at,changes})
      }
    }
    return {version:1,runs}
  }
  async function firstObservations(id,{since=-Infinity,until=Infinity,label,unit}={}){
    const seen=new Map()
    for await(const v of vintages(since,until,[id])){
      const f=v.feeds[0]
      if(f?.status!=='ok'||label!=null&&f.label!==label||unit!=null&&f.unit!==unit)continue
      for(const [time,value] of f.points){
        if(time>=since&&!seen.has(time))seen.set(time,{time,value,recorded:v.now})
      }
    }
    return [...seen.values()].sort((a,b)=>a.time-b.time)
  }
  return {first,last,months,loadMonth,at,vintages,archive,firstObservations}
}
