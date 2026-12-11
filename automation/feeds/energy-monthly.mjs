import {excel} from './excel.mjs'
const source='Verdensbanken · Pink Sheet'
const url='https://www.worldbank.org/en/research/commodity-markets'
const book='https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx'
const specs=[
 ['CoalAU','Kul · Australien','Coal, Australian','($/mt)','USD/ton'],
 ['CoalZA','Kul · Sydafrika','Coal, South African','($/mt)','USD/ton'],
 ['JapanLNG','LNG · Japan','Liquefied natural gas, Japan','($/mmbtu)','USD/MMBtu'],
 ['EUGas','Naturgas · Europa','Natural gas, Europe','($/mmbtu)','USD/MMBtu'],
 ['DubaiOil','Råolie · Dubai','Crude oil, Dubai','($/bbl)','USD/tønde']
]
export function monthlyRows(table,now){
 const header=table.findIndex(row=>row.includes('Coal, Australian'))
 if(header<0)return []
 return specs.flatMap(([id,name,label,expected,unit])=>{
  const col=table[header].findIndex(x=>String(x).replace(/\s*\*+$/,'').trim()===label)
  if(col<0||table[header+1]?.[col]!==expected)return []
  const points=[]
  for(const row of table.slice(-126)){
   const m=/^(\d{4})M(0[1-9]|1[0-2])$/.exec(row[0])
   if(!m||!Number.isFinite(row[col]))continue
   const t=Date.UTC(+m[1],+m[2],0)
   if(t+86400000<=now)points.push([t,row[col]])
  }
  return points.length?[{id,name,unit,source,url,points}]:[]
 })
}
export async function fetchMonthly(get){
 let file=book
 try{
  const html=await get(url,{timeoutMs:6500})
  file=html.match(/https:\/\/thedocs\.worldbank\.org\/en\/doc\/[\w/-]+\/CMO-Historical-Data-Monthly\.xlsx/i)?.[0]||book
 }catch{}
 return monthlyRows(excel(await get(file,{binary:true,timeoutMs:22000}),'Monthly Prices'),Date.now())
}
