;(() => {
  const sources = {
    arxiv: 'arXiv',
    quantitativeFinance: 'Quantitative Finance',
    financialMarkets: 'Journal of Financial Markets'
  }
  const filters = {query:'', topic:'', type:'', days:'', saved:false, limit:16}
  const day = 86400000
  let cache, pending, loadedAt = 0
  let saved = new Map()
  const valid = row => row && typeof row.title === 'string' &&
    /^https:\/\/(?:doi\.org\/10\.\d{4,9}\/[-a-z0-9._;()/:]+|arxiv\.org\/abs\/\d{4}\.\d{4,5})$/i.test(row.url) &&
    Number.isFinite(Date.parse(row.date))
  try {
    const stored = JSON.parse(localStorage.getItem('qa-papers') || '[]')
    saved = new Map(stored.filter(valid).map(row => [row.url,row]))
  } catch {}
  const date = value => new Date(value).toLocaleDateString('da-DK',{day:'numeric', month:'short',year:'numeric',timeZone:'UTC'})
  const checked = value => new Date(value).toLocaleString('da-DK',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Copenhagen'})
  const sortByDate = (a,b) => b.date.localeCompare(a.date)
  async function load() {
    if (cache && Date.now() - loadedAt < 600000) return cache
    if (!pending) {
      pending = fetch('./papers.json',{cache:'no-store',signal:AbortSignal.timeout(16000)})
        .then(async response => {
          if (!response.ok) throw Error()
          const data = await response.json()
          if (!data.sources || !Array.isArray(data.items)) throw Error()
          cache = {sources:data.sources,items:data.items.filter(valid)}
          loadedAt = Date.now()
          return cache
        })
        .finally(() => { pending = null })
    }
    return pending
  }

  function preview(container, article) {
    load().then(data => {
      if (!container.isConnected) return
      const keywords = article ? [article.title,...article.aliases].map(norm).filter(term => term.length >= 4) : []
      const direct = data.items.filter(row => keywords.some(term => norm(row.title).includes(term)))
      const matches = direct.length ? direct : data.items.filter(row => row.topic === article?.category)
      const specific = matches.length > 0
      const rows = (specific ? matches : data.items).slice(0,2)
      if (!rows.length) return
      container.innerHTML = '<h2>'+(specific?'Forskning om emnet':'Ny forskning')+'</h2>' +
        rows.map(row => '<a class="paper-teaser" target="_blank" rel="noopener noreferrer" href="'+esc(row.url)+'"><small>'+
          esc(row.venue)+' · '+date(row.date)+'</small>'+esc(row.title)+'</a>').join('') +
        '<a class="paper-all" href="#viden/forskning">Se al forskning</a>'
      container.hidden = false
    }).catch(() => {})
  }

  function card(row,i) {
    const marked = saved.has(row.url)
    const style = row.type === 'Preprint' ? 'exp' : 'est'
    return '<article class="kb-row paper-row"><div><div class="kb-meta"><span class="kb-badge '+style+'">'+esc(row.type)+
      '</span><span>'+esc(row.venue)+'</span><time>'+date(row.date)+'</time></div><h3><a href="'+esc(row.url)+
      '" target="_blank" rel="noopener noreferrer">'+esc(row.title)+'</a></h3><p>'+esc(row.authors || row.venue)+
      '</p><small>'+esc(row.topic)+'</small></div><button class="kb-mark" aria-pressed="'+marked+'" data-paper="'+i+
      '" aria-label="'+(marked?'Fjern fra læselisten':'Gem på læselisten')+' · '+esc(row.title)+'">'+ic('bookmark')+'</button></article>'
  }
  function status(data) {
    return '<div class="kb-box paper-sources"><h2>Kildestatus</h2>'+Object.entries(sources).map(([key,name]) => {
      const fallback = {quantitativeFinance:'openAlexQF',financialMarkets:'openAlexFM'}[key]
      const primary = data?.sources[key]
      const secondary = data?.sources[fallback]
      const row = secondary?.success > (primary?.success || 0) ? secondary : primary
      const text = row?.success ? (row.attempted > row.success ? 'Senest hentet ' : 'Opdateret ') + checked(row.success) : 'Afventer data'
      const provider = !row?.success || !fallback ? '' : row === secondary ? ' · OpenAlex' : ' · Crossref'
      return '<div>'+name+'<small>'+text+provider+'</small></div>'
    }).join('')+'</div><div class="kb-box"><h2>Om udvalget</h2><p>QuantAtlas søger hver 12. time i arXiv og to tidsskrifter via Crossref og OpenAlex. Titlens nøgleord afgør emnet. Oversigten viser op til 180 studier fra det seneste år.</p><p>Preprints kan være foreløbige. Tidsskriftsmærket angiver udgivelsesstedet. Fagfællebedømmelse af hver enkelt artikel er ikke verificeret.</p><p>Din læseliste gemmes i denne browser.</p></div>'
  }
  function option(label, value, choices) {
    return '<label class="kb-select"><select aria-label="'+label+'" data-pfilter="'+value+'">'+
      [[label,''],...choices].map(([name,id]) => '<option value="'+esc(id)+'" '+(filters[value]===id?'selected':'')+'>'+esc(name)+'</option>').join('')+
      '</select>'+ic('down')+'</label>'
  }
  async function open(query) {
    const section = $('#kbPapers')
    if (query !== undefined) filters.query = query
    const input = $('#kbSearch')
    input.value = filters.query
    input.placeholder = 'Søg efter titel, emne eller forfatter…'
    input.setAttribute('aria-label','Søg i forskning')
    document.title = 'Ny forskning · QuantAtlas'
    const side = section.querySelector('.kb-side')
    const rows = $('#kbRows')
    const panel = $('#kbFilters')
    const count = $('#kbCount')
    const clear = $('#kbClear')
    let data = cache, failed = false
    let visible = []
    function controls() {
      const topics = [...new Set([...(data?.items || []),...saved.values()].map(row => row.topic))].sort()
      if (!topics.includes(filters.topic)) filters.topic = ''
      panel.innerHTML = option('Alle emner','topic',topics.map(t=>[t,t]))+
        option('Udgivelse','type',[['Preprints','Preprint'],['Tidsskrifter','Tidsskrift']])+
        option('Hele perioden','days',[['Seneste 7 dage','7'],['Seneste 30 dage','30'],['Seneste 90 dage','90']])+
        '<button id="paperSaved" aria-pressed="'+filters.saved+'">'+ic('bookmark')+'Læseliste ('+saved.size+')</button>'
      side.innerHTML = status(data)
    }
    function render() {
      clear.hidden = !input.value
      const all = filters.saved ? [...saved.values()].sort(sortByDate) : data?.items || []
      visible = all.filter(row => (!filters.type || row.type===filters.type) && (!filters.topic || row.topic===filters.topic)
        && (!filters.days || Date.parse(row.date) >= Date.now()-Number(filters.days)*day)
        && match([row.title,row.authors,row.topic,row.venue,row.url].join(' '), filters.query))
      count.textContent = visible.length===1 ? '1 studie' : visible.length+' studier'
      const message = filters.saved && !saved.size ? 'Brug bogmærket ved et studie for at gemme det.' :
        !all.length && !filters.saved ? 'Afventer den første indlæsning fra kilderne.' : 'Ingen studier matcher dine valg.'
      rows.innerHTML = (failed?'<p role="status">Kunne ikke hente seneste oversigt. <button data-reload>Prøv igen</button></p>':'')+
        (visible.length?visible.slice(0,filters.limit).map(card).join(''):'<div class="kb-blank">'+message+'</div>')+
        (visible.length>filters.limit?'<button class="outlined kb-more" data-load>Vis flere studier</button>':'')
    }
    input.oninput = () => { filters.query = input.value; filters.limit = 16; render() }
    input.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) rows.querySelector('h3 a')?.click()
      if (event.key === 'Escape') clear.click()
    }
    clear.onclick = () => { input.value = ''; input.oninput(); input.focus() }
    panel.onchange = event => {filters[event.target.dataset.pfilter]=event.target.value; filters.limit=16; render()}
    panel.onclick = event => {
      if (!event.target.closest('#paperSaved')) return
      filters.saved = !filters.saved
      filters.limit = 16
      controls(); render(); $('#paperSaved').focus({preventScroll:true})
    }
    rows.onclick = event => {
      const button = event.target.closest('button')
      if (!button) return
      if (button.hasAttribute('data-reload')) {open(); return}
      if (button.hasAttribute('data-load')) {
        const first = filters.limit
        filters.limit += 16
        render()
        rows.querySelectorAll('h3 a')[first]?.focus()
        return
      }
      const i = Number(button.dataset.paper)
      const row = visible[i]
      if (!row) return
      if (saved.has(row.url)) saved.delete(row.url)
      else saved.set(row.url,row)
      try {localStorage.setItem('qa-papers',JSON.stringify([...saved.values()]))} catch { toast('Kun gemt i denne fane') }
      controls(); render()
      ;(rows.querySelector('[data-paper="'+i+'"]') || $('#paperSaved')).focus({preventScroll:true})
    }
    $('#paperReset').onclick = () => {
      Object.assign(filters,{type:'',topic:'',days:'',saved:false})
      controls(); clear.click()
    }
    count.textContent = 'Henter studier…'
    clear.hidden = !input.value
    if (cache || saved.size) {controls();render()}
    try { data = await load() } catch { failed = true }
    if (!section.isConnected) return
    controls();render()
  }
  window.paperLibrary = {open, preview}
})()
