;(()=>{
 const dialog=$('#finder'),term=$('#findTerm'),results=$('#findResults'),bar=$('#comparison')
 const pages=[
  ['Børsur','marked','globe','åbningstider aktier globus børser kort markeder'],
  ['Skibsruter','marked/skibsruter','globe','skibspassager shipping stræder portwatch'],
  ['Forsyningskæder','marked/forsyning','globe','havne import fragt supply chain'],
  ['Energimarkeder','energi','bolt','energy trading råolie brent wti spread ttf henry hub naturgas futures priser'],
  ['El og produktion','energi/el','bolt','day ahead elpriser dk1 dk2 vind sol strøm forbrug udveksling'],
  ['Lagre og ruter','energi/lagre','globe','olie gas eu eia usa lager LNG hormuz suez'],
  ['Energinyheder og viden','energi/nyt','file','energi nyheder el gas olie kul atomkraft kvoter co2'],
  ['Energilagre','marked/energi','bolt','olie gas eu eia usa lager'],
  ['Centralbanker','marked/centralbanker','bank','renter rentebeslutninger ECB Fed bank'],
  ['Geopolitik','marked/geopolitik','globe','risiko krig sanktioner'],
  ['Verdensnyheder','marked/nyheder','file','nyheder politik økonomi energi'],
  ['Råvarehandel','marked/raavarer','layers','kontrakter guld wti råolie kobber hvede volumen futures råvarer'],
  ['Kurser og signaler','marked/signaler','pulse','udsving bitcoin live målinger z score krypto datafejl'],
  ['Kildestatus','marked/kildestatus','list','kilder automatisk måling observation nøgle adgang opdatering'],
  ['Strategitest','lab','chart','quant lab backtest momentum ridge trend strategi simulation'],
  ['Portefølje','lab/portefolje','layers','quant lab aktiver vægte risiko'],
  ['Markedsregimer','lab/regimer','pulse','quant lab anomalier afvigelser volatilitet'],
  ['Modelforklaring','lab/forklaring','chart','quant lab xai forklar beslutning model'],
  ['Ny quantforskning','viden/forskning','file','forskning forskningsoverblik papers arxiv crossref kvantitativ finans preprints tidsskrift artikler'],
  ['Videnscenter','viden','file','viden opslagsværk ordbog begreber strategier koncepter knowledge center'],
  ['Datakatalog','katalog','list','alle datakilder api csv sammenlign'],
  ['Samlinger','samlinger','folder','temaer'],
  ['Gemte kilder','gemte','bookmark','favoritter bogmærker']
 ].map(([name,path,icon,tags])=>({name,path,icon,tags,kind:path.startsWith('energi')?'Energi':path==='viden'?'Opslagsværk':path.startsWith('lab')?'Quant Lab':path.startsWith('marked')?'Markedsblik':'Katalog'}))
 const groups=collections.map(([name,icon,desc],i)=>({name,icon,tags:desc,kind:'Samling',path:'samlinger/'+i}))
 const sources=data.map((r,i)=>({name:r[0],source:i,tags:[r[1],r[2],r[3],r[4],r[5],...r[6],r[8],...r[10]].join(' '),kind:r[2]+' · '+r[4]}))
 const key=a=>a.path?'p'+a.path:a.point!=null?'m'+a.point:'s'+a.source
 let index=[],chosen=0,historyIds=[]
 try{historyIds=JSON.parse(sessionStorage.getItem('qa-recent')||'[]').slice(0,5)}catch{}
 const clear=()=>{historyIds=[];try{sessionStorage.removeItem('qa-recent')}catch{};search()}
 function highlight(n){
  if(!index.length)return
  chosen=(n+index.length)%index.length
  for(const a of results.querySelectorAll('[data-result]'))a.setAttribute('aria-selected',Number(a.dataset.result)===chosen)
  const el=$('#hit'+chosen)
  term.setAttribute('aria-activedescendant',el.id)
  el.scrollIntoView({block:'nearest'})
 }
 function search(){
  const s=norm(term.value).trim()
  const points=(window.mapPoints?.()||[]).map(p=>({name:p.name,point:p.id,icon:'globe',kind:p.layer,tags:p.tags+' '+p.layer}))
  const all=[...pages,...points,...groups,...sources,...(window.knowledgeIndex||[])]
  const sections=[]
  if(!s){
   const recents=historyIds.map(id=>all.find(a=>key(a)===id)).filter(Boolean)
   if(recents.length)sections.push(['Senest åbnet',recents])
   const pinned=sources.filter(a=>saved.has(a.name)&&!recents.includes(a)).slice(0,4)
   if(pinned.length)sections.push(['Gemte kilder',pinned])
   sections.push(['Genveje',pages.filter(p=>!recents.includes(p))])
  }else{
   const score=a=>{const n=norm(a.name);return (n===s?100:a.synonyms?.includes(s)?95:n.startsWith(s)?70:n.includes(s)?50:match(n,s)?40:0)+(saved.has(a.name)?4:0)}
   const hits=all.filter(a=>match(a.name+' '+a.kind+' '+a.tags,s)).sort((a,b)=>score(b)-score(a))
   sections.push(['Resultater',hits])
  }
  index=[];chosen=0
  results.innerHTML=sections.map(([title,items])=>items.length?'<div class="find-caption">'+title+(title==='Senest åbnet'?'<button id="forgetRecent">Ryd historik</button>':'')+'</div>'+items.map(a=>{
   const i=index.push(a)-1
   return '<button type="button" id="hit'+i+'" role="option" aria-selected="'+(i===0)+'" data-result="'+i+'" tabindex="-1">'+(a.icon?'<span class="hitIcon">'+ic(a.icon)+'</span>':logo(data[a.source]))+'<span>'+esc(a.name)+'</span><small>'+esc(a.kind)+'</small></button>'
  }).join(''):'').join('')||'<p class="find-blank">Ingen resultater. Prøv et sted, en børs eller et emne som “renter”.</p>'
  results.scrollTop=0;term.removeAttribute('aria-activedescendant')
  if(index.length)term.setAttribute('aria-activedescendant','hit0')
  $('#findCount').textContent=s?index.length+(index.length===1?' resultat':' resultater'):'Søg i hele QuantAtlas'
 }
 function openFinder(){
  if(modal.open||dialog.open)return
  closeMenus();term.value='';search();dialog.showModal();term.focus()
  window.loadMapIndex?.().then(()=>{if(dialog.open&&chosen===0&&results.scrollTop===0)search()}).catch(()=>{})
 }
 function choose(i){
  const a=index[i];if(!a)return
  historyIds=[key(a),...historyIds.filter(id=>id!==key(a))].slice(0,5)
  try{sessionStorage.setItem('qa-recent',JSON.stringify(historyIds))}catch{}
  dialog.close()
  if(a.source!=null)detail(a.source)
  else if(a.point!=null)window.focusMapPoint(a.point).then(ok=>{if(!ok)toast('Punktet er ikke længere tilgængeligt')})
  else if(location.hash==='#'+a.path)window.scrollTo(0,0)
  else location.hash=a.path
 }
 term.setAttribute('role','combobox');term.setAttribute('aria-expanded','true');term.setAttribute('aria-controls','findResults');term.setAttribute('aria-autocomplete','list')
 results.setAttribute('role','listbox');results.setAttribute('aria-label','Søgeresultater')
 term.oninput=search
 term.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();highlight(chosen+(e.key==='ArrowDown'?1:-1))}
  if(e.key==='Enter'){e.preventDefault();choose(chosen)}
 }
 results.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.id==='forgetRecent'){clear();term.focus();return}
  choose(+b.dataset.result)
 }
 $('#omni').onclick=openFinder
 if(/Mac|iPhone|iPad/.test(navigator.platform))$('.shortcut').textContent='⌘ K'
 $('#findClose').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(dialog.open)dialog.close();else openFinder()}
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!document.querySelector('dialog[open]')&&!e.target.closest('input,textarea,select,[contenteditable]')&&
    (page==='energi'||page==='lab'||page==='marked'&&location.hash!=='#marked/signaler')){
   e.preventDefault();openFinder()
  }
 })
 $('.skip-main').onclick=e=>{e.preventDefault();$('#content').focus({preventScroll:true});window.scrollTo(0,0)}
 function drawBar(){
  const n=compareIds.size
  bar.hidden=!n
  bar.innerHTML='<div class="compareChoices">'+[...compareIds].map(i=>'<button data-drop="'+i+'" title="Fjern '+esc(data[i][0])+'" aria-label="Fjern '+esc(data[i][0])+'"><span>'+esc(data[i][0])+'</span>'+ic('x')+'</button>').join('')+'</div><div class="compareActions"><span aria-live="polite">'+(n===1?'Vælg en kilde mere':n+' af 3 valgt')+'</span><button id="compareNow" class="primary" '+(n<2?'disabled':'')+'>Sammenlign</button><button id="compareClear">Ryd</button></div>'
  for(const b of $$('[data-compare]')){
   const on=compareIds.has(+b.dataset.compare)
   b.setAttribute('aria-pressed',String(on))
   b.innerHTML=ic(on?'check':'layers')+(on?'Valgt':'Sammenlign')
  }
 }
 function compare(){
  const ids=[...compareIds]
  const fields=[[4,'Adgang'],[5,'Frekvens'],[6,'Formater'],[3,'Region'],[2,'Kategori'],[1,'Udbyder'],[8,'Indhold'],[9,'Analysetip']]
  show('<h2 id="modalTitle">Sammenlign datakilder</h2><p class="sub">Adgang og frekvens gælder udbyderens tilbud.</p><div class="sourceTable" tabindex="0"><table><thead><tr><th scope="col">Datakilde</th>'+ids.map(i=>'<th scope="col">'+logo(data[i])+esc(data[i][0])+'</th>').join('')+'</tr></thead><tbody>'+fields.map(([k,label])=>'<tr><th scope="row">'+label+'</th>'+ids.map(i=>'<td>'+esc([].concat(data[i][k]).join(', '))+'</td>').join('')+'</tr>').join('')+'<tr><th scope="row">Kilde</th>'+ids.map(i=>'<td><a href="'+esc(data[i][7])+'" target="_blank" rel="noopener noreferrer">Åbn '+esc(data[i][0])+'</a></td>').join('')+'</tr></tbody></table></div>')
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.id==='compareNow'){compare();return}
  if(b.id==='compareClear')compareIds.clear()
  else if(b.dataset.drop!=null)compareIds.delete(+b.dataset.drop)
  else if(b.dataset.compare!=null){
   const i=+b.dataset.compare
   if(compareIds.has(i))compareIds.delete(i)
   else if(compareIds.size<3)compareIds.add(i)
   else return toast('Fjern en kilde for at vælge en anden')
  }else return
  drawBar()
 })
 function updateBadge(){$('.saved-count').textContent=saved.size||''}
 window.addEventListener('storage',e=>{
  if(e.key!=='qa-sources')return
  try{saved=new Set(JSON.parse(e.newValue||'[]'));updateBadge();if(lastSection)render();if(location.hash==='#marked/signaler')marketPaint()}catch{}
 })
 updateBadge()
})()
