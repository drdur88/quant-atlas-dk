// Display/export semantics only. Do not fill missing observations or change
// numerical series, historical scores, or provider success timestamps.
const day=86400000
export function retrievalState(record={},cached=false,scope='gruppe'){
 const attempted=Number.isSafeInteger(record?.attempted)&&record.attempted>0?record.attempted:null
 const success=Number.isSafeInteger(record?.success)&&record.success>0?record.success:null
 const failed=attempted!==null&&(!success||attempted>success)||!!record?.error
 return {attempted,success,scope,state:failed?'seneste_forsoeg_uden_valideret_nyt_udtraek':cached?'tidligere_gemt':success?'hentet':'ukendt_hentetid'}
}
export function retrievalText(state,format=t=>new Date(t).toISOString()){
 if(!state)return 'Beregnet fra gemte input; ingen selvstændig hentning.'
 const group=state.scope==='gruppe'?'gruppe':'serie'
 const when=state.success?'Seneste vellykkede '+group+'hentning '+format(state.success)+'.':'Ingen dokumenteret vellykket '+group+'hentning.'
 if(state.state==='seneste_forsoeg_uden_valideret_nyt_udtraek')return 'Seneste forsøg'+(state.attempted?' '+format(state.attempted):'')+' gav ikke et valideret nyt udtræk. '+when
 if(state.state==='tidligere_gemt')return 'Tidligere gemte observationer. '+when
 return when
}
// Exact expected aligned interval starts in a half-open time window. Zero
// and negative observations are valid; missing slots remain missing.
export function intervalCoverage(points,start,end,intervalMs){
 if(!Number.isSafeInteger(intervalMs)||intervalMs<=0||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return null
 const first=Math.ceil(start/intervalMs),stop=Math.ceil(end/intervalMs)
 const expected=Math.max(0,stop-first)
 const actual=new Set((points||[]).filter(p=>Array.isArray(p)&&Number.isSafeInteger(p[0])&&Number.isFinite(p[1])&&p[0]>=start&&p[0]<end&&p[0]%intervalMs===0).map(p=>p[0])).size
 return {expected,available:actual,missing:Math.max(0,expected-actual)}
}
export function displayedIntervalCoverage(points,intervalMs){
 if(!points?.length||!Number.isSafeInteger(intervalMs)||intervalMs<=0)return null
 const first=points[0][0],last=points.at(-1)[0]
 if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first%intervalMs||last%intervalMs||last<first)return null
 return intervalCoverage(points,first,last+intervalMs,intervalMs)
}
export function deliveryCoverage(points,now,intervalMs){return intervalCoverage(points,now,now+day,intervalMs)}
const iso=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000?new Date(n).toISOString():''
const num=n=>Number.isFinite(n)?String(n).replace('.',','):''
export const pointKind=a=>a.id==='DK'?'beregnet_leveringsprisforskel':a.group==='energyPower'?'offentliggjort_leveringspris':a.parts?'beregnet_prisforskel':({energyGrid:'foreloebigt_kvartersgennemsnit',energyFutures:'forsinket_lukkekurs',energySpot:'offentliggjort_dagspris',energyMonthly:'maanedsobservation',supply:'maanedsobservation',vol:'handelsdagsvolumen'})[a.group]||'dateret_observation'
export function energyCsvRows({a,points,peer,snapshotAt,viewAt}){
 const head=peer?['Tid_UTC',a.id,peer.id,'Enhed']:['Tid_UTC','Værdi','Enhed','Serie']
 const meta=['dataudtraek_utc','visning_utc','punkt_type','tidsstatus','kilde','hentestatus','hentetid_niveau','seneste_vellykket_hentning_utc','sammenligningsstatus','sammenligningskilde','sammenlignings_hentestatus','sammenlignings_hentetid_niveau','sammenlignings_seneste_vellykket_hentning_utc']
 const isPower=a.group==='energyPower'||a.id==='DK'
 return [[...head,...meta],...points.map(([t,v,b])=>[
  iso(t),num(v),...(peer?[num(b),a.unit]:[a.unit,a.id]),
  iso(snapshotAt),iso(viewAt),pointKind(a),isPower?(t>viewAt?'kommende_levering':'leveringstid_paa_eller_foer_visning'):'dateret_observation',
  a.source||'',a.retrieval?.state||(a.parts?'beregnet_fra_gemte_input':'ukendt_hentetid'),a.retrieval?.scope||'',iso(a.retrieval?.success),
  peer?(Number.isFinite(b)?'matchet_observation':'ingen_observation_paa_samme_tid'):'',peer?.source||'',peer?.retrieval?.state||'',peer?.retrieval?.scope||'',iso(peer?.retrieval?.success)
 ])]
}
