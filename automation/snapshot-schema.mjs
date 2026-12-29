// Validation of public snapshot shape, not independent source truth or licensing.
// Dev/CI only: local schemas compiled synchronously, no remote schemas or network.
import Ajv2020 from 'ajv/dist/2020.js'
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {globalNewsSources,collectionKey,globalNewsRegions} from '../global-news-sources.mjs'
import {sites,channels} from '../coverage-model.mjs'
import {REVIEWED_NEWS_REGIME} from '../legacy-news-rights.mjs'
import {goods} from '../geo-flows-data.mjs'
import {geography} from '../geo-history.mjs'

const ROOT=fileURLToPath(new URL('../',import.meta.url))
const ajv=new Ajv2020({strict:true,allErrors:false})
const time={type:'integer',minimum:1,maximum:8640000000000000}
const optionalTime={anyOf:[time,{const:null},{const:0}]}
const count={type:'integer',minimum:0,maximum:Number.MAX_SAFE_INTEGER}
const text={type:'string',minLength:1}
const tuple=(...items)=>({type:'array',prefixItems:items,minItems:items.length,maxItems:items.length})
const point=tuple(time,{type:'number'})
const points={type:'array',items:point}
const object=(properties,required=Object.keys(properties),closed=false)=>({type:'object',properties,required,additionalProperties:!closed})
const collection=items=>object({items:{type:'array',items},attempted:optionalTime,success:optionalTime,due:optionalTime})
const newsItem=spec=>object({
 title:{type:'string',minLength:1,maxLength:360},url:{type:'string',minLength:1,maxLength:1200},time,timeKind:{enum:['published','updated','source-date']},
 author:{type:'string',maxLength:180,...(spec.authorRequired?{minLength:1}:{})},lang:{const:spec.lang},sourceId:{const:spec.id},
 regions:{type:'array',minItems:1,uniqueItems:true,items:{enum:globalNewsRegions}},regionBasis:{enum:['publisher-category','editorial-scope','unknown']}
},undefined,true)
const energySeries=object({id:text,name:text,unit:text,source:text,url:text,points,intervalMs:{type:'integer',minimum:1},cached:{type:'boolean'}},['id','name','unit','source','url','points'])
const exposure={oneOf:[{type:'null'},tuple({const:0},{type:'null'},time),tuple({type:'integer',minimum:1,maximum:1000000},{type:'number',minimum:0,maximum:300},time)]}
const frame=object({at:time,rows:object(Object.fromEntries(sites.map(s=>[s.id,tuple(exposure,exposure)])))})
const geoNews=object({total:count,success:optionalTime,groups:object(Object.fromEntries(Object.keys(geography).map(k=>[k,tuple(count,count)]))),regime:text,geoComparable:{type:'boolean'}},['total','success','groups'])
const legacyNews=object({items:{type:'array',items:object({title:text,url:text,time,source:{const:'EIA'},topic:text,region:text,lang:{const:'en'},rightsRegime:{const:REVIEWED_NEWS_REGIME}})},
 attempted:optionalTime,success:optionalTime,due:optionalTime,regime:{const:REVIEWED_NEWS_REGIME},geoComparable:{const:false}})
const groups=names=>Object.fromEntries(names.map(k=>[k,collection({type:'object'})]))
const requiredWorld={...Object.fromEntries(globalNewsSources.map(s=>[collectionKey(s),collection(newsItem(s))])),
 ...groups(['volumes','passages','ports','banks','gas','oil','euGas']),news:legacyNews,
 trade:object({items:{type:'array',items:tuple({type:'string',pattern:'^(?:[A-Z]{2}|W1)$'},...Array(4*goods.length).fill(count))},attempted:optionalTime,due:optionalTime})}
const dataSchemas={
 'status.json':object({now:time,feeds:{type:'array',items:object({id:count,label:text,unit:{type:'string'},status:text,points,attempted:optionalTime,success:optionalTime,due:optionalTime},['id','label','unit','status','points'])}}),
 'world.json':object(requiredWorld),
 'energy.json':object({now:time,groups:object(Object.fromEntries(['energySpot','energyFutures','energyPower','energyGrid','energyMonthly'].map(k=>[k,collection(energySeries)]))),world:object({...groups(['oil','gas','euGas','passages','volumes']),news:legacyNews}),fallback:{type:'object'}}),
 'history/coverage.json':object({version:{const:1},frames:{type:'array',items:frame},retryUntil:object(Object.fromEntries(channels.map(k=>[k,time])),[],true)},['version','frames']),
 'history/globe.json':object({version:{const:1},places:{type:'object'},frames:{type:'array',minItems:1,items:object({at:time,rows:{type:'array'},scores:{type:'array'},news:geoNews})}})
}
const validators=Object.fromEntries(Object.entries(dataSchemas).map(([name,schema])=>[name,ajv.compile(schema)]))
export function validateSnapshot(name,value){
 const validate=validators[name]
 if(!validate)throw Error('Unknown snapshot schema')
 // Never output values, raw provider strings or arbitrary property names.
 return validate(value)?{ok:true}:{ok:false,path:validate.errors?.[0]?.instancePath?.replace(/[^/\dA-Za-z_-]/g,'?')||'/',keyword:validate.errors?.[0]?.keyword||'invalid'}
}
export function checkSnapshots(root=ROOT){
 return Object.keys(validators).map(name=>{
  try{return {name,...validateSnapshot(name,JSON.parse(readFileSync(resolve(root,name),'utf8')))}}
  catch{return {name,ok:false,path:'/',keyword:'read-or-parse'}}
 })
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const results=checkSnapshots()
 console.log(JSON.stringify({checks:results,passed:results.filter(x=>x.ok).length,total:results.length},null,2))
 process.exitCode=results.some(x=>!x.ok)?1:0
}
