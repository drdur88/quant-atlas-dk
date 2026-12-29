import {publicSourceURL as safeUrl} from './public-source-link.mjs?v=748'
import {applyMarketSourceHold,marketSourceHold,heldSourceReason} from './market-source-holds.mjs'
// Download already-published data without extra endpoints or dependencies.
// Machine-readable timestamps are UTC; unknown values are empty rather than
// silently converted to zero. Spreadsheet-formula-like text is escaped.
import {qualityOf} from './radar-quality.mjs'
import {sites,channels,archive,coveragePair,AIS_CHANGE_NOTICE,AIS_REGIME_BEFORE,AIS_REGIME_AFTER} from './coverage-model.mjs?v=749'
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
// Export only the latest already-rendered country series, not private view
// coordinates, local names, news, marker details, tracks or previous values.
// The stored date/time key is not a claim about publication time.
const countryPointBasis={
 23:'offentliggjort_leveringspris',70:'offentliggjort_leveringspris',
 84:'modelprognose_ikke_observeret_vind',88:'arkiveret_prognose_ikke_observeret_temperatur',
 85:'reanalyseret_ikke_direkte_stationsmaaling',86:'satellitscene_skydaekke',
 10:'faktor_merafkast',64:'faktor_maanedsafkast',65:'faktor_maanedsafkast',66:'faktorafkast',
 36:'bnpskoen_ikke_realiseret_bnp',68:'implicit_risikopraemie_ikke_realiseret_afkast'
}
function countryTimeBasis(id,quality){
 if([23,70].includes(id))return 'leveringsstart_utc'
 if([84,88].includes(id))return 'prognosens_gyldighedstid_utc'
 if(id===85)return 'reanalyseret_utc_doegn'
 if(id===33)return 'registreret_dato_tokyo_kl17_lokal_tid'
 return ['daily','weekly','monthly','quarterly','annual'].includes(quality?.period)?'registreret_periodedato_ikke_udgivelsestid':'kildens_registrerede_tidsnoegle'
}
export const countrySeriesColumns=['land_iso2','kilde_id','kilde','udgiver','serie','enhed','geografisk_afgraensning','punkt_type','tidsnoegle_type','seneste_gemte_tidsnoegle_utc','seneste_gemte_vaerdi','snapshot_utc','seneste_hentningsforsoeg_utc','seneste_vellykket_hentning_utc','observation_alder_ms_ved_snapshot','kildestatus','kvalitetsstatus','estimeret_observationsfrekvens','kilde_url','tilskrivning','brugsbetingelser_url','brugsbetingelser_status','eksport_status','begraensning']
export function countrySeriesRows(profile,snapshot,catalogue=[]){
 const at=snapshot?.now,code=profile?.code
 if(!/^[A-Z]{2}$/.test(code??'')||!Array.isArray(profile?.measures)||!utc(at))return [countrySeriesColumns]
 const rows=[]
 for(const m of profile.measures){
  const f=applyMarketSourceHold(m.f),p=f?.points?.at(-1)
  if(!Number.isInteger(f?.id)||!Array.isArray(p)||!utc(p[0])||p[0]>at||!Number.isFinite(p[1])||p[0]!==m.time||p[1]!==m.value)continue
  const q=qualityOf(f,snapshot)
  if(q.state==='Ugyldige observationer')continue
  const record=Array.isArray(catalogue?.[f.id])?catalogue[f.id]:[]
  const hold=marketSourceHold(f.id),held=!!hold||f.refreshHeld===true
  const rights=safeUrl(f.licenseUrl),source=safeUrl(f.sourceUrl)||safeUrl(record[7])
  rows.push([code,f.id,record[0]||'',record[1]||'',f.label||'',f.unit||'',
    m.scope||'Afgrænsning: se serietitel og kildedefinition; ikke automatisk nationalstatistik.',
    countryPointBasis[f.id]||'dateret_kildevaerdi',countryTimeBasis(f.id,q),
    held?'':utc(p[0]),held?'':p[1],utc(at),utc(f.attempted),utc(f.success),held?'':number(q.age)??'',
    f.status||'ukendt',q.state,q.frequency,source,f.attribution||'',rights,rights?'henvisning_i_udtraek':'ikke_dokumenteret',
    held?'vaerdi_tilbageholdt':'gemt_raavaerdi',
    'Udvalgt landerelateret serie, ikke samlet national måling. Tidsnøglen er ikke nødvendigvis offentliggørelsestid. '+
      (held?(hold?.limitation||'Ny deling sat på pause; tal udeladt.'):'Lokalt udtræk af allerede viste data, ikke ny tilladelse til viderebrug. '+(rights?'Kontrollér de angivne brugsvilkår.':'Brugsvilkår ikke dokumenteret i udtrækket; kontrollér kilden.'))])
 }
 return [countrySeriesColumns,...rows]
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
