// Connect snapshots, catalogues and saved work without starting the live streams.
;(() => {
  const pulse = $('#pulseStrip')
  const desktop = matchMedia('(min-width:1101px) and (min-height:620px)')
  const offline = document.currentScript?.src.startsWith('data:')
  let terminal, loadingTerminal
  const desk = $('#savedDesk')
  const standard = [27, 14, 11, 23, 15]
  const pref = 'qa-overview-v1'
  const labels = new Map([
    [1,'Fed funds'],[6,'€STR'],[11,'WTI · USD/tønde'],[14,'VIX'],[15,'BTC/USD'],
    [23,'DK1 · DKK/MWh'],[27,'USD/DKK'],[28,'USD/NOK'],[33,'USD/JPY'],
    [49,'SOFR'],[50,'EUR/USD'],[53,'EUR/SEK'],[92,'ETH/USD'],[93,'SOL/USDT']
  ])
  const number = new Intl.NumberFormat('da-DK', {maximumSignificantDigits:7})
  const percent = new Intl.NumberFormat('da-DK', {style:'percent',signDisplay:'exceptZero', maximumFractionDigits:2})
  const stamp = new Intl.DateTimeFormat('da-DK',{day:'numeric', month:'short',timeZone:'UTC'})
  const hour = new Intl.DateTimeFormat('da-DK',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Copenhagen'})
  const activity = {
    1:['Centralbanker','#marked/centralbanker'], 6:['Centralbanker','#marked/centralbanker'],
    11:['Sammenlign WTI og Brent','#energi/priser/WTI/90/Brent'], 14:['Volatilitet','#viden/volatilitet'],
    23:['Sammenlign DK1 og DK2','#energi/el/DK1/1/DK2'], 37:['Rentekurven','#viden/kurvestejling'],
    56:['Berkshire i People','./investorer.html?q=Berkshire'], 72:['Energilagre','#energi/lagre'],
    79:['Skibsruter','#marked/skibsruter'], 84:['El og produktion','#energi/el']
  }
  let snapshot, problem = false, focusIds = preferences()

  function preferences() {
    try {
      const ids = JSON.parse(localStorage.getItem(pref))
      if (Array.isArray(ids) && ids.length && ids.every(i => Number.isInteger(i) && data[i])) {
        return [...new Set(ids)].slice(0,5)
      }
    } catch {}
    return standard.slice()
  }
  function home() {
    return page === 'marked' && !['nyheder','raavarer','signaler','kildestatus'].includes(location.hash.split('/')[1])
  }
  window.loadMeasurements = () => {
    if (!feedRows.length || Date.now() - lastRead > 60000) return readStatus()
    return Promise.resolve(snapshot)
  }
  function spark(points, color) {
    const values = points.slice(-30).map(point => point[1])
    if (values.length < 2) return ''
    const lo = Math.min(...values), hi = Math.max(...values)
    const xy = values.map((v,i) => {
      const y = lo === hi ? 15 : 27 - (v-lo)/(hi-lo)*24
      return [(1+i/(values.length-1)*74).toFixed(1),y.toFixed(1)]
    })
    return `<svg viewBox="0 0 78 30" aria-hidden="true" style="color:${color}">
      <path d="M${xy.join('L')}V30H1Z" fill="currentColor" opacity=".10"/>
      <polyline points="${xy.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>
      <circle cx="75" cy="${xy.at(-1)[1]}" r="2" fill="currentColor"/></svg>`
  }
  function tile(id) {
    const r = feedBy(id)
    const name = (labels.get(id) || r?.label || data[id][0]) + (r?.kind==='close'?' · timeluk':'')
    const latest = r?.points.at(-1)
    if (!latest || !Number.isFinite(latest[1])) {
      return `<a class="pulseItem" href="#marked/kildestatus/${id}"><span>${esc(name)}</span><b>Ingen observation</b><small>Se kildestatus →</small></a>`
    }
    const [ts, value] = latest
    const prev = r.points.at(-2)?.[1]
    const available = !problem && r.status === 'ok'
    const hasChange = available && Number.isFinite(prev)
    const change = value - prev
    const tone = !hasChange || change === 0 ? '#b1c7d8' : change > 0 ? '#64e5c4' : '#ff999f'
    // Rates move in percentage points. For non-positive baselines use the absolute difference.
    const delta = !available ? (problem?'Ikke opdateret':r.status==='stale'?'Forældet':'Tjek status') : !hasChange ? '–'
      : r.unit==='%' || prev<=0 || value<0 ? (change>0?'+':'')+number.format(change)+(r.unit==='%'?' pp':'')
      : percent.format(change/prev)
    const intra = ts%86400000 || r.kind==='close' || id===23 || id===70
    const date = intra ? new Intl.DateTimeFormat('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short'}).format(ts)+' '+hour.format(ts).replace('.',':') : stamp.format(ts)
    const title = r.label+(r.kind==='close'?' · timeluk':'')+' · '+number.format(value)+' '+r.unit+' · '+observation(r,ts)+' · Ændring fra forrige måling, kurve for op til 30 observationer'
    return `<button type="button" class="pulseItem" data-metric="${id}" title="${esc(title)}">
      <span>${esc(name)}</span><b>${number.format(value)}${r.unit==='%'?' %':''}</b>
      <small><em style="color:${tone}">${esc(delta)}</em>${esc(date)}</small>
      ${spark(r.points,tone)}</button>`
  }
  function drawPulse() {
    pulse.hidden = !home()
    if (terminal?.render({enabled:desktop.matches && !pulse.hidden,ids:focusIds,problem,snapshot})) return
    // Keep the globe at its final width during the desktop import. If the
    // module fails, release the space and draw the original strip immediately.
    let pending=!terminal && loadingTerminal && desktop.matches && !pulse.hidden
    if (pending) {
      try { pending=JSON.parse(localStorage.getItem('qa-radar-terminal-v1'))?.open!==false } catch {}
    }
    if (!terminal) pulse.classList.toggle('qa-terminal',!!pending)
    if (pulse.hidden) return
    if (pending || !feedRows.length) {
      pulse.innerHTML = problem
        ? '<button class="pulseMessage" id="pulseRetry">Målingerne kunne ikke hentes. Prøv igen ↻</button>'
        : '<span class="pulseMessage" role="status">Henter de seneste målinger…</span>'
      return
    }
    const active = pulse.contains(document.activeElement) ? document.activeElement : null
    const x = pulse.firstElementChild?.scrollLeft || 0
    pulse.innerHTML = `<div class="pulseSeries" role="group" aria-label="Seneste målinger og ændringer fra forrige observation">${focusIds.map(tile).join('')}</div>
      <button id="pulseEdit" aria-label="Tilpas målinger" title="Vælg op til fem målinger">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>Tilpas</button>`
    pulse.firstElementChild.scrollLeft = x
    if (active) pulse.querySelector(active.id ? '#'+active.id : '[data-metric="'+active.dataset.metric+'"]')?.focus({preventScroll:true})
  }
  function chooseMetrics() {
    const ids = new Set(focusIds)
    const candidates = feedRows.filter(r=>r.points.length && r.seriesType!=='reference')
    const choices = [...new Set([...focusIds,...standard,...candidates.map(r=>r.id)])]
    show(`<h2 id="modalTitle">Tilpas Markedsblik</h2>
      <p>Vælg op til fem målinger i den rækkefølge, du vil se dem. Kurverne viser op til 30 observationer. Ændringerne gælder siden den forrige måling.</p>
      <input id="pulseSearch" aria-label="Søg i målinger" type="search" placeholder="Søg efter måling eller kilde…">
      <span role="status" id="pulseCount"></span><div id="pulseChoices"></div>
      <div class="pulseActions"><button id="pulseReset">Standardvalg</button><button class="primary" id="pulseApply"></button></div>`)
    const search = $('#pulseSearch'), list = $('#pulseChoices'), apply = $('#pulseApply')
    function update() {
      const term = search.value.trim()
      list.innerHTML = choices.filter(i => !term || match([data[i][0],labels.get(i),feedBy(i)?.label].join(' '),term)).map(i=>{
        const r = feedBy(i)
        const rank = Array.from(ids).indexOf(i)
        return `<button aria-pressed="${rank>=0}" data-choose="${i}" ${rank<0 && ids.size>=5?'disabled':''}>
          <b>${rank>=0?rank+1:'+'}</b><span>${esc(r?.label||labels.get(i)||data[i][0])}<small>${esc(data[i][0])} · ${esc(r?.unit||'Ingen måling')}</small></span></button>`
      }).join('') || '<p>Ingen målinger matcher søgningen.</p>'
      $('#pulseCount').textContent = ids.size === 5 ? '5 af 5 valgt. Fjern en måling for at vælge en anden.' : ids.size+' af 5 valgt'
      apply.textContent = 'Vis '+ids.size+(ids.size===1?' måling':' målinger')
      apply.disabled = !ids.size
    }
    list.onclick = e=>{
      const b=e.target.closest('button')
      if (!b) return
      const id=Number(b.dataset.choose)
      if (ids.has(id)) ids.delete(id)
      else if (ids.size<5) ids.add(id)
      update()
      list.querySelector('[data-choose="'+id+'"]')?.focus({preventScroll:true})
    }
    $('#pulseReset').onclick = () => {ids.clear();standard.forEach(i=>ids.add(i));search.value='';update();list.scrollTop=0}
    apply.onclick = () => {
      focusIds = [...ids]
      try { localStorage.setItem(pref,JSON.stringify(focusIds)) } catch {toast('Valget gælder kun i denne fane')}
      modal.close()
      drawPulse()
    }
    search.oninput=update
    update()
  }
  pulse.onclick = e=>{
    const button = e.target.closest('button')
    if (!button) return
    if (button.id==='pulseEdit') chooseMetrics()
    else if (button.id==='pulseRetry') window.refreshPulse()
    else if (!pulse.classList.contains('qa-terminal') && button.hasAttribute('data-metric')) openWhenReady(Number(button.dataset.metric))
  }
  window.refreshPulse = async (force=true) => {
    if(!home() || document.hidden)return
    try { await (force ? readStatus() : window.loadMeasurements()) }
    catch { problem=true;drawPulse() }
  }
  window.addEventListener('atlas:measurements',e=>{
    problem=false
    snapshot=e.detail
    drawPulse()
    if(home() && Number.isFinite(snapshot)){
      const time=new Intl.DateTimeFormat('da-DK',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Copenhagen'})
      $('#worldDate').textContent='Dataudtræk: '+time.format(snapshot)+' · dansk tid'
    }
  })

  function link(label,url) {
    return `<a href="${esc(url)}">${esc(label)} <span aria-hidden="true">→</span></a>`
  }
  // Start from a catalogue entry or a measurement and keep the selected series.
  window.linkSource = async (id, box) => {
    const groups = collections.flatMap(([label,,,,names],i)=>names.includes(data[id][0])?[link(label,'#samlinger/'+i)]:[])
    box.innerHTML=groups.join('')
    try { await window.loadMeasurements() } catch { return }
    if (!box.isConnected) return
    const r=feedBy(id)
    if (!r?.points.length) return
    const measure=document.createElement('button')
    measure.className='openMeasure'
    measure.textContent='Se måling · '+r.label+' →'
    measure.onclick=()=>feedDetail(id)
    box.prepend(measure)
    box.insertAdjacentHTML('beforeend',link('Genspil historik','#radar/replay/'+id))
    if(window.labEligible?.(r)) box.insertAdjacentHTML('beforeend',link('Test i Quant Lab','#lab/'+id))
  }
  window.relatedMeasurement = r => {
    const links=[link('Kildestatus','#marked/kildestatus/'+r.id)]
    if(r.seriesType!=='reference'&&r.points.length)links.push(link('Forstå z-score','#viden/z-score'))
    if(r.points?.length>=25)links.push(link('Forklar afvigelsen','#radar/afvigelser/'+r.id))
    if(r.points?.length)links.push(link('Genspil historik','#radar/replay/'+r.id))
    if(r.id===56)links.push(link('Se 13F-positioner','#radar/ejerskab'))
    if(activity[r.id]) links.unshift(link(...activity[r.id]))
    $('#inner').insertAdjacentHTML('beforeend','<div class="sourceRelated">'+links.join('')+'</div>')
  }
  const modelNames = {trend:'Trend',momentum:'Momentum',ridge:'Ridge'}
  function showDesk() {
    if (page!=='gemte') return
    const {reading,papers,people,pinned}=window.atlasSaved(saved.size)
    const entries = reading.map(id=>window.quantLibrary?.find(x=>x.id===id)).filter(Boolean)
    const cards=[
      ['file','Opslag',entries.map(x=>[x.title,'#viden/'+x.id]),'#viden/gemte','Udforsk Videnscenter','#viden'],
      ['folder','Forskning',papers.filter(x=>x?.title&&x.url).map(x=>[x.title,'#viden/forskning/artikel/'+encodeURIComponent(x.url)]),'#viden/forskning/gemte','Find artikler','#viden/forskning'],
      ['chart','Quant Lab',Object.hasOwn(modelNames,pinned)?[[modelNames[pinned]+' · Åbn strategi','#lab/gemt']]:[],'#lab/gemt','Test en strategi','#lab'],
      ['people','People',people.filter(x=>Array.isArray(x)&&typeof x[0]==='string').map(([name])=>[name,'./investorer.html#profil/'+encodeURIComponent(name)]),'./investorer.html#portefolje','Find investorer','./investorer.html']
    ]
    const paths=window.savedLearningPaths?.()||[]
    if(paths.length)cards.push(['layers','Learning Paths',paths,'#learning-paths/mine','Find et spor','#learning-paths'])
    const notes=window.radarNotes?.()||[]
    if(notes.length)cards.push(['file','Journal',notes.map(n=>[n.title,'#radar/journal']),'#radar/journal','Åbn journal','#radar/journal'])
    desk.innerHTML=cards.map(([icon,title,items,url,label,emptyUrl])=>`<article>
      <a class="deskHeading" href="${items.length?url:emptyUrl}">${ic(icon)}${title}<span>${items.length}</span></a>
      ${items.slice(0,2).map(([name,to])=>`<a href="${esc(to)}" title="${esc(name)}">${esc(name)}</a>`).join('')}
      ${!items.length?link(label,emptyUrl):items.length>2?link('Vis alle '+items.length,url):''}
    </article>`).join('')
  }
  function update() {
    if (desktop.matches && home() && !terminal && !loadingTerminal) {
      loadingTerminal=true
      const request=offline?import('qa/terminal.mjs'):import('./terminal.mjs?v=811')
      request.then(({mountTerminal})=>{
        terminal=mountTerminal(pulse,{labels,redraw:drawPulse,source:openWhenReady})
        drawPulse()
      }).catch(()=>{loadingTerminal=false;drawPulse()})
    }
    drawPulse()
    if(home())window.refreshPulse(false)
    showDesk()
    // Keep the selected tab visible when arriving via a deep link on mobile.
    requestAnimationFrame(()=>{
      for(const row of $$('.world-tabs,.research-tabs,#layers')){
        const tab=row.querySelector('[aria-current]')
        if(!tab||row.scrollWidth<=row.clientWidth) continue
        row.scrollLeft+=tab.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-tab.offsetWidth)/2
      }
    })
  }
  desktop.addEventListener('change',update)
  window.addEventListener('hashchange',update)
  window.addEventListener('storage',e=>{
    if(e.key===pref){focusIds=preferences();drawPulse()}
    showDesk()
  })
  window.addEventListener('pageshow',e=>{if(e.persisted){focusIds=preferences();update()}})
  window.addEventListener('qa-saved',showDesk)
  window.addEventListener('quantlab:change',showDesk)
  document.addEventListener('visibilitychange',()=>window.refreshPulse(false))
  setInterval(()=>window.refreshPulse(false),180000)
  update()
})()

;(() => {
  const box = document.getElementById('globeBox')
  const toggle = document.getElementById('foldTools')
  const key = 'qa-globe-tools'
  function setFolded(folded) {
    box.classList.toggle('tools-folded',folded)
    toggle.setAttribute('aria-expanded',String(!folded))
    toggle.title = folded?'Vis kortværktøjer':'Skjul kortværktøjer'
    toggle.setAttribute('aria-label',toggle.title)
  }
  try { setFolded(localStorage.getItem(key)==='folded') } catch {}
  toggle.onclick = () => {
    const folded = !box.classList.contains('tools-folded')
    setFolded(folded)
    try { localStorage.setItem(key,folded?'folded':'open') } catch {}
  }
})()
