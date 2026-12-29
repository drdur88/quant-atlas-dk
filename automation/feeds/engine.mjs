import {marketSourceHold,applyMarketSourceHold} from '../../market-source-holds.mjs'
import {unzipSync} from 'fflate'
import {addCheckedMonth} from './checked-months.mjs'
import {selectSource} from './public-sources.mjs'
import {clean,analyze} from './analysis.mjs'
import {cryptoFeeds} from './crypto.mjs'
import {macro} from './macro.mjs'
import {fund} from './fund.mjs'
import {alt} from './alt.mjs'
import {derivs} from './derivs.mjs'
import {newMarkets} from './new-markets.mjs'
import {newResearch} from './new-research.mjs'
import {excel} from './excel.mjs'
const registry={...cryptoFeeds,...macro,...alt,...fund,...derivs,...newMarkets,...newResearch}
export const all=Object.entries(registry).map(([id,s])=>({id:Number(id),...s}))
export function csv(text,sep=','){
 const rows=[],s=text.replace(/^\uFEFF/,'');let row=[],field='',quoted=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++}else quoted=!quoted}
  else if(!quoted&&(c===sep||c==='\n'||c==='\r')){row.push(field.trim());field='';if(c!==sep){if(row.some(Boolean))rows.push(row);row=[];if(c==='\r'&&s[i+1]==='\n')i++}}
  else field+=c;
  if(rows.length>125000||row.length>3000)throw Error('size')
 }
 row.push(field.trim());if(row.some(Boolean))rows.push(row);return rows
}
export function unzip(bin){
 let total=0;
 return unzipSync(bin,{filter:entry=>{
  total+=entry.originalSize;if(total>22000000)throw Error('size');return true
 }})
}
const timeout=18000;
// One bounded retry for transient, idempotent reads. A long Retry-After
// is left to the scheduler. Credentials and response bodies stay out of logs.
export function retryDelay(error,now=Date.now()){
 const code=error?.message
 if(!['HTTP 429','HTTP 502','HTTP 503','HTTP 504','fetch failed'].includes(code)&&error?.name!=='AbortError')return null
 const header=error?.retryAfter
 if(!header)return code==='HTTP 429'?10000:1800
 const ms=/^\d+$/.test(header)?Number(header)*1000:Date.parse(header)-now
 return Number.isFinite(ms)&&ms<=15000?Math.max(1000,ms):null
}
export async function get(url,opts={}){
 try{return await request(url,opts)}catch(e){
  const wait=retryDelay(e)
  if(wait===null||(opts.method||'GET')!=='GET')throw e
  await new Promise(resolve=>setTimeout(resolve,wait))
  return request(url,opts)
 }
}
async function request(url,opts={}){
 const {binary,linesMatching,timeoutMs=timeout,maxBytes=8*1024*1024,...init}=opts;
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>8*1024*1024)throw Error('size')
 if(new URL(url).protocol!=='https:')throw Error('https')
 const h=new Headers(init.headers);
 if(!h.has('User-Agent'))h.set('User-Agent','QuantAtlas/1.0 (+https://drdur88.github.io/quant-atlas-dk/)');
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeoutMs)
 try{
 const r=await fetch(url,{...init,headers:h,signal:controller.signal,redirect:init.redirect||'follow'});
 if(!r.ok){await r.body?.cancel();throw Object.assign(Error('HTTP '+r.status),{retryAfter:r.headers.get('retry-after')})}
 const reader=r.body?.getReader();if(!reader)throw Error('nodata');
 if(linesMatching){
  let count=0,carry='',keep=[],header=false;const dec=new TextDecoder();
  while(true){
   const chunk=await reader.read();
   if(!chunk.done)count+=chunk.value.length;
   if(count>45*1024*1024||carry.length>100000){await reader.cancel();throw Error('size')}
   const all=(carry+(chunk.done?dec.decode():dec.decode(chunk.value,{stream:true}))).split('\n');
   carry=chunk.done?'':all.pop();
   for(const row of all){if(!header||linesMatching(row))keep.push(row);header=true}
   if(chunk.done)break
  }
  return keep.join('\n')
 }
 let total=0,parts=[];while(true){let {value,done}=await reader.read();if(done)break;
 if((total+=value.byteLength)>maxBytes){await reader.cancel();throw Error('size')}parts.push(value)}
 let bytes=new Uint8Array(total),offset=0;for(let part of parts){bytes.set(part,offset);offset+=part.length}
 return binary?bytes:new TextDecoder().decode(bytes)
 }finally{clearTimeout(timer)}
}
const blocked=(s,env)=>marketSourceHold(s.id)?.status||(!s.run?'manual':s.secret&&!env[s.secret]?'key':null);
const repairBefore=Date.parse('2026-12-28T13:34:00Z');
function needsRepair(id,row){return [13,24].includes(id)&&row?.error&&row.attempted<repairBefore}
const freshDelay=spec=>Math.max(5,spec.ttl||720)*60000
function publicError(e){
 let m=String(e?.message);
 if(/^HTTP \d{3}$/.test(m))return m;
 if(e?.name==='AbortError'||m.includes('abort'))return 'Tidsgrænse nået';
 if(m==='size')return 'Filen er for stor';
 if(m==='nodata')return 'Ingen gyldige observationer';
 if(/fetch|network|connect|dns|access|SSL|internal error/i.test(m))return 'Forbindelsen mislykkedes';
 return 'Uventet dataformat'
}
async function load(db){let records=await db.prepare('SELECT * FROM feeds').all();return new Map(records.results.map(r=>[r.id,r]))}
function view(s,r,env,now){
 s=selectSource(s,env)
 let points=JSON.parse(r?.points||'[]'),mode=blocked(s,env);
 let status=mode||(r?.error?'error':!r?.success?'pending':'ok');
 // Cached observations survive missing access, but must not emit a signal.
 let insight=status==='ok'?analyze(points,now,s,null):{state:status};
 if(status==='ok'&&insight.state==='stale')status='stale';
 if(status==='ok'&&r.due+Math.max(freshDelay(s)*1.5,3600000)<now){status='stale';insight={state:'stale'}}
 return applyMarketSourceHold({id:s.id,label:s.label,unit:s.unit,kind:s.kind,ttl:s.ttl,maxAge:s.maxAge,status,reason:mode==='key'?(s.id===52?'FINRA kræver godkendt adgang til TRACE og har særlige vilkår for deling. Åbn kilden for at se mulighederne.':'Denne kilde kræver en adgangsnøgle hos udbyderen.'):mode==='manual'?s.reason:r?.error||null,secret:s.secret||null,points,attempted:r?.attempted,success:r?.success,due:mode?null:needsRepair(s.id,r)?0:r?.due||0,insight,
  publicAlternative:s.publicAlternative,attribution:s.attribution,sourceUrl:s.sourceUrl,licenseUrl:s.licenseUrl,seriesType:s.seriesType})
}
export async function overview(env){
 const rows=await load(env.DB),now=Date.now();return {now,feeds:all.map(s=>addCheckedMonth(view(s,rows.get(s.id),env,now)))}
}
export function mergePoints(id,prior,rows,now){
 // First-release unemployment cannot be revised by a later copy of a release.
 return clean(id===24?[...rows,...prior]:[...prior,...rows],now)
}
async function update(s,before,env,now){
 let db=env.DB;
 const lease=await db.prepare('INSERT INTO feeds(id,attempted,due) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET attempted=excluded.attempted,due=excluded.due WHERE feeds.due<=? OR (feeds.error IS NOT NULL AND feeds.attempted<?)').bind(s.id,now,now+120000,now,needsRepair(s.id,before)?repairBefore:0).run();
 if(!lease.meta.changes)return {id:s.id,status:'busy'};
 let rows;
 try{
 const series=await s.run({get,csv,excel,unzip,key:s.secret?env[s.secret]:undefined});
 rows=clean(series,Date.now());
 if(!rows.length)throw Error('nodata')
 const prior=JSON.parse(before?.points||'[]');
 if(prior.length&&rows.at(-1)[0]<prior.at(-1)[0])throw Error('nodata')
 const pts=mergePoints(s.id,prior,rows,Date.now());
 await db.prepare('UPDATE feeds SET success=?,points=?,due=?,error=NULL WHERE id=? AND attempted=?').bind(Date.now(),JSON.stringify(pts),Date.now()+freshDelay(s),s.id,now).run();
 return {id:s.id,status:'ok',n:pts.length,last:pts.at(-1)[0]}
 }catch(e){
 let error=publicError(e);
 // Log only transport codes and the public message. Request URLs can contain API keys.
 const causes=[e,e?.cause,...(e?.cause?.errors||[])];
 const codes=causes.map(c=>c?.code).filter(c=>typeof c==='string'&&/^[A-Z][A-Z_0-9]{2,45}$/.test(c));
 console.warn('Kilde',s.id,error,...new Set(codes));
 await db.prepare('UPDATE feeds SET error=?,due=? WHERE id=? AND attempted=?').bind(error,Date.now()+(error==='HTTP 403'?freshDelay(s):Math.min(freshDelay(s),3600000)),s.id,now).run();
 return {id:s.id,status:'error',error}
 }
}
export async function refresh(env){
 let rows=await load(env.DB),now=Date.now();
 const available=all.map(s=>selectSource(s,env)).filter(s=>!blocked(s,env)&&((rows.get(s.id)?.due||0)<=now||needsRepair(s.id,rows.get(s.id)))).sort((a,b)=>(rows.get(a.id)?.due||0)-(rows.get(b.id)?.due||0)||Number(b.kind==='close')-Number(a.kind==='close'));
 const batch=available.slice(0,4),updates=await Promise.all(batch.map(s=>update(s,rows.get(s.id),env,now)));
 return {attempted:now,updates,remaining:available.length-batch.length}
}

// A maintenance retry has no credentials, no nested retries and at most
// one public GET. The caller also checks the allowlist and the incident age.
export async function recoverPublicFeed(feed,read=request){
 const spec=all.find(s=>s.id===feed.id)
 if(!spec?.run||marketSourceHold(spec.id)||spec.secret||feed.secret||feed.status!=='error'||spec.unit!==feed.unit||
    !['Tidsgrænse nået','Forbindelsen mislykkedes'].includes(feed.reason))return null
 const attempted=Date.now()
 if(!(attempted>feed.attempted&&attempted-feed.attempted<=900000))return null
 let called=false
 const once=async (url,options={})=>{
  if(called||(options.method??'GET')!=='GET'||options.body||options.headers)throw Error('read')
  called=true
  return read(url,{...options,timeoutMs:Math.min(options.timeoutMs||timeout,timeout)})
 }
 const raw=await spec.run({get:once,csv,excel,unzip})
 const success=Date.now()
 const rows=clean(raw,success)
 if(!called||!rows.length||rows.at(-1)[0]<feed.points.at(-1)?.[0])return null
 const points=mergePoints(spec.id,feed.points,rows,success)
 const insight=analyze(points,success,spec,null)
 if(['empty','gap','stale'].includes(insight.state))return null
 return {...feed,points,attempted,success,due:success+freshDelay(spec),status:'ok',reason:null,insight}
}
