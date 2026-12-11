// Compare timestamps at the recorded snapshot, not against an observer's
// local clock. The UI separately tells the reader how old the snapshot is.
const hour=3600000,day=24*hour
export const periods=[
  ['intraday','Inden for dagen'],['daily','Daglig'],['weekly','Ugentlig'],
  ['monthly','Månedlig'],['quarterly','Kvartalsvis'],['annual','Årlig eller sjældnere'],['unknown','Ukendt frekvens']
]
export const isFast=r=>['intraday','daily'].includes(r.quality?.period)
export function elapsed(ms){
  if(!Number.isFinite(ms)||ms<0)return 'Ukendt alder'
  if(ms<60000)return 'Under 1 min.'
  if(ms<hour)return Math.floor(ms/60000)+' min.'
  if(ms<2*day)return Math.floor(ms/hour)+' t.'
  return Math.floor(ms/day)+' dage'
}
export function snapshotWarning(t,now=Date.now()){
  if(!Number.isFinite(t))return 'Tidspunkt mangler'
  if(t>now+5*60000)return 'Tjek tidspunktet for dataudtrækket'
  return now-t>6*hour?'Udtrækket er '+elapsed(now-t)+' gammelt. Senere ændringer er ikke med.':''
}

function attempt(feed){
  if(!Number.isSafeInteger(feed?.attempted)||feed.attempted<=0||!['ok','stale','error'].includes(feed.status))return null
  return [feed.attempted,Number(feed.status!=='error'&&feed.success>=feed.attempted)]
}
function records(samples,feed){
  const row=attempt(feed)
  const map=new Map((samples||[]).filter(pair=>Array.isArray(pair)&&pair.length===2))
  if(row)map.set(...row)
  return Array.from(map).sort(([a],[b])=>a-b).slice(-30)
}
export function updateReliability(previous,current){
  // Count each fetch attempt once, even if a cached feed spans hundreds of jobs.
  const next={}
  for(const s of [previous,current]){
    for(const f of s?.feeds||[]){
      const rows=records(next[f.id]||previous?.reliability?.[f.id],f)
      if(rows.length)next[f.id]=rows
    }
  }
  return next
}
export function qualityOf(feed,status){
  const points=feed?.points||[],at=status?.now
  const intervals=[]
  let invalid=false,gaps=0
  for(let i=0;i<points.length;i++){
    const [ts,v]=points[i]||[]
    if(!Number.isSafeInteger(ts)||!Number.isFinite(v)||ts>at){invalid=true;continue}
    if(!i)continue
    const dt=ts-points[i-1]?.[0]
    if(!(dt>0)){invalid=true;continue}
    if(feed.kind==='close'&&dt!==hour)gaps++
    if(i>=points.length-32)intervals.push(dt)
  }
  intervals.sort((a,b)=>a-b)
  const step=intervals[Math.floor(intervals.length/2)]
  const index=(!step||intervals.length<3)?6:step<.75*day?0:step<=2*day?1:step<=13*day?2:step<=45*day?3:step<=150*day?4:5
  const [period,frequency]=periods[index]
  const last=points.at(-1)?.[0]
  const age=at-last
  const over=feed?.maxAge>0&&age>feed.maxAge*day
  const samples=records(status?.reliability?.[feed?.id],feed)
  const successes=samples.reduce((n,[,ok])=>n+Number(ok===1),0)
  const availability=samples.length?'Vellykkede hentninger · '+successes+' af '+samples.length:'Ingen registrerede hentninger'
  const state=invalid?'Ugyldige observationer':!points.length?'Ingen data':
    feed.status==='error'?'Hentefejl':over||feed.status==='stale'?'Forældet':
    feed.status!=='ok'?'Kontrollér kilde':feed.seriesType==='reference'||feed.insight?.state==='reference'?'Referencedata':
    gaps||feed.insight?.state==='gap'?'Hul i timeserie':'Klar'
  return {period,frequency,step,state,age,gaps,successes,attempts:samples.length,availability,ready:state==='Klar'}
}
export function checkedFeeds(status){
  return (status?.feeds||[]).filter(feed=>qualityOf(feed,status).ready)
}
export function splitHorizon(rows){
  const fast=[],slow=[]
  for(const r of rows)if(r.quality?.ready)(isFast(r)?fast:slow).push(r)
  return {fast,slow}
}
