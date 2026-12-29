import {knowledge} from './knowledge.mjs'
const policy=knowledge.sourceEngineer
// In a single damaged series, keep the last verified observations and
// remove the signal. Never fall back across unit or identity changes.
export function quarantine(snapshot,previous,findings){
  const broken=findings.filter(f=>f.severity==='critical')
  if(broken.length!==1||!['invalid_points','lost_latest'].includes(broken[0].code))return null
  const id=broken[0].feedId
  const row=snapshot.feeds.find(f=>f.id===id)
  const prior=previous?.feeds?.find(f=>f.id===id)
  if(!row||prior?.status!=='ok'||!prior.points?.length||row.unit!==prior.unit||
    row.kind!==prior.kind||row.label!==prior.label||!Number.isSafeInteger(prior.success)||
    prior.success>previous.now||!(row.attempted>previous.now&&row.attempted<=snapshot.now))return null
  const restored={...prior,status:'error',insight:{state:'error'},
    attempted:row.attempted,due:snapshot.now+3600000,
    reason:'Data Guardian har afvist nye observationer. Tidligere data vises uden signal.'}
  return {restored,finding:{agent:'Data Guardian',severity:'warning',code:'quarantine',feedId:id,
    message:'Ugyldig serie sat i karantæne. Seneste gyldige data er bevaret uden signal.',
    action:'Kontrollér seneste hentning og sammenlign observationerne med kilden.'}}
}

// An independently fetched energy table can fill in historical observations
// without hiding a source outage. Require the exact series, unit, a fresh
// download and ten consecutive matching observations. Do not copy future bids.
export function energyReserve(feed,energy,since,now){
  if(feed.status!=='error'||!Array.isArray(feed.points)||feed.points.length<policy.minMatchingObservations||
    !['Forbindelsen mislykkedes','Tidsgrænse nået','Ingen gyldige observationer','Uventet dataformat'].includes(feed.reason))return null
  const pair=feed.id===11?['energySpot','WTI','USD/tønde',['EIA','EIA via FRED']]:
    feed.id===23?['energyPower','DK1','DKK/MWh',['Energinet']]:null
  if(!pair)return null
  const [key,id,unit,sources]=pair
  const group=energy?.groups?.[key]
  const item=group?.items?.find(i=>i.id===id)
  if(!item||item.cached!==false||feed.unit!==unit||item.unit!==unit||!sources.includes(item.source)||
    !(group.attempted>since&&group.success>=group.attempted&&group.success<=now)||
    !Array.isArray(item.points)||!item.points.every((p,i)=>Array.isArray(p)&&p.length===2&&Number.isSafeInteger(p[0])&&
      Number.isFinite(p[1])&&(!i||p[0]>item.points[i-1][0])))return null
  const index=item.points.findIndex(([t])=>t===feed.points.at(-1)[0])
  if(index<policy.minMatchingObservations-1||!feed.points.slice(-policy.minMatchingObservations).every(([t,v],i)=>{
    const row=item.points[index-policy.minMatchingObservations+1+i]
    return t===row[0]&&v===row[1]
  }))return null
  const newer=item.points.slice(index+1).filter(([t])=>t<=now)
  if(!newer.length)return null
  const points=[...feed.points,...newer].slice(-150)
  if(id==='DK1'&&!points.slice(-newer.length).every(([t],i)=>t===feed.points.at(-1)[0]+(i+1)*900000))return null
  return {...feed,points,insight:{state:'error'},
    attribution:(feed.attribution?feed.attribution+' ':'')+'Suppleret fra Energi ('+item.source+'). Hovedkilden har fortsat en fejl.'}
}
