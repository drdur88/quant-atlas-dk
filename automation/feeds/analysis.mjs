export const stamp=d=>{
 if(typeof d==='number')return d>1e11?d:d>1e9?d*1000:NaN;
 if(typeof d!=='string')return NaN;
 let s=d.trim();
 if(/^\d{8}$/.test(s))s=s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6);
 if(/^\d{4}-\d\d-\d\d$/.test(s)){let t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:NaN}
 return /^\d{4}-\d\d-\d\dT/.test(s)?Date.parse(s):NaN
};
export function clean(rows,now){
 if(!Array.isArray(rows))return [];
 const pts=new Map();
 for(let r of rows){
  if(!Array.isArray(r))continue;
  const [d,num]=r,t=stamp(d);
  if(num==null||typeof num==='boolean'||String(num).trim()===''||!Number.isFinite(+num)||!Number.isFinite(t)||t>now||t<Date.UTC(1850,0,1))continue;
  pts.set(t,+num);
 }
 return [...pts.entries()].sort((a,b)=>a[0]-b[0]).slice(-150);
}
export function analyze(points,now,spec,err){
 const last=points.at(-1);
 if(!last)return {state:'empty'};
 if(err)return {state:'error'};
 if(!spec.maxAge||now-last[0]>spec.maxAge*86400000)return {state:'stale'};
 if(spec.noSignal)return {state:'reference'};
 if(points.length<21)return {state:'short'};
 const prior=points.slice(-21,-1);
 if(spec.kind==='close'&&points.slice(-20).some(([t],i)=>t-prior[i][0]!==3600000))return {state:'gap'};
 const mean=prior.reduce((s,p)=>s+p[1],0)/20;
 const sigma=Math.sqrt(prior.reduce((s,p)=>s+(p[1]-mean)**2,0)/19);
 if(sigma<1e-12*Math.max(1,Math.abs(mean)))return {state:'flat',mean};
 const z=(last[1]-mean)/sigma;
 return {state:z>=2?'high':z<=-2?'low':'normal',mean,sigma,z}
}
