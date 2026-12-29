import {applyMarketSourceHold,marketSourceHold,heldSourceReason} from './market-source-holds.mjs'
// Download already-published data without extra endpoints or dependencies.
// Machine-readable timestamps are UTC; unknown values are empty rather than
// silently converted to zero. Spreadsheet-formula-like text is escaped.
import {qualityOf} from './radar-quality.mjs'
import {sites,channels,archive,coveragePair,AIS_CHANGE_NOTICE,AIS_REGIME_BEFORE,AIS_REGIME_AFTER} from './coverage-model.mjs?v=743'
import {categories,day,weeks,duration,validate,parseDate,dayKey,explain,limit,firstIndex} from './geo-impact-model.mjs'

function field(value){
 if(value===null||value===undefined||typeof value==='number'&&!Number.isFinite(value))return '""'
 let text=String(value)
 // Prevent formulas in consumer spreadsheets, including text with preceding
 // spaces, tabs or carriage returns. Numeric negatives stay numeric.
 if(typeof value==='string'&&!(text===text.trim()&&/^-\d+(?:[,.]\d+)?$/.test(text))&&(/^[\s\uFEFF]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text)))text="'"+text
 return '"'+text.replaceAll('"','""')+'"'
}
export function csv(rows){
 if(!Array.isArray(rows)||!rows.every(Array.isArray))throw Error('Ugyldige CSV-rækker')
 return '\uFEFF'+rows.map(row=>row.map(field).join(';')).join('\r\n')+'\r\n'
}
export function saveCsv(filename,rows){
 const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}))
 const link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export function utc(t){
 return Number.isSafeInteger(t)&&t>0&&t<=8640000000000000?new Date(t).toISOString():''
}
function number(n){return Number.isFinite(n)?n:null}
function safeUrl(value){
 try{
  const u=new URL(value)
  if(u.protocol!=='https:'||u.username||u.password||/(?:api.?key|access.?key|token|secret|password|auth|credential|signature|session)=/i.test(u.hash))return ''
  // Public dataset selectors are useful provenance, but never export a URL
  // with a query key that looks like a credential.
  for(const key of u.searchParams.keys())if(/(?:api.?key|access.?key|token|secret|password|auth|credential|signature|session)/i.test(key))return ''
  return u.href
 }catch{return ''}
}

export const sourceColumns=['kilde_id','kilde','udgiver','serie','enhed','kildestatus','serie_type','kvalitetsstatus','seneste_observation_utc','seneste_vaerdi','seneste_hentningsforsoeg_utc','seneste_vellykket_hentning_utc','snapshot_utc','observation_alder_ms_ved_snapshot','estimeret_observationsfrekvens','gyldige_hentninger','registrerede_hentningsforsoeg','huller_i_timeserie','kilde_url','tilskrivning','brugsbetingelser_url','visning','aarsag_offentlig_ved_pause','kildebegraensning','automatisk_hentning_paa_pause']
export function sourceStatusRows(entries,snapshot,{cached=false}={}){
 const at=snapshot?.now
 return [sourceColumns,...entries.map(({id,record,feed:original})=>{
  const feed=applyMarketSourceHold(original)
  if(!Array.isArray(record))throw Error('Ugyldig katalogrække')
  const q=feed?qualityOf(feed,snapshot):null,last=feed?.points?.at(-1)
  const point=Array.isArray(last)&&Number.isSafeInteger(last[0])&&Number.isFinite(last[1])?last:null
  // Preserve the published value and label its status; do not imply that an
  // old observation is a current price or validate its provider accuracy.
  return [id,record[0],record[1],feed?.label||'',feed?.unit||'',feed?.status||'missing',feed?.seriesType||'',q?.state||'Uden serie',utc(point?.[0]),point?.[1]??'',utc(feed?.attempted),utc(feed?.success),utc(at),Number.isFinite(q?.age)&&q.age>=0?q.age:'',q?.frequency||'',q?.successes??'',q?.attempts??'',q?.gaps??'',safeUrl(feed?.sourceUrl)||safeUrl(record[7]),feed?.attribution||'',safeUrl(feed?.licenseUrl),cached?'senest_indlaeste_snapshot':'indlaest_snapshot',heldSourceReason(feed),marketSourceHold(feed?.id)?.limitation||'',marketSourceHold(feed?.id)?'ja':'']
 })]
}
export function sourceSummary(entries,snapshot){
 const result={total:entries.length,series:0,ready:0,reference:0,review:0,missing:0}
 for(const {feed} of entries){
  if(!feed){result.missing++;continue}
  result.series++
  const q=qualityOf(feed,snapshot)
  if(q.state==='Klar')result.ready++
  else if(q.state==='Referencedata')result.reference++
  else result.review++
 }
 return result
}

const providers={ship:{name:'Open Waters AIS volunteer database',url:'https://openwaters.io/ais/',seconds:300},plane:{name:'adsb.lol',url:'https://www.adsb.lol/',seconds:60}}
const license='https://opendatacommons.org/licenses/odbl/1-0/'
export const coverageColumns=['omraade_id','omraade','centrum_breddegrad','centrum_laengdegrad','radius_km','stikproeve_utc','kanal','stikproeve_reference_utc','status','antal_modtagne_friske_positioner','median_position_alder_sekunder','graense_position_alder_sekunder','kilde','kilde_url','licens_url','fortolkning','reference_tid_type','kilderegime','kilderegime_reference_utc','kilderegime_reference_type','kilderegime_note','kilderegime_kilde','sammenligningsstatus','aendring_modtagne_positioner']
export function coverageRows(doc,siteId='all'){
 const frames=archive(doc).frames
 const selected=siteId==='all'?sites:sites.filter(s=>s.id===siteId)
 if(!selected.length)throw Error('Ukendt område')
 return [coverageColumns,...frames.flatMap((frame,index)=>selected.flatMap(site=>channels.map((kind,i)=>{
  const row=frame.rows[site.id][i],provider=providers[kind],previous=frames[index-1],pair=coveragePair(kind,row,previous?.rows[site.id][i],frame.at,previous?.at),regime=pair.regime
  const status=row===null?'no_response':row[0]===0?'no_fresh_positions':'positions_received'
  return [site.id,site.name,site.lat,site.lon,100,utc(frame.at),kind,utc(row?.[2]),status,row?.[0]??'',row?.[1]??'',provider.seconds,provider.name+(regime?.id===AIS_REGIME_BEFORE?' (AISHub and other source contributors)':''),provider.url,license,'Modtagne positioner er ikke total trafik. Ved nul er der modtaget 0 friske positioner. Den historiske status no_response betyder ingen valideret måling (fx fejl, afvist/for gammel data eller kildepause), ikke nødvendigvis manglende HTTP-svar. Trafikniveauet er ukendt.',row===null?'':kind==='ship'?'lokal_hentetid':'udbyderens_svartid',regime?.id||'',utc(regime?.reference),regime?.referenceType||'',
   regime?(regime.id===AIS_REGIME_AFTER?'Anmeldt nyt kilderegime fra 1. januar 2027; AISHub og aisstream.io udgår ifølge Open Waters.':'Før anmeldt kildeskift 1. januar 2027.')+' UTC-dato er analytisk grænse; faktisk skiftetid, kildeindhold og trafikdækning er ikke verificeret.':'',
   regime?AIS_CHANGE_NOTICE:'',pair.comparison,pair.delta??'']
 }))) ]
}
export function coverageSummary(doc,siteId){
 const frames=archive(doc).frames
 if(!sites.some(s=>s.id===siteId))throw Error('Ukendt område')
 return channels.map((kind,i)=>{
  const result={kind,frames:frames.length,positions:0,zero:0,unavailable:0}
  for(const frame of frames){
   const row=frame.rows[siteId][i]
   if(row===null)result.unavailable++
   else if(row[0]===0)result.zero++
   else result.positions++
  }
  return result
 })
}

export const impactColumns=['passage_id','passage','arkiv_slutdato_utc','uge_start_utc','uge_slut_utc','rolle','dage_med_tal','passager_i_alt','containerskibe_passager','toerlastskibe_passager','stykgodsskibe_passager','ro_ro_skibe_passager','tankskibe_passager','reference_uger_komplette','reference_gennemsnit_passager','reference_stikproeve_standardafvigelse','z_score','markeringsgraense_abs_z','markering','statusnote','kilde','kilde_url']
export function impactWeekRows(doc,site,index){
 const data=validate(doc)
 if(!site||!Object.hasOwn(data.series,site.id)||typeof site.name!=='string'||!Number.isInteger(index)||index<firstIndex||index>=duration)throw Error('Ukendt passage eller uge')
 const report=explain(data.series[site.id],index),start=parseDate(data.end)-(duration-1)*day,at=start+index*day
 return [impactColumns,...report.past.map((week,i)=>{
  const end=at-7*(weeks-i)*day,selected=i===weeks
  return [site.id,site.name,data.end,dayKey(end-6*day),dayKey(end),selected?'valgt_uge':'referenceuge',week.count,week.total??'',...Array.from({length:categories.length},(_,j)=>week.types?.[j]??''),selected?report.complete:'',selected?number(report.typical):'',selected?number(report.sigma):'',selected?number(report.score):'',selected?limit:'',selected?report.reason?'ikke_vurderet':report.flag?'markeret':'indenfor':'',selected?report.reason||'':'','IMF PortWatch','https://portwatch.imf.org/']
 })]
}
