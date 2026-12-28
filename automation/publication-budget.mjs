import {readdirSync,lstatSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export const SITE_WARN_BYTES=20_000_000
export const SITE_STOP_BYTES=50_000_000
// Deliberate internal limits, below GitHub's published 1 GB site maximum.
export function measurePublication(root,{warnBytes=SITE_WARN_BYTES,stopBytes=SITE_STOP_BYTES}={}){
 let bytes=0,files=0
 const pending=[resolve(root)]
 while(pending.length){
  const path=pending.pop(),stat=lstatSync(path)
  if(stat.isSymbolicLink())throw Error('Publication budget: symlink not supported')
  if(stat.isDirectory()){for(const name of readdirSync(path))pending.push(join(path,name));continue}
  if(!stat.isFile())throw Error('Publication budget: unsupported file')
  bytes+=stat.size;files++
 }
 if(!files)throw Error('Publication budget: empty staging directory')
 if(bytes>stopBytes)throw Error('Publication budget: '+bytes+' bytes exceeds internal '+stopBytes+' byte limit; review before upload')
 return {files,bytes,warn:bytes>warnBytes,warnBytes,stopBytes}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const result=measurePublication(process.argv[2]||'site/quant-atlas-dk')
 console.log('Publication budget:',JSON.stringify(result))
 if(result.warn)console.warn('Publication budget: size above internal warning level. Review large assets and actual usage before expansion.')
}
