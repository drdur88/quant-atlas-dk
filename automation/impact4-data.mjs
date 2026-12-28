import {readFile,writeFile} from 'node:fs/promises'
import {csv} from './feeds/engine.mjs'
import {day,duration,breakdown,isCount,daily,markets,validate,dayKey,parseDate} from '../geo-impact-model.mjs'

// Seed only. Export of IMF PortWatch Daily_Chokepoints_Data, ArcGIS Hub item
// 3da2b9ca97684916b75c4013f95d18ab_0. Routine refreshes reuse existing feeds.
export function fromPortWatch(text,end){
  const [header,...rows]=csv(text)
  const fields=['year','month','day','portid','n_total','n_container','n_dry_bulk','n_general_cargo','n_roro','n_tanker']
  const cols=fields.map(k=>header.indexOf(k))
  if(cols.includes(-1)||parseDate(end)===null)throw Error('Ukendt PortWatch-format')
  const result={version:1,end,series:{},prices:{}}
  for(const row of rows){
    const [y,m,d,id,total,...classes]=cols.map(i=>row[i])
    if(!/^chokepoint\d+$/.test(id)||![y,m,d,total,...classes].every(v=>/^\d+$/.test(v)))continue
    const t=parseDate([y,m.padStart(2,'0'),d.padStart(2,'0')].join('-'))
    if(t===null)continue
    const index=duration-1+(t-parseDate(end))/day
    if(index<0||index>=duration)continue
    const values=classes.map(Number)
    if(daily(values)!==Number(total))throw Error('Inkonsekvente kategorier')
    const days=result.series[id]??=Array(duration).fill(null)
    if(days[index]!==null)throw Error('Dobbelt observation')
    days[index]=values
  }
  return validate(result)
}

export function updateImpact(data,{world,status}){
  validate(data)
  const now=status.now
  if(!Number.isFinite(now)||parseDate(data.end)>now)throw Error('Ugyldig arkivdato')
  const rows=(world.passages?.items||[]).filter(row=>
    /^chokepoint\d+$/.test(row.id)&&parseDate(row.date)!==null&&parseDate(row.date)<=now&&
    Array.isArray(row.points)&&row.points.length===14&&row.points.every(isCount))
  const end=Math.max(parseDate(data.end),...rows.map(row=>parseDate(row.date)))
  const shift=Math.min(duration,(end-parseDate(data.end))/day)
  const index=t=>duration-1+Math.floor((t-end)/day)
  const advance=values=>values.slice(shift).concat(Array(shift).fill(null))
  const series=Object.fromEntries(Object.entries(data.series).map(([k,v])=>[k,advance(v)]))
  const prices=Object.fromEntries(Object.entries(data.prices).map(([k,v])=>[k,advance(v)]))
  for(const row of rows){
    const days=series[row.id]??=Array(duration).fill(null)
    row.points.forEach((v,i)=>{
      const k=index(parseDate(row.date))-13+i
      if(k<0||(row.cached&&days[k]!==null))return
      const classes=row.types?.[i]
      // Retain a known complete breakdown when a total-only retry agrees.
      if(breakdown(classes)&&daily(classes)===v)days[k]=classes
      else if(daily(days[k])!==v)days[k]=v
    })
  }
  for(const f of status.feeds||[]){
    if(!Object.hasOwn(markets,f.id))continue
    const dst=prices[f.id]??=Array(duration).fill(null)
    for(const [t,value] of f.points||[]){
      const k=index(t)
      if(Number.isFinite(t)&&k>=0&&k<duration&&Number.isFinite(value)&&value>0)dst[k]=value
    }
  }
  return validate({version:1,end:dayKey(end),series,prices})
}
export async function publishImpact(results,path='history/impact.json'){
  const data=updateImpact(JSON.parse(await readFile(path,'utf8')),results)
  await writeFile(path,JSON.stringify(data)+'\n')
  console.log('PortWatch:',Object.keys(data.series).length,'passages through',data.end)
}
