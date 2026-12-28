// Danmarks Statistik, Statistikbanken SITC2R4. Border-crossing goods,
// thousands of DKK. Keep Denmark's published total, including unallocated
// partner codes. Individual cells can be suppressed and reported as zero.
import {snapshot} from './geo-flows-snapshot.mjs'

export const goods=[
  ['TOT','Alle varer'],['03','Fisk og skaldyr'],['04','Korn og kornvarer'],
  ['33','Mineralolie og olieprodukter'],['34','Gas'],['54','Medicin og lægemidler'],
  ['77','Elektriske maskiner og apparater'],['78','Køretøjer']
]
const base='https://api.statbank.dk/v1/'
const month=/^20\d\dM(0[1-9]|1[0-2])$/
export function yearAgo(t){
  if(!month.test(t))throw Error('Ugyldig måned')
  return (Number(t.slice(0,4))-1)+t.slice(4)
}
export function tradeURL(t){
  return base+'data/SITC2R4/JSONSTAT?lang=da&SITC='+goods.map(g=>g[0]).join(',')+
    '&LAND=*&INDUD=1,2&UHBEGREB=GP&Tid='+yearAgo(t)+','+t
}

export function parseTrade(raw,t){
  const ds=raw.dataset,d=ds.dimension
  const expected=['SITC','LAND','INDUD','UHBEGREB','ContentsCode','Tid']
  if(ds.source!=='Danmarks Statistik'||d.ContentsCode.category.unit.SITC2R4.base!=='1.000 kr.'||
     d.id.join()!==expected.join()||d.size.length!==6||
     d.size.join()!==[goods.length,d.size[1],2,1,1,2].join()||
     d.size[1]<180||d.size[1]>300||ds.value.length!==d.size.reduce((n,x)=>n*x,1)||
     !Number.isFinite(Date.parse(ds.updated)))throw Error('Ukendt format fra Statistikbanken')
  const indexes=expected.map((key,i)=>{
    const map=d[key].category.index,values=Object.values(map)
    if(new Set(values).size!==d.size[i]||values.length!==d.size[i]||
      !values.every(x=>Number.isInteger(x)&&x>=0&&x<d.size[i]))throw Error('Tvetydig kategori')
    return map
  })
  function cell(...codes){
    const n=codes.reduce((offset,key,i)=>offset*d.size[i]+indexes[i][key],0)
    const v=ds.value[n]
    if(!Number.isSafeInteger(v)||v<0)throw Error('Ugyldig eller manglende observation')
    return v
  }
  // Each vector has four entries per product: import now / year ago,
  // export now / year ago. Map by JSON-stat category indices, not key order.
  const items=Object.keys(indexes[1]).filter(c=>/^[A-Z]{2}$/.test(c)||c==='W1').map(code=>{
    const values=goods.flatMap(([group])=>['1','2'].flatMap(dir=>[t,yearAgo(t)].map(
      period=>cell(group,code,dir,'GP','SITC2R4',period))))
    return [code,...values]
  }).filter(row=>row.slice(1).some(Boolean))
  const result={period:t,updated:ds.updated,items}
  if(!validTrade(result))throw Error('Ufuldstændig handelstabel')
  return result
}
function validTrade(data){
  if(!month.test(data?.period)||!Array.isArray(data.items)||data.items.length<100||
     !data.items.every(r=>Array.isArray(r)&&r.length===1+4*goods.length&&r.slice(1).every(v=>Number.isSafeInteger(v)&&v>=0)))return false
  const total=data.items.find(r=>r[0]==='W1')
  return !!total&&total.slice(1,5).every(x=>x>0)&&data.items.every(r=>r.slice(1).every((v,i)=>v<=total[i+1]))
}
export function tradeSource(input){
  return validTrade(input)?input:snapshot
}
async function request(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(18000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  return response.json()
}
export async function refreshTrade(previous,read=request,now=Date.now()){
  const last=tradeSource(previous)
  if(last.due>now)return last
  const hour=3600000
  try{
    const meta=await read(base+'tableinfo/SITC2R4?lang=da')
    const values=meta.variables.find(v=>v.id==='Tid').values
    const t=values.map(v=>v.id).filter(k=>month.test(k)).sort().at(-1)
    if(!t||t<last.period||Date.UTC(+t.slice(0,4),+t.slice(-2)-1)>now)throw Error('Ugyldig tidsakse')
    const item=parseTrade(await read(tradeURL(t)),t)
    if(Date.parse(item.updated)<Date.parse(last.updated))throw Error('Ældre tabel')
    return {...item,attempted:now,success:now,due:now+24*hour,cached:false}
  }catch{
    return {...last,attempted:now,due:now+6*hour,cached:true}
  }
}
