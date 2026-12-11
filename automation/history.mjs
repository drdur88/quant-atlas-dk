// Called by the serialized refresh job. Only the current UTC month can grow.
// Months and their index are deployed in the same commit, never independently.
import {readFile, writeFile, mkdir, rename, rm, readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {randomUUID, createHash} from 'node:crypto'
import {buildArchive} from './archive.mjs'
import {monthKey, validateIndex, verifyMonth} from '../history-store.mjs'

async function read(path,optional=false){
  try{return JSON.parse(await readFile(path,'utf8'))}
  catch(error){if(optional&&error.code==='ENOENT')return null;throw error}
}

async function commit(path,content){
  const tmp=path+'.'+randomUUID()+'.tmp'
  try{
    await writeFile(tmp,content+'\n',{flag:'wx'})
    await rename(tmp,path)
  }finally{await rm(tmp,{force:true})}
}

export async function appendHistory(results,{directory='history'}={}){
  const at=results?.status?.now
  if(!Number.isSafeInteger(at)||Math.abs(at)>8640000000000000)throw Error('Ugyldig registreringstid')
  const key=monthKey(at)
  const indexPath=join(directory,'index.json')
  await mkdir(directory,{recursive:true})
  const index=await read(indexPath,true)
  const months=index?validateIndex(index):[]
  const files=(await readdir(directory)).filter(f=>/^\d{4}-\d\d\.json$/.test(f)).sort()
  if(files.length!==months.length||files.some((f,i)=>f!==months[i].key+'.json'))
    throw Error('Månedsfiler og historikindeks stemmer ikke overens')
  const last=months.at(-1)
  if(last&&at<last.last)throw RangeError('Arkivtiden går baglæns')
  const prior=last?await verifyMonth(await read(join(directory,last.key+'.json')),last):null
  const updating=key===last?.key
  const path=join(directory,key+'.json')
  const archive=buildArchive(updating?prior:null,results,{
    detailed:true,limit:Number.MAX_SAFE_INTEGER,maxBytes:Number.MAX_SAFE_INTEGER
  })
  if(archive===prior)return index
  const body=JSON.stringify(archive)
  const next={key,first:archive.runs[0].at,last:at,count:archive.runs.length,
    previous:updating?last.previous:last?.last??null,
    sha256:createHash('sha256').update(body).digest('hex')}
  const out={version:1,months:[...(updating?months.slice(0,-1):months),next]}
  validateIndex(out)
  // Keep the checkpoint and each subsequent delta on separate lines in Git.
  await commit(path,'{"version":1,"runs":[\n'+archive.runs.map(r=>JSON.stringify(r)).join(',\n')+'\n]}')
  await commit(indexPath,JSON.stringify(out))
  return out
}
