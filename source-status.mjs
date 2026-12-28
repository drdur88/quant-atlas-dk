import {qualityOf,elapsed} from './radar-quality.mjs'
const panel = document.querySelector('#sourceStatus')
const query = panel.querySelector('input')
const filter = panel.querySelector('select')
const body = panel.querySelector('tbody')
const summary = panel.querySelector('#sourceCount')
const reload = panel.querySelector('#sourceReload')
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
    return
  }
  const rows = []
  for (const {record,id} of catalogue) {
    const feed = measured.get(id)
    const state = feed?.status ?? 'missing'
    const reference = feed?.seriesType === 'reference'
    if (filter.value === 'reference' ? !reference : filter.value && filter.value !== state) continue
    if (!match([record[0],record[1],record[2],feed?.label ?? '',...record[10]].join(' '),query.value)) continue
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
    const note = (feed?.reason ? '<small>'+esc(feed.reason)+'</small>' : '') + (feed?.checkedMonth ? '<small>'+esc(feed.checkedMonth)+'</small>' : '')
    const source = /^https:\/\//i.test(feed?.sourceUrl) ? feed.sourceUrl : record[7]
    const credit = feed?.attribution ? '<small>'+esc(feed.attribution)+'</small>' : ''
    const licence = /^https:\/\//i.test(feed?.licenseUrl)
      ? '<small><a target="_blank" rel="noopener noreferrer" href="'+esc(feed.licenseUrl)+'">Brugsvilkår</a></small>' : ''
    const kind = feed?.publicAlternative ? '<small class="sourceKind">Alternativ kilde</small>' : reference ? '<small class="sourceKind">Referencedata</small>' : ''
    rows.push('<tr><th scope="row">'+name+'<small>'+esc(details)+'</small>'+kind+'</th>'+
      '<td><span class="sourceState" data-state="'+esc(state)+'">'+esc(labels[state] ?? state)+'</span>'+alert+note+'</td>'+
      '<td class="sourceNumber">'+value+date+cadence+'</td>'+
      '<td>'+esc(feed?.success ? fetchedFormat.format(feed.success) : '–')+reliability+'</td>'+
      '<td><a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer" aria-label="'+
        esc('Besøg '+record[0])+'">Kilde ↗</a>'+credit+licence+'</td></tr>')
  }
  body.innerHTML = rows.join('') || '<tr><td colspan="5"><button type="button" class="sourceOpener" data-reset>Ingen kilder matcher. Ryd søgning og filtre</button></td></tr>'
  const result = 'Viser '+rows.length+' af '+catalogue.length+' kilder'
  summary.textContent = issue ? result+' · '+issue : result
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
