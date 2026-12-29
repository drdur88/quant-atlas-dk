// Both entry points share one route list and the same browser preferences.
;(() => {
  const header = document.querySelector('body > header')
  const people = header.hasAttribute('data-people')
  const home = people ? './' : ''
  const icon = path => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'
  const sections = [
    ['Udforsk','<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/>',[
      ['marked','Jordkloden'],['marked/nyhedskort','Nyhedskort'],['marked/nyheder','Verdensnyheder'],['radar/overblik','Mit dashboard'],
      ['marked/skibsruter','Skibsruter'],['marked/forsyning','Forsyningskæder'],['marked/energi','Energilagre'],
      ['marked/afvigelser','Afvigelser på kortet'],['marked/geopolitik','Geopolitik · pause']
    ]],
    ['Markeder','<circle cx="12" cy="12" r="9"/><path d="M17 12a5 5 0 1 1-5-5m0 5 7-7"/><circle cx="12" cy="12" r="1"/>',[
      ['marked/signaler','Kurser og signaler'],['marked/raavarer','Råvarer'],['energi','Energi'],['marked/centralbanker','Centralbanker'],
      ['radar','Morgenblik'],['radar/portefoelje','Min portefølje'],['radar/agenter','Agentcenter'],['radar/analyser','Agentanalyser'],['radar/afvigelser','Afvigelser'],
      ['radar/netvaerk','Scenarier'],['radar/ejerskab','Ejerændringer'],['radar/overvaagning','Overvågning']
    ]],
    ['Quant Lab','<path d="M9 3h6m-5 0v7L4 19a1.5 1.5 0 0 0 1.4 2h13.2a1.5 1.5 0 0 0 1.4-2l-6-9V3M8 14h8"/>',[
      ['lab','Strategitest'],['radar/sammenlign','Sammenlign'],['lab/portefolje','Test portefølje'],['lab/regimer','Markedsregimer'],['lab/forklaring','Modelforklaring'],['radar/test','Hypotesetest'],['radar/arena','Modelarena'],
      ['radar/relationer','Sammenhænge'],['radar/replay','Historik'],['radar/journal','Journal']
    ]],
    ['Bibliotek','<path d="M4 4v16M8 4v16m4-16v16m4-15 5 14"/>',[
      ['radar/forskning','Forskningsradar'],['viden/forskning','Artikler'],['people','Investorer'],['katalog','Datakatalog'],
      ['samlinger','Samlinger'],['marked/kildestatus','Kildestatus']
    ]],
    ['Læring','<path d="M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7"/>',[
      ['learning-paths','Læringsforløb'],['learning-paths/skills','Kompetencer'],['learning-paths/resources','Materialer'],['viden','Videnscenter']
    ]]
  ]
  const levels = {explorer:'Overblik',analyst:'Analytiker',quant:'Quant'}
  const descriptions = {
    explorer:'Start med konklusionen og få begreberne forklaret i almindeligt sprog.',
    analyst:'Gå direkte til nøgletal, sammenligninger og datagrundlag.',
    quant:'Undersøg beregninger, modelvalg, usikkerhed og metode.'
  }
  const defaults = {theme:'dark', level:'explorer', start:'marked',version:3}
  const paths = sections.flatMap(([, , items])=>items).filter(([id])=>id!=='people').concat([['gemte','Gemte']])
  const key = 'qa-display-v2'
  function local(key) {
    try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
  }
  const saved = local(key)
  const prefs = {
    theme:saved?.theme==='light'?'light':'dark',
    level:Object.hasOwn(levels,saved?.level)?saved.level:defaults.level,
    // The old default dashboard was stored even for a simple theme change.
    version:defaults.version,
    start:paths.some(([id])=>saved?.start===id)&&(saved.version===3||saved.start!=='radar/overblik')?saved.start:defaults.start
  }
  function setStart(){
    if(!people&&!location.hash)history.replaceState(null,'','#'+prefs.start)
  }
  setStart()
  window.addEventListener('hashchange',setStart)
  const globeIcon=icon('<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>')
  const search = icon('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>')
  const bookmark = icon('<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>')
  const help = icon('<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4.4 2.3c-1.2.8-1.7 1.1-1.7 2.5M12 17h.01"/>')
  const settings = icon('<path d="M3 6h6m4 0h8M3 12h12m4 0h2M3 18h2m4 0h12"/><circle cx="11" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>')
  const sun = icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>')
  const moon = icon('<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>')
  const close = icon('<path d="M6 6l12 12M6 18 18 6"/>')
  const chevron = icon('<path d="m7 10 5 5 5-5"/>')
  const link = ([id,name]) => '<a data-nav="'+id+'" href="'+(id==='people'?'./investorer.html':home+'#'+id)+'">'+name+'</a>'
  header.classList.add('qa-top')
  header.innerHTML = `
    <a class="brand" href="${home}#marked" aria-label="QuantAtlas, åbn jordkloden"><img src="./brand.svg" alt=""><span>Quant<span>Atlas</span></span></a>
    <div class="qa-crumb"></div>
    <div class="qa-tools">
      <a id="goGlobe" href="${home}#marked" title="Åbn jordkloden" aria-label="Åbn jordkloden">${globeIcon}<span>Globus</span></a>
      <button id="omni" type="button" title="Søg i hele QuantAtlas" aria-keyshortcuts="Control+k Meta+k">${search}<span>Søg i QuantAtlas</span><span class="shortcut">Ctrl K</span></button>
      <a class="qa-saved" data-nav="gemte" href="${home}#gemte" aria-label="Gemte" title="Se alt det gemte">${bookmark}<span class="saved-count"></span></a>
      <button id="qaTheme" type="button"></button>
      <button id="qaSettings" type="button" aria-haspopup="dialog" aria-label="Indstillinger og niveau">${settings}<span></span></button>
    </div>
    <div class="qa-dim" hidden></div>
    <nav class="qa-nav" aria-label="Hovedmenu">${sections.map(([name,svg,items],i)=>`
      <div class="qa-group">
        <button type="button" aria-expanded="false" aria-controls="qaGroup${i}">${icon(svg)}<span>${name}</span>${chevron}</button>
        <div class="qa-links" id="qaGroup${i}" hidden><div class="qa-sheet-head"><strong>${name}</strong><button type="button" aria-label="Luk menu">${close}</button></div>${items.map(link).join('')}</div>
      </div>`).join('')}
      <div class="qa-foot">
        <button type="button" id="help" title="Hjælp og genveje" aria-label="Hjælp og genveje">${help}<span>Hjælp og genveje</span></button>
        <time id="clock" title="Dansk tid"></time>
      </div>
    </nav>
    <dialog id="qaPrefs" aria-labelledby="qaPrefsTitle">
      <div class="qa-pref-head"><h2 id="qaPrefsTitle">Din visning</h2><button type="button" aria-label="Luk indstillinger">${close}</button></div>
      <fieldset><legend>Detaljeniveau</legend>
        ${Object.entries(levels).map(([id,name])=>`<label><input type="radio" name="qaLevel" value="${id}"><span><strong>${name}</strong><small>${descriptions[id]}</small></span></label>`).join('')}
      </fieldset>
      <label>Tema<select id="qaColor"><option value="dark">Mørkt</option><option value="light">Lyst</option></select></label>
      <label>Startside<select id="qaStart">${paths.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')}</select></label>
      <p role="status"></p>
      <button type="button" id="qaGuide">${help} Hjælp og genveje</button>
      <div class="qa-pref-foot"><button id="qaReset" type="button">Nulstil visning</button><button type="button" id="qaDone">Færdig</button></div>
    </dialog>`
  const by = id => header.querySelector('#'+id)
  const dialog = by('qaPrefs')
  const compact = matchMedia('(max-width:1100px)')
  const groups = Array.from(header.querySelectorAll('.qa-group'))
  const dim = header.querySelector('.qa-dim')
  function openMenu(group){
    for(const node of groups){
      const on = node === group
      node.firstElementChild.setAttribute('aria-expanded',String(on))
      node.lastElementChild.hidden = !on
    }
    dim.hidden = !((compact.matches||document.body.classList.contains('globe-home')) && group)
  }
  function closeMenu(){
    if(dim.hidden)return
    const button = header.querySelector('.qa-group > [aria-expanded=true]')
    openMenu(null)
    button?.focus({preventScroll:true})
  }
  for(const node of groups){
    node.firstElementChild.onclick = () => {
      const show = node.lastElementChild.hidden
      openMenu(show?node:null)
      if((compact.matches||document.body.classList.contains('globe-home'))&&show)node.querySelector('.qa-links a').focus({preventScroll:true})
    }
    node.querySelector('.qa-sheet-head button').onclick = closeMenu
  }
  dim.onclick = closeMenu
  header.querySelector('.qa-nav').addEventListener('click',event=>{
    if(event.target.closest('a[aria-current]')&&!dim.hidden)closeMenu()
  })
  header.querySelector('.qa-nav').addEventListener('focusout',e=>{
    if(!dim.hidden && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))openMenu(null)
  })
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})
  function mark(){
    const path = people ? 'people' : location.hash.slice(1)
    const onGlobe=/^marked(?:$|\/(skibsruter|forsyning|energi|centralbanker|afvigelser|geopolitik|nyhedskort)$)/.test(path)
    document.body.classList.toggle('globe-home',onGlobe)
    const items = Array.from(header.querySelectorAll('[data-nav]'))
    const best = items.filter(a=>path===a.dataset.nav || path.startsWith(a.dataset.nav+'/'))
      .sort((a,b)=>b.dataset.nav.length-a.dataset.nav.length)[0] || items.find(a=>a.dataset.nav==='marked')
    for(const a of items){
      a.classList.toggle('active',a===best)
      if(a===best)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    const current = onGlobe ? groups[0] : best.closest('.qa-group') || groups[0]
    groups.forEach(g=>g.classList.toggle('qa-current',g===current))
    const crumb = header.querySelector('.qa-crumb')
    const title = document.createElement('strong')
    title.textContent = best.dataset.nav==='gemte'?'Gemte':best.textContent
    crumb.replaceChildren(current.firstElementChild.textContent,title)
    openMenu(compact.matches||onGlobe?null:current)
    if(!compact.matches&&!onGlobe){
      const nav=current.parentElement
      const item=best.closest('.qa-group')?best:current
      nav.scrollTop=Math.max(0,item.getBoundingClientRect().bottom+nav.scrollTop-nav.getBoundingClientRect().bottom+20)
    }
  }
  header.addEventListener('click',e=>{if((compact.matches||document.body.classList.contains('globe-home'))&&e.target.closest('a'))openMenu(null)})
  window.atlasNavigation = mark
  compact.addEventListener('change',mark)
  mark()
  const color = by('qaTheme')
  function apply(save){
    const html = document.documentElement
    const changed = html.dataset.level && html.dataset.level!==prefs.level
    html.dataset.theme = prefs.theme
    html.dataset.level = prefs.level
    const light = prefs.theme==='light'
    color.innerHTML = light?moon:sun
    color.title = light?'Skift til mørkt tema':'Skift til lyst tema'
    color.setAttribute('aria-label',color.title)
    by('qaSettings').querySelector('span').textContent = levels[prefs.level]
    by('qaSettings').title = 'Indstillinger · '+levels[prefs.level]
    by('qaSettings').setAttribute('aria-label',levels[prefs.level]+' · Indstillinger')
    by('qaStart').value = prefs.start
    by('qaColor').value = prefs.theme
    dialog.querySelector('input[value="'+prefs.level+'"]').checked = true
    const info = dialog.querySelector('p')
    info.textContent = 'Valgene gemmes i denne browser. Direkte links åbner altid den valgte side.'
    if(save)try { localStorage.setItem(key,JSON.stringify(prefs)) }
    catch { info.textContent='Browseren tillader kun ændringer i denne fane.' }
    if(changed)window.dispatchEvent(new CustomEvent('qa-level',{detail:prefs.level}))
  }
  color.onclick = () => {prefs.theme=prefs.theme==='light'?'dark':'light'; apply(true)}
  by('qaSettings').onclick = () => {closeMenu();dialog.showModal()}
  dialog.querySelector('.qa-pref-head button').onclick = by('qaDone').onclick = () => dialog.close()
  by('qaGuide').onclick = () => {dialog.close();by('help').click()}
  by('qaReset').onclick = () => {Object.assign(prefs,defaults);apply(true)}
  dialog.onchange = () => {
    prefs.level = dialog.querySelector('input:checked').value
    prefs.start = by('qaStart').value
    prefs.theme = by('qaColor').value
    apply(true)
  }
  apply(false)
  const clock = header.querySelector('#clock')
  const format = new Intl.DateTimeFormat('da-DK', {timeZone:'Europe/Copenhagen', hour:'2-digit', minute:'2-digit',second:'2-digit'})
  function tick() {
    if (!document.hidden) clock.textContent = format.format(new Date()).replaceAll('.', ':') + ' DK'
  }
  tick()
  setInterval(tick, 1000)
  document.addEventListener('visibilitychange', tick)

  function list(key) {
    const items = local(key)
    return Array.isArray(items) ? items : []
  }
  window.atlasSaved = (sources = list('qa-sources').length) => ({
    sources,
    reading: list('qa-reading'),
    papers: list('qa-papers'),
    paths: list('qa-paths'),
    people: list('quantatlas.people'),
    pinned: local('quantLab/pinned')?.strategy
  })
  window.atlasBadge = sources => {
    const items = window.atlasSaved(sources)
    const total = items.sources + items.paths.length + items.reading.length + items.papers.length + items.people.length + Number(!!items.pinned)
    const badge = header.querySelector('.saved-count')
    badge.textContent = total || ''
    badge.parentElement.setAttribute('aria-label', total ? 'Gemte (' + total + ')' : 'Gemte')
  }
  for (const event of ['storage','pageshow','qa-saved','quantlab:change']) {
    window.addEventListener(event, () => window.atlasBadge())
  }
  window.atlasBadge()

  if (people) {
    const find = header.querySelector('#omni')
    find.onclick = () => location.assign('./#soeg')
    header.querySelector('#help').onclick = () => location.assign('./#hjaelp')
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        find.click()
      }
    })
  }
  if (/Mac|iPhone|iPad/.test(navigator.platform)) header.querySelector('.shortcut').textContent = '⌘ K'
})()
