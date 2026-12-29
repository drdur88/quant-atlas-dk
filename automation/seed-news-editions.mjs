// Forward-only migration: add unattempted keys for newly reviewed editions.
// Existing collections (including legacy EIA history) are not touched.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {globalNewsSources,collectionKey} from '../global-news-sources.mjs'
export function seedNewsEditions(world){
 const result={...world}
 for(const s of globalNewsSources){
  const k=collectionKey(s)
  if(!Object.hasOwn(result,k))result[k]={items:[],attempted:null,success:null,due:0}
 }
 return result
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const path=process.argv[2]
 if(!path)throw Error('Usage: node automation/seed-news-editions.mjs world.json')
 const before=JSON.parse(readFileSync(path,'utf8')),after=seedNewsEditions(before)
 const added=Object.keys(after).filter(k=>!Object.hasOwn(before,k))
 if(added.length)writeFileSync(path,JSON.stringify(after)+'\n')
 console.log(JSON.stringify({added,existingUnchanged:true}))
}
