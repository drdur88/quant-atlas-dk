(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const clean = text => text.toLocaleLowerCase('da').normalize('NFD').replace(/\p{M}/gu,'');
  const route = name => '#profil/' + encodeURIComponent(name);
  const profiles = new Map([...document.querySelectorAll('article[data-group]')].map(card => {
    const name = card.querySelector('h3').textContent;
    const group = card.dataset.group;
    const caption = card.querySelector('small').textContent;
    const themes = card.dataset.themes.split('|');
    const description = card.querySelector('p').textContent;
    const text = clean([name, caption, group, description, card.querySelector('details').textContent, ...themes].join(' '));
    return [name, {name, card, group, caption, themes, description, text}];
  }));
  const ordered = [...profiles.values()].sort((a,b) => a.name.localeCompare(b.name, 'da'));
  const allThemes = [...new Set(ordered.flatMap(p => p.themes))].sort((a,b) => a.localeCompare(b,'da'));
  for (const {name} of ordered) $('centre').add(new Option(name));
  for (const theme of allThemes) $('theme').add(new Option(theme));
  const links = {
    'Kredit': ['effektiv-rente', 'Effektiv rente til udløb'],
    'Risiko': ['risikobudget', 'Risikobudget'],
    'Forsikring': ['expected-shortfall', 'Expected Shortfall'],
    'Værdiansættelse': ['value', 'Valueinvestering'],
    'Kvalitet': ['kvalitet', 'Kvalitet og lønsomhed'],
    'Adfærd': ['sentiment', 'Markedsstemning'],
    'Regnskaber': ['periodisering', 'Indtjeningens kontantandel'],
    'Kapitalallokering': ['aktivvaekst', 'Lav vækst i aktiver'],
    'Koncentration': ['korrelation', 'Korrelation'],
    'Langt ejerskab': ['geometrisk-afkast', 'Geometrisk gennemsnitsafkast'],
    'Porteføljevalg': ['omkostninger', 'Handelsomkostninger'],
    'Aktievalg': ['aktierangering', 'Aktierangering med maskinlæring'],
    'Virksomhedsdrift': ['kvalitet', 'Kvalitet og lønsomhed']
  };
  // Only these profiles explicitly cite the other person as inspiration.
  const influences = new Map([
    ['Li Lu', ['Warren Buffett', 'Charlie Munger']],
    ['Mohnish Pabrai', ['Warren Buffett']]
  ]);
  function neighbours(profile) {
    return ordered.filter(p => p !== profile).map(p => {
      const topics = profile.themes.filter(t => p.themes.includes(t));
      const pair = profile.group === 'Makkerpar' && p.caption === profile.caption;
      const mentor = influences.get(profile.name)?.includes(p.name);
      const inspired = influences.get(p.name)?.includes(profile.name);
      if (pair) return {p, type:'partner', label:'Makkerpar', rank:100};
      if (mentor || inspired) return {p, type:'inspiration', label:mentor ? 'Forbillede' : 'Inspireret af ' + profile.name.split(' ').at(-1), rank:90};
      if (topics.length) return {p, type:'theme', label:topics[0], rank:topics.length};
    }).filter(Boolean).sort((a,b) => b.rank - a.rank).slice(0,4);
  }

  function loadSelection() {
    try {
      const values = JSON.parse(localStorage.getItem('quantatlas.people') || '[]');
      return new Map(values.filter(([name, points]) => profiles.has(name) && Number.isInteger(points) && points >= 1 && points <= 100));
    } catch { return new Map(); }
  }
  let selected = loadSelection();
  const palette = ['#52dabb','#ffbd76','#95c7ff','#f696ab','#d8c0ff','#ffe784','#5ed2e1','#d5ddbc'];
  let focus = profiles.get(selected.keys().next().value) || profiles.get('Warren Buffett') || ordered[0];
  const percent = value => value.toLocaleString('da',{maximumFractionDigits:1}) + ' %';
  const setPick = (button, name) => {
    const added = selected.has(name);
    button.textContent = added ? 'Fjern fra portefølje' : 'Tilføj til portefølje';
    button.setAttribute('aria-pressed',String(added));
    button.setAttribute('aria-label', button.textContent + ' · ' + name);
  };
  function toggle(name) {
    if (selected.has(name)) selected.delete(name);
    else selected.set(name, 10);
    renderMix();
  }

  function renderNetwork() {
    $('centre').value = focus.name;
    $('edges').replaceChildren();
    $('nodes').replaceChildren();
    const points = [[50,47],[23,14],[77,14],[23,79],[77,79]];
    const views = [{p:focus,type:'primary-node'}, ...neighbours(focus)];
    views.forEach(({p, type, label},i) => {
      const [x,y] = points[i];
      const node = el(i ? 'a' : 'div', '', 'network-node ' + type);
      node.style.left = x + '%';
      node.style.top = y + '%';
      node.dataset.person = p.name;
      if (i) {
        node.href = route(p.name);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        for (const [k,v] of Object.entries({x1:points[0][0],y1:points[0][1],x2:x,y2:y,class:type})) line.setAttribute(k,v);
        $('edges').append(line);
      }
      const initials = p.name.split(' ').map(part => part[0]);
      const badge = el('span', initials[0] + initials.at(-1), 'network-initials');
      badge.setAttribute('aria-hidden','true');
      node.append(badge, el('strong', p.name.replace(/ “[^”]+”/, '')));
      if (label) node.append(el('small',label));
      $('nodes').append(node);
    });
    const tags = el('div', '', 'network-tags');
    for (const topic of focus.themes) {
      const tag = el('a', topic);
      tag.href = '#register';
      tag.title = 'Filtrér registret efter ' + topic;
      tag.onclick = () => resetFilters(topic);
      tags.append(tag);
    }
    const heading = el('h2',focus.name);
    heading.setAttribute('aria-label','Netværk for ' + focus.name);
    $('profileInfo').replaceChildren(el('small',focus.caption),heading,el('p',focus.description),tags);
    const filing = new Map([['Warren Buffett','berkshire'],['Li Lu','himalaya']]).get(focus.name);
    if(filing){
      const link=el('a','Se institutionens 13F-indberetninger →');
      link.href='./#radar/ejerskab/'+filing;
      link.style.cssText='display:inline-block;margin-top:12px;color:inherit;text-decoration:underline';
      $('profileInfo').append(link);
    }
    const read = links[focus.themes.find(t => links[t])];
    $('readMore').hidden = !read;
    if (read) {
      $('readMore').href = './#viden/' + read[0];
      $('readMore').textContent = 'Fra Videnscenter · ' + read[1] + ' →';
    }
    $('openProfile').href = '#' + focus.card.id;
    $('openProfile').onclick = () => {
      if (focus.card.hidden) resetFilters();
      focus.card.querySelector('details').open = true;
    };
    setPick($('pickFocus'), focus.name);
    showWeights();
  }
  $('pickFocus').onclick = () => toggle(focus.name);
  $('centre').onchange = () => location.hash = route($('centre').value);

  function showWeights() {
    const sum = [...selected.values()].reduce((a,b) => a+b, 0);
    const stops = [];
    let position = 0;
    for (const [name, points] of selected) {
      const end = position + 100 * points / sum;
      const color = palette[stops.length % palette.length];
      stops.push(color+' '+position+'% '+end+'%');
      profiles.get(name).share.textContent = percent(end - position);
      position = end;
    }
    document.querySelector('.ring').style.background = stops.length ? 'conic-gradient('+stops.join(',')+')' : '';
    document.querySelectorAll('.network-node').forEach(node => {
      const name = node.dataset.person;
      const weight = selected.has(name) ? 100 * selected.get(name) / sum : 0;
      node.style.setProperty('--weight', weight + '%');
      node.title = name + (weight ? ' · ' + percent(weight) + ' af porteføljen' : '');
    });
  }
  function save() {
    try {
      localStorage.setItem('quantatlas.people',JSON.stringify([...selected]));
      window.dispatchEvent(new Event('qa-saved'));
    }
    catch { $('saveNote').textContent = 'Browseren kunne ikke gemme dine valg.'; }
  }
  function renderMix(persist = true) {
    const mix = $('mix');
    mix.replaceChildren();
    const pairs = new Map();
    for (const [name, points] of selected) {
      const p = profiles.get(name);
      if (p.group === 'Makkerpar') pairs.set(p.caption,(pairs.get(p.caption)||0)+1);
      const row = el('div','','allocation');
      const dot = el('i','','allocation-dot');
      dot.style.background = palette[mix.childElementCount % palette.length];
      const link = el('a',name);
      link.href = route(name);
      const input = el('input');
      input.type='number'; input.min=1; input.max=100; input.value=points;
      input.setAttribute('aria-label','Point til '+name);
      input.onchange = () => {
        input.value = Math.min(100,Math.max(1,Math.round(Number(input.value)||1)));
        selected.set(name,Number(input.value));
        showWeights();
        save();
      };
      const remove = el('button','Fjern');
      remove.setAttribute('aria-label','Fjern '+name);
      remove.onclick = () => {
        const index = [...selected.keys()].indexOf(name);
        toggle(name);
        const remaining = mix.querySelectorAll('button');
        (remaining[index] || remaining[index-1] || $('sample')).focus();
      };
      p.share = el('strong');
      row.append(dot,link,input,p.share,remove);
      mix.append(row);
    }
    $('portfolioSize').textContent = $('total').textContent = selected.size;
    const together = [...pairs].filter(([,n])=>n===2).map(([pair])=>pair);
    $('relations').textContent = together.length ? 'Makkerpar i dit udvalg · '+together.join(' · ') :
      selected.size ? 'Vælg et navn for at se personens netværk.' : 'Vælg profiler fra netværket eller registret.';
    $('sample').hidden = selected.size > 0;
    for (const p of profiles.values()) setPick(p.pick,p.name);
    setPick($('pickFocus'),focus.name);
    showWeights();
    if (persist) save();
  }
  window.addEventListener('storage', event => {
    if (event.key === 'quantatlas.people' || event.key === null) {
      selected = loadSelection();
      renderMix(false);
    }
  });
  $('sample').onclick = () => {
    selected = new Map([['Howard Marks',40],['Bruce Karsh',25],['Li Lu',35]]);
    renderMix();
    $('mix').querySelector('input').focus();
  };

  function filterProfiles() {
    const words = clean($('q').value.trim()).split(/\s+/);
    const group = $('sel').value;
    const theme = $('theme').value;
    let count = 0;
    for (const p of profiles.values()) {
      p.card.hidden = !words.every(w => p.text.includes(w)) || Boolean(group && p.group !== group) || Boolean(theme && !p.themes.includes(theme));
      if (!p.card.hidden) count++;
    }
    $('count').textContent = count ? count + (count === 1 ? ' profil' : ' profiler') : 'Ingen profiler matcher. Prøv at nulstille filtrene.';
    $('resetFilters').disabled = !($('q').value || group || theme);
  }
  function resetFilters(theme = '') {
    $('q').value = $('sel').value = '';
    $('theme').value = theme;
    filterProfiles();
  }
  $('q').oninput = filterProfiles;
  $('sel').onchange = $('theme').onchange = filterProfiles;
  $('resetFilters').onclick = () => {resetFilters();$('q').focus();};
  for (const p of profiles.values()) {
    p.card.id = 'kort-' + clean(p.name).replace(/[^a-z0-9]+/g,'-');
    p.card.tabIndex = -1;
    const actions = el('div','','people-actions');
    const network = el('a','Netværk ↑');
    network.href = route(p.name);
    network.setAttribute('aria-label','Se netværk for ' + p.name);
    p.pick = el('button','','pick');
    p.pick.onclick = () => toggle(p.name);
    actions.append(p.pick,network);
    p.card.append(actions);
  }

  function showRoute(initial) {
    const hash = location.hash;
    if (hash.startsWith('#profil/')) {
      let name;
      try { name = clean(decodeURIComponent(hash.slice(8))); } catch { return; }
      const found = ordered.find(p => clean(p.name) === name);
      if (!found) return;
      focus = found;
      renderNetwork();
      document.title = focus.name + ' · People · QuantAtlas';
      if (!initial) {
        $('centre').focus({preventScroll:true});
        if ($('centre').getBoundingClientRect().top < document.querySelector('header').offsetHeight) window.scrollTo(0,0);
      }
    } else if (hash.startsWith('#kort-')) {
      const target = $(hash.slice(1));
      if (target?.matches('article[data-group]')) {
        if (target.hidden) resetFilters();
        target.querySelector('details').open = true;
        target.scrollIntoView();
        target.focus({preventScroll:true});
      }
    }
  }
  window.addEventListener('hashchange', () => showRoute(false));
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.hash === location.hash && link.hash.startsWith('#profil/')) showRoute(false);
  });
  const query = new URLSearchParams(location.search).get('q');
  if (query) $('q').value = query;
  filterProfiles();
  renderMix(false);
  renderNetwork();
  showRoute(true);
  if (!location.hash && query) $('register').scrollIntoView();
})();
