// Read-only discovery: compare reviewed candidates to the existing catalogue.
// Neither the registry nor external text can execute code or start downloads.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {discoveryRegistry} from './discovery-registry.mjs'
import {knowledge} from './knowledge.mjs'

const day=86400000
const normal=v=>String(v??'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
function canonical(url){
  try{const u=new URL(url)
    return u.protocol==='https:'&&!u.username&&!u.password?u:null
  }catch{return null}
}
function validDate(date,at){
  const n=Date.parse(date)
  return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(n)&&
    new Date(n).toISOString().slice(0,10)===date&&n<=at?n:null
}
function evidence(v,at){
  const n=validDate(v?.checked,at)
  if(!canonical(v?.source)||n===null||typeof v?.type!=='string'||v.type==='unknown')
    return 'unverified'
  return at-n>=180*day?'recheck-required':'documented'
}

export function parseCatalogue(text){
  if(typeof text!=='string')throw TypeError('Expected catalogue text')
  const rows=JSON.parse(text.trim().replace(/^const\s+data\s*=\s*/,'').replace(/;$/,''))
  if(!Array.isArray(rows)||!rows.every(r=>Array.isArray(r)&&typeof r[0]==='string'&&typeof r[1]==='string'&&typeof r[7]==='string'))
    throw TypeError('Invalid source catalogue')
  return rows.map(r=>({name:r[0],provider:r[1],url:r[7]}))
}

export function discover({catalogue,registry=discoveryRegistry,at=Date.now()}){
  if(!Number.isSafeInteger(at)||at<0||!Array.isArray(catalogue)||!Array.isArray(registry))
    throw TypeError('Invalid discovery input')
  const ids=new Set(),candidates=[]
  for(const candidate of registry){
    const {id,name,provider,aliases,theme,purpose,dataset,access,rights,next}=candidate??{}
    if(!/^[a-z0-9-]+$/.test(id??'')||ids.has(id)||![name,provider,theme,purpose,next].every(v=>typeof v==='string'&&v.trim())||
      !Array.isArray(aliases)||!canonical(dataset))throw TypeError('Invalid or duplicate discovery candidate')
    ids.add(id)
    const keys=new Set([provider,...aliases].map(normal).filter(Boolean))
    const sameDataset=catalogue.some(r=>normal(r.name)===normal(name)||canonical(r.url)?.href===canonical(dataset).href)
    // Provider match is a distinct category, not evidence that a specific
    // series is already integrated or that an existing source is interchangeable.
    const providerMatch=catalogue.some(r=>keys.has(normal(r.name))||keys.has(normal(r.provider)))
    const accessState=evidence(access,at),rightsState=evidence(rights,at)
    const accessFree=access?.type==='free-documented'&&accessState==='documented'
    const rightsDocumented=rights?.type==='attribution-terms'&&rightsState==='documented'
    const status=sameDataset?'already-catalogued':accessFree&&rightsDocumented?'manual-review-candidate':'needs-evidence'
    candidates.push({id,name,provider,theme,purpose,dataset,
      novelty:sameDataset?'same-dataset':providerMatch?'existing-provider-new-series-possible':'provider-not-in-catalogue',
      status,access:{type:access?.type??'unknown',state:accessState,source:access?.source??null,checked:access?.checked??null},
      rights:{type:rights?.type??'unknown',label:rights?.label??'Unknown',state:rightsState,source:rights?.source??null,checked:rights?.checked??null},
      next,autoIngest:false,liveAvailability:'not-tested'})
  }
  const rank={'manual-review-candidate':0,'needs-evidence':1,'already-catalogued':2}
  candidates.sort((a,b)=>rank[a.status]-rank[b.status]||a.id.localeCompare(b.id))
  return {version:1,protocol:knowledge.version,asOf:new Date(at).toISOString(),
    scope:'Curated candidate discovery; no automated ingestion, eligibility guarantee or replacement of failed sources.',
    summary:{candidates:candidates.length,manualReview:candidates.filter(c=>c.status==='manual-review-candidate').length,
      needsEvidence:candidates.filter(c=>c.status==='needs-evidence').length,alreadyCatalogued:candidates.filter(c=>c.status==='already-catalogued').length},
    candidates}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const catalogue=parseCatalogue(readFileSync(new URL('../../data.js',import.meta.url),'utf8'))
  process.stdout.write(JSON.stringify(discover({catalogue}),null,2)+'\n')
}
