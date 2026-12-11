import {unzipSync} from 'fflate'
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
function csv(text,sep=','){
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
function unzip(bin){
 let total=0;
 return unzipSync(bin,{filter:entry=>{
  total+=entry.originalSize;if(total>22000000)throw Error('size');return true
 }})
}
const timeout=18000;
export async function get(url,opts={}){
 const {binary,linesMatching,timeoutMs=timeout,...init}=opts;
 if(new URL(url).protocol!=='https:')throw Error('https')
 const h=new Headers(init.headers);
 if(!h.has('User-Agent'))h.set('User-Agent','QuantAtlas/1.0 (+https://quant-atlas-dk.doriansorian.chatgpt.site)');
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeoutMs)
 try{
 const r=await fetch(url,{...init,headers:h,signal:controller.signal,redirect:init.redirect||'follow'});
 if(!r.ok){await r.body?.cancel();throw Error('HTTP '+r.status)}
 const suffix=/^bytes=-(\d+)$/.exec(h.get('Range')||'');
 if(suffix){
  const range=/^bytes (\d+)-(\d+)\/(\d+)$/i.exec(r.headers.get('Content-Range')||'');
  if(r.status!==206||!range||Number(range[2])+1!==Number(range[3])||Number(range[3])-Number(range[1])!==Number(suffix[1])){
   await r.body?.cancel();throw Error('range');
  }
 }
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
 if((total+=value.byteLength)>8*1024*1024){await reader.cancel();throw Error('size')}parts.push(value)}
 let bytes=new Uint8Array(total),offset=0;for(let part of parts){bytes.set(part,offset);offset+=part.length}
 return binary?bytes:new TextDecoder().decode(bytes)
 }finally{clearTimeout(timer)}
}
const blocked=(s,env)=>!s.run?'manual':s.secret&&!env[s.secret]?'key':null;
const repairBefore=Date.parse('2026-12-07T18:05:30Z');
function needsRepair(id,row){return [4,31,33,56,57,58,64].includes(id)&&row?.error&&row.attempted<repairBefore}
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
 let points=JSON.parse(r?.points||'[]'),mode=blocked(s,env);
 let status=mode||(r?.error?'error':!r?.success?'pending':'ok');
 let insight=analyze(points,now,s,r?.error);
 if(status==='ok'&&insight.state==='stale')status='stale';
 if(status==='ok'&&r.due+Math.max(freshDelay(s)*1.5,3600000)<now){status='stale';insight={state:'stale'}}
 return {id:s.id,label:s.label,unit:s.unit,kind:s.kind,ttl:s.ttl,maxAge:s.maxAge,status,reason:mode==='key'?'Kræver '+s.secret+' hos udbyderen. Adgangen konfigureres som en serverhemmelighed.':mode==='manual'?s.reason:r?.error||null,secret:s.secret||null,points,attempted:r?.attempted,success:r?.success,due:mode?null:needsRepair(s.id,r)?0:r?.due||0,insight,
  attribution:s.attribution,sourceUrl:s.sourceUrl,licenseUrl:s.licenseUrl,seriesType:s.seriesType}
}
export async function overview(env){
 const rows=await load(env.DB),now=Date.now();return {now,feeds:all.map(s=>view(s,rows.get(s.id),env,now))}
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
 const pts=clean([...prior,...rows],Date.now());
 await db.prepare('UPDATE feeds SET success=?,points=?,due=?,error=NULL WHERE id=? AND attempted=?').bind(Date.now(),JSON.stringify(pts),Date.now()+freshDelay(s),s.id,now).run();
 return {id:s.id,status:'ok',n:pts.length,last:pts.at(-1)[0]}
 }catch(e){
 let error=publicError(e);
 await db.prepare('UPDATE feeds SET error=?,due=? WHERE id=? AND attempted=?').bind(error,Date.now()+Math.min(freshDelay(s),3600000),s.id,now).run();
 return {id:s.id,status:'error',error}
 }
}
export async function refresh(env){
 let rows=await load(env.DB),now=Date.now();
 const available=all.filter(s=>!blocked(s,env)&&((rows.get(s.id)?.due||0)<=now||needsRepair(s.id,rows.get(s.id)))).sort((a,b)=>(rows.get(a.id)?.due||0)-(rows.get(b.id)?.due||0)||Number(b.kind==='close')-Number(a.kind==='close'));
 const batch=available.slice(0,4),updates=await Promise.all(batch.map(s=>update(s,rows.get(s.id),env,now)));
 return {attempted:now,updates,remaining:available.length-batch.length}
}
