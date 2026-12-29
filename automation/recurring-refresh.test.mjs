import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {publishCoverage,retryUntil} from './coverage4.mjs'
import {archive,sites} from '../coverage-model.mjs'
import {measurePublication} from './publication-budget.mjs'
import {DatabaseSync} from 'node:sqlite'
import {refreshPapers} from './feeds/papers.mjs'
import {createFetchMeter} from './request-meter.mjs'
const initial=Date.UTC(2026,11,28,21),hour=3600000
test('Retry-After handles seconds, HTTP-date, and invalid values without undercutting a long cooldown',()=>{
 assert.equal(retryUntil('86400',initial),initial+24*hour+1000)
 assert.equal(retryUntil(new Date(initial+12*hour).toUTCString(),initial),initial+12*hour+1000)
 assert.equal(retryUntil('invalid',initial),initial+180000)
 assert.equal(retryUntil('0',initial),initial+1000)
})
test('provider cooldown survives a new publication runner even if no valid observations, without blocking the other provider',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-coverage-cooldown-')),file=join(dir,'coverage.json')
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 let now=initial,airCalls=0,shipCalls=0
 const request=async url=>{
  if(url.includes('adsb.lol')){airCalls++;return now<initial+24*hour?{ok:false,status:429,headers:{get:()=> '86400'}}:{ok:true,json:async()=>({now,ac:[]})}}
  shipCalls++
  return now<initial+6*hour?{ok:false,status:429,headers:{get:()=>new Date(initial+6*hour).toUTCString()}}:{ok:true,json:async()=>({features:[]})}
 }
 const options={now:()=>now,request,spacing:0,report:()=>{}}
 await publishCoverage(file,options)
 const first=archive(JSON.parse(readFileSync(file,'utf8')))
 assert.equal(first.frames.length,0);assert.equal(first.retryUntil.plane,initial+24*hour+1000);assert.equal(first.retryUntil.ship,initial+6*hour+1000)
 const air=airCalls,ship=shipCalls
 now+=3*hour;await publishCoverage(file,options)
 assert.equal(airCalls,air);assert.equal(shipCalls,ship)
 now=initial+9*hour;await publishCoverage(file,options)
 const partial=archive(JSON.parse(readFileSync(file,'utf8')))
 assert.equal(airCalls,air);assert.equal(shipCalls,ship+sites.length);assert.equal(partial.frames.length,1)
 assert.ok(Object.values(partial.frames[0].rows).every(([s,a])=>s[0]===0&&a===null))
 assert.deepEqual(partial.retryUntil,{plane:initial+24*hour+1000})
 now=initial+27*hour;await publishCoverage(file,options)
 const recovered=archive(JSON.parse(readFileSync(file,'utf8')))
 assert.equal(airCalls,air+sites.length);assert.equal(shipCalls,ship+2*sites.length)
 assert.equal(recovered.frames.length,2);assert.deepEqual(recovered.retryUntil,{})
 assert.ok(Object.values(recovered.frames[1].rows).every(([s,a])=>s[0]===0&&a[0]===0))
})
test('invalid provider cooldown metadata is rejected and old archive remains valid',()=>{
 assert.ok(archive({version:1,frames:[]}))
 for(const retryUntil of [null,{unknown:initial},{plane:-1},{ship:Infinity},[]])assert.throws(()=>archive({version:1,frames:[],retryUntil}))
})
test('publication budget measures staged bytes, warns, stops oversize and rejects empty staging',t=>{
 const dir=mkdtempSync(join(tmpdir(),'qa-publication-budget-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 assert.throws(()=>measurePublication(dir),/empty/)
 mkdirSync(join(dir,'nested'))
 writeFileSync(join(dir,'index.html'),'1234');writeFileSync(join(dir,'nested','data.json'),'567890')
 assert.deepEqual(measurePublication(dir,{warnBytes:12,stopBytes:20}),{files:2,bytes:10,warn:false,warnBytes:12,stopBytes:20})
 assert.equal(measurePublication(dir,{warnBytes:5,stopBytes:20}).warn,true)
 assert.throws(()=>measurePublication(dir,{warnBytes:5,stopBytes:9}),/exceeds internal/)
 assert.equal(readFileSync(join(dir,'nested','data.json'),'utf8'),'567890')
})

test('failed scholarly metadata collection keeps its 12-hour backoff rather than retrying each publication',async t=>{
 const sql=new DatabaseSync(':memory:')
 t.after(()=>sql.close())
 sql.exec('CREATE TABLE world_cache(key TEXT PRIMARY KEY, attempted INTEGER, due INTEGER, success INTEGER, payload TEXT)')
 function prepare(query,args=[]){const stmt=sql.prepare(query);return {bind:(...v)=>prepare(query,v),all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}
 const db={prepare}
 let calls=0
 const start=Date.now()
 const run={financialMarkets:async()=>{calls++;return []}}
 await refreshPapers(db,run)
 const row=sql.prepare('SELECT * FROM world_cache WHERE key=?').get('financialMarkets')
 assert.equal(calls,1);assert.ok(row.due>=start+12*hour);assert.equal(row.success,null)
 await refreshPapers(db,run)
 assert.equal(calls,1)
})

test('host-only request meter counts actual attempts, 429 and failures without recording sensitive URL content',async()=>{
 const meter=createFetchMeter(async input=>{
  if(String(input).includes('failure'))throw Error('network')
  return {status:String(input).includes('limit')?429:200}
 },new Set(['api.example.org','api.other.example']))
 await meter.fetch('https://api.example.org/query?token=SECRET')
 await meter.fetch('https://api.example.org/limit?key=PRIVATE')
 await assert.rejects(meter.fetch('https://api.example.org/failure?email=PRIVATE'))
 await meter.fetch(new Request('https://api.other.example/secret?token=HIDDEN'))
 await meter.fetch('https://PRIVATE-TOKEN.unknown.example/query')
 assert.deepEqual(meter.summary(),{attempts:5,providers:{'api.example.org':{attempts:3,limited:1,transportErrors:1},'api.other.example':{attempts:1,limited:0,transportErrors:0},other:{attempts:1,limited:0,transportErrors:0}}})
 assert.doesNotMatch(JSON.stringify(meter.summary()),/SECRET|PRIVATE|HIDDEN|query|failure|token|key/)
})
