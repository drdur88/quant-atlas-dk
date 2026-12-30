import {qualityOf} from './radar-quality.mjs'
import {marketSourceHold} from './market-source-holds.mjs'

const hour=3600000,day=24*hour

// Evaluate the entire series at publication time. A bad row must not be
// silently dropped, making observations on either side look consecutive.
export function inspectSeries(feed,status){
  const id=feed?.id
  const unavailable=reason=>({id,feed,points:[],ready:false,reason,frequency:'Ukendt frekvens',step:0})
  if(!Number.isSafeInteger(id))return unavailable('Ukendt serie')
  if(feed.refreshHeld||marketSourceHold(id))return unavailable('Hentning sat på pause')
  if(!Number.isSafeInteger(status?.now)||status.now<=0)return unavailable('Udtrækkets tidspunkt mangler')
  if(!Array.isArray(feed.points)||feed.points.some(p=>!Array.isArray(p)||Math.abs(p[0])>8.64e15)){
    return unavailable('Ugyldige observationer')
  }
  const q=qualityOf(feed,status)
  const reason=!q.ready?q.state:feed.points.length<2?'Færre end to målinger':
    feed.kind==='close'&&feed.points.some(([,v])=>v<=0)?'Ugyldig lukkekurs':''
  return {id,feed,points:reason?[]:feed.points,ready:!reason,reason,frequency:q.frequency,step:q.step||0}
}

export function changeFrom(previous,current,unit){
  if(!Number.isFinite(previous)||!Number.isFinite(current))return null
  const delta=current-previous
  const absolute=previous<=0||['%','pct.point','procentpoint','pp','basispoint','bps','°C'].includes(unit)
  const value=absolute?delta:delta/previous*100
  return Number.isFinite(value)?{value,unit:absolute?(unit==='%'?'pct.point':unit):'%'}:null
}

// Same numeric feed families and cadence bounds as radar-sammenlign.
// Energy aliases (WTI, DK1) belong to a separate dataset.
function family(series){
  if(!series?.ready||series.points.length<3||!series.points.every(([,v])=>v>0))return ''
  const {id,step}=series
  if([15,92,93,94].includes(id)&&series.feed.kind==='close'&&step===hour)return 'hour'
  if([27,28,33,50,53,14].includes(id)&&step>=day&&step<=2*day)return 'day'
  if([74,13,71,78,30].includes(id)&&step>=26*day&&step<=35*day)return 'month'
  return ''
}

function sharedRows(a,b){
  const group=family(a)
  if(!group||a.id===b?.id||family(b)!==group)return []
  const right=new Map(b.points)
  // Matching date keys need not represent simultaneous releases or fixings.
  return a.points.filter(([t])=>right.has(t)).map(([t,v])=>[t,v,right.get(t)])
}

export function peersFor(primary,rows,status){
  if(!family(primary))return []
  return rows.map(feed=>inspectSeries(feed,status)).filter(peer=>sharedRows(primary,peer).length>=3)
}

export function chartWindow(primary,peer,count=0){
  const empty={rows:[],lines:[],indexed:false}
  if(!primary?.ready||!Number.isSafeInteger(count)||count<0)return empty
  if(peer==null){
    const rows=primary.points.slice(-count)
    return rows.length<2?empty:{rows,lines:[rows.map(([,v])=>v)],indexed:false}
  }
  const rows=sharedRows(primary,peer).slice(-count)
  if(rows.length<3)return empty
  const lines=[1,2].map(i=>rows.map(row=>row[i]/rows[0][i]*100))
  return lines.every(line=>line.every(Number.isFinite))?{rows,lines,indexed:true}:empty
}
