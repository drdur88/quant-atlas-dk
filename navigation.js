// Both entry points use the same destinations and the same local bookmark counts.
;(() => {
  const header = document.querySelector('body > header')
  const people = header.hasAttribute('data-people')
  const home = people ? './' : ''
  const icon = path => '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'
  const sections = [
    ['marked', 'Markedsblik', 'Marked'],
    ['radar', 'Radar'],
    ['energi', 'Energi'],
    ['lab', 'Quant Lab', 'Lab'],
    ['viden', 'Videnscenter', 'Viden'],
    ['learning-paths', 'Learning Paths', 'Læring'],
    ['people', 'People'],
    ['katalog', 'Datakatalog', 'Kilder']
  ]
  const links = sections.map(([id, name, short]) => {
    const url = id === 'people' ? './investorer.html' : home + '#' + id
    const label = short ? '<span class="qa-wide">' + name + '</span><span class="qa-short">' + short + '</span>' : name
    return '<a href="' + url + '" aria-label="' + name + '" data-nav="' + id + '">' + label + '</a>'
  }).join('')
  const search = icon('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>')
  const bookmark = icon('<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>')
  const help = icon('<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4.4 2.3c-1.2.8-1.7 1.1-1.7 2.5M12 17h.01"/>')
  header.classList.add('qa-top')
  header.innerHTML = `
    <div class="wrap qa-head">
      <a class="brand" href="${home}#marked" aria-label="QuantAtlas, startside"><img src="./brand.svg" alt="">QuantAtlas</a>
      <nav aria-label="Hovedmenu">${links}</nav>
      <div class="qa-tools">
        <button id="omni" type="button" aria-label="Søg i hele QuantAtlas" title="Søg i hele QuantAtlas" aria-keyshortcuts="Control+k Meta+k">${search}<span>Søg</span><span class="shortcut">Ctrl K</span></button>
        <a class="qa-saved" data-nav="gemte" href="${home}#gemte" aria-label="Gemte" title="Se alt det gemte">${bookmark}<span class="qa-wide">Gemte</span><span class="saved-count"></span></a>
        <time id="clock" title="Dansk tid"></time>
        <button type="button" class="iconbtn" id="help" title="Hjælp og genveje" aria-label="Hjælp og genveje">${help}</button>
      </div>
    </div>`
  function reveal(){
    const row=header.querySelector('nav')
    const selected=row.querySelector('[aria-current="page"]')
    if(!selected||row.scrollWidth<=row.clientWidth)return
    row.scrollLeft+=selected.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-selected.offsetWidth)/2
  }
  window.addEventListener('hashchange',()=>requestAnimationFrame(reveal))
  window.addEventListener('load',reveal)
  const clock = header.querySelector('#clock')
  const format = new Intl.DateTimeFormat('da-DK', {timeZone:'Europe/Copenhagen', hour:'2-digit', minute:'2-digit',second:'2-digit'})
  function tick() {
    if (!document.hidden) clock.textContent = format.format(new Date()).replaceAll('.', ':') + ' DK'
  }
  tick()
  setInterval(tick, 1000)
  document.addEventListener('visibilitychange', tick)

  function local(key) {
    try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
  }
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
    const active = header.querySelector('[data-nav="people"]')
    active.classList.add('active')
    active.setAttribute('aria-current', 'page')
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
