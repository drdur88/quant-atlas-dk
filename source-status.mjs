import {applyMarketSourceHold} from './market-source-holds.mjs'
import {qualityOf,elapsed,snapshotWarning} from './radar-quality.mjs'
import {publicSourceURL} from './public-source-link.mjs?v=748'
import {sourceStatusRows,sourceSummary,saveCsv,utc} from './free-data-export.mjs?v=751'
const panel = document.querySelector('#sourceStatus')
const query = panel.querySelector('input')
const filter = panel.querySelector('select')
const body = panel.querySelector('tbody')
const summary = panel.querySelector('#sourceCount')
const reload = panel.querySelector('#sourceReload')
// Enhancement is mounted by this view, without changing global navigation.
const exportButton = document.createElement('button')
exportButton.type='button';exportButton.className='outlined';exportButton.id='sourceDownload';exportButton.textContent='Hent synlige kilder (CSV)';exportButton.disabled=true
panel.querySelector('.mTools').append(exportButton)
const audit = document.createElement('div')
audit.id='sourceAudit';audit.className='sourceAudit';audit.hidden=true
const auditTime=document.createElement('p'),auditCounts=document.createElement('p'),auditNote=document.createElement('small')
audit.append(auditTime,auditCounts,auditNote);summary.after(audit)
let visibleEntries=[]
exportButton.addEventListener('click',()=>{
  if(!snapshot||!visibleEntries.length)return
  const date=utc(snapshot.now).slice(0,10)||'ukendt'
  saveCsv('QuantAtlas-kildestatus-'+date+'.csv',sourceStatusRows(visibleEntries,snapshot,{cached:!!issue}))
})
const labels = {
  ok: 'Automatisk', pending: 'Afventer første måling', key: 'Mangler adgang',
  error: 'Hentefejl', stale: 'Forældet', manual: 'Manuel', missing: 'Uden serie'
}
const catalogue = data.map((record,id) => ({record,id}))
  .sort((a,b) => a.record[0].localeCompare(b.record[0],'da'))
const valueFormat = new Intl.NumberFormat('da-DK',{maximumSignificantDigits:8})
const fetchedFormat = new Intl.DateTimeFormat('da-DK',{
  dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Copenhagen'
})
let measured = null, snapshot = null
let issue = ''
let lastRequest = 0
let linkedSource = ''

function render() {
  if (!measured) {
    summary.textContent = issue || 'Henter kildestatus…'
    exportButton.disabled=true;audit.hidden=true
    return
  }
  const rows = []
  const entries = []
  for (const {record,id} of catalogue) {
    const feed = applyMarketSourceHold(measured.get(id))
    const state = feed?.status ?? 'missing'
    const reference = feed?.seriesType === 'reference'
    if (filter.value === 'reference' ? !reference : filter.value && filter.value !== state) continue
    if (!match([record[0],record[1],record[2],feed?.label ?? '',...record[10]].join(' '),query.value)) continue
    entries.push({id,record,feed})
    const point = feed?.points.at(-1)
    const name = feed
      ? '<button type="button" class="sourceOpener" data-feed="'+id+'">'+esc(record[0])+'</button>'
      : '<button type="button" class="sourceOpener" data-detail="'+id+'">'+esc(record[0])+'</button>'
    const q = feed && qualityOf(feed,snapshot)
    const reliability = q?.attempts ? '<small>'+esc(q.availability)+'</small>' : ''
    const cadence = point ? '<small>'+esc(q.frequency+' · '+elapsed(q.age)+' ved udtræk')+'</small>' : ''
    const alert = state==='ok' && !reference && q && !q.ready ? '<small>'+esc(q.state)+'</small>' : ''
    const details = feed?.label || record[2]
    const value = point ? esc(valueFormat.format(point[1])+' '+feed.unit) : '–'
    const date = point ? '<small>'+esc(observation(feed,point[0]))+'</small>' : ''
    const note = (feed?.reason ? '<small>'+esc(feed.reason)+'</small>' : '') + (feed?.checkedMonth ? '<small>'+esc(feed.checkedMonth)+'</small>' : '') + (feed?.sourceLimitation ? '<small>'+esc(feed.sourceLimitation)+'</small>' : '')
    const source = publicSourceURL(feed?.sourceUrl)||publicSourceURL(record[7])
    const credit = feed?.attribution ? '<small>'+esc(feed.attribution)+'</small>' : ''
    const licenceUrl=publicSourceURL(feed?.licenseUrl)
    const licence = licenceUrl
      ? '<small><a target="_blank" rel="noopener noreferrer" href="'+esc(licenceUrl)+'">Brugsvilkår · '+esc(new URL(licenceUrl).hostname)+'</a></small>' : ''
    const kind = feed?.publicAlternative ? '<small class="sourceKind">Alternativ kilde</small>' : reference ? '<small class="sourceKind">Referencedata</small>' : ''
    rows.push('<tr><th scope="row">'+name+'<small>'+esc(details)+'</small>'+kind+'</th>'+
      '<td><span class="sourceState" data-state="'+esc(state)+'">'+esc(labels[state] ?? state)+'</span>'+alert+note+'</td>'+
      '<td class="sourceNumber">'+value+date+cadence+'</td>'+
      '<td>'+esc(feed?.success ? fetchedFormat.format(feed.success) : '–')+reliability+'</td>'+
      '<td>'+(source?'<a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer" aria-label="'+
        esc('Besøg '+record[0]+' hos '+new URL(source).hostname)+'">Kilde ↗</a><small>'+esc(new URL(source).hostname)+'</small>':'<small>Uvalideret kildelink</small>')+credit+licence+'</td></tr>')
  }
  body.innerHTML = rows.join('') || '<tr><td colspan="5"><button type="button" class="sourceOpener" data-reset>Ingen kilder matcher. Ryd søgning og filtre</button></td></tr>'
  const result = 'Viser '+rows.length+' af '+catalogue.length+' kilder'
  summary.textContent = issue ? result+' · '+issue : result
  visibleEntries=entries;exportButton.disabled=!entries.length
  const count=sourceSummary(entries,snapshot)
  audit.hidden=false
  auditTime.textContent=Number.isFinite(snapshot?.now)?'Dataudtræk: '+fetchedFormat.format(snapshot.now)+' (dansk tid). '+snapshotWarning(snapshot.now):'Dataudtrækkets tidspunkt mangler.'
  auditCounts.textContent=count.ready+' klar · '+count.reference+' referencedata · '+count.review+' med behov for kontrol · '+count.missing+' uden serie'
  auditNote.textContent='Klar betyder bestået eksisterende kvalitetskontrol ved det viste udtræk, ikke bevis for kildens rigtighed eller livekurs. CSV indeholder de filtrerede kilder, seneste observationer, hentetidspunkter og kendt kildehenvisning. Kontroller udbyderens brugsvilkår.'
}

export async function showSourceStatus(id) {
  if (id !== undefined && /^\d+$/.test(id) && data[Number(id)]) {
    linkedSource = data[Number(id)][0]
    query.value = linkedSource
    filter.value = ''
  } else if (id === '' && linkedSource) {
    if (query.value === linkedSource) query.value = ''
    linkedSource = ''
  }
  render()
  if (reload.disabled) return
  reload.disabled = true
  lastRequest = Date.now()
  try {
    const snapshotTime = await readStatus()
    snapshot = window.radarStatus||{now:snapshotTime}
    measured = new Map(feedRows.map(feed => [feed.id,feed]))
    issue = ''
    if (location.hash.split('/')[1] === 'kildestatus') {
      document.querySelector('#worldDate').textContent = 'Dataudtræk: '+fetchedFormat.format(snapshotTime)+' · dansk tid'
    }
  } catch {
    issue = measured ? 'Genindlæsning mislykkedes. Viser senest indlæste data.' : 'Kunne ikke hente kildestatus. Prøv at genindlæse.'
  } finally {
    reload.disabled = false
    render()
  }
}
function refreshVisible() {
  if (!document.hidden && location.hash.startsWith('#marked/kildestatus') && Date.now()-lastRequest >= 180000) {
    showSourceStatus()
  }
}
document.addEventListener('visibilitychange',refreshVisible)
setInterval(refreshVisible,60000)
reload.addEventListener('click',() => showSourceStatus())
query.addEventListener('input',render)
filter.addEventListener('change',render)
body.addEventListener('click',event => {
  if(event.target.closest('[data-reset]')){
    query.value = filter.value = ''
    render()
    query.focus()
    return
  }
  const opener = event.target.closest('button[data-feed]')
  if (opener) openWhenReady(Number(opener.dataset.feed))
})
