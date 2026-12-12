;(()=>{
 const root=$('#knowledge'), entries=window.quantLibrary
 if(!entries?.length)return
 const byId=new Map(entries.map(x=>[x.id,x]))
 const kind=x=>x.level?'Strategi':'Begreb'
 const clean=s=>norm(s).replace(/[^a-z0-9]+/g,' ').trim()
 const words=x=>[x.title,...x.aliases]
 const extra=x=>x.level?[x.year,x.year<2015?'klassisk klassiske ældre':'ny nyere nye',x.level==='Veletableret'?'veletablerede veldokumenteret':'',x.level==='Eksperimentel'?'eksperimentelle experimental':'','strategier'].join(' '):'begreber koncepter definition'
 const rank=(x,s)=>{
  const names=words(x).map(clean),search=[...names,clean([x.category,kind(x),extra(x),x.level||'',x.summary].join(' '))].join(' ')
  if(!s)return 1
  if(names.includes(s))return 100
  if(names.some(n=>n.startsWith(s)))return 80
  if(names.some(n=>n.replaceAll(' ','').includes(s.replaceAll(' ',''))))return 70
  if(s.split(' ').every(w=>search.includes(w)))return 40
  return 0
 }
 window.knowledgeIndex=entries.map(x=>({path:'viden/'+x.id,name:x.title,icon:x.level?'chart':'file',kind:kind(x)+' · '+x.category,tags:[...x.aliases,x.category,extra(x),x.level||'',x.summary].join(' '),synonyms:x.aliases.map(norm)}))
 let bookmarks=new Set(),recent=[]
 function readMarks(){
  try{bookmarks=new Set(JSON.parse(localStorage.getItem('qa-reading')||'[]').filter(id=>byId.has(id)))}catch{}
 }
 readMarks()
 try{recent=JSON.parse(sessionStorage.getItem('qa-read-recent')||'[]').filter(id=>byId.has(id))}catch{}
 const sections={Alle:'',Strategier:'strategier',Begreber:'begreber',Gemte:'gemte'}
 const listStates=new Map()
 let state, limit=24, listing=false, lastList='#viden', activePath
 const link=x=>'#viden/'+x.id
 const badge=x=>x.level?'<span class="kb-badge '+(x.level==='Veletableret'?'est':x.level==='Under debat'?'mixed':'exp')+'">'+esc(x.level)+'</span>':'<span class="kb-badge term">Begreb</span>'
 const bookmark=x=>'<button class="kb-mark" data-mark="'+x.id+'" aria-label="'+(bookmarks.has(x.id)?'Fjern bogmærke for ':'Gem opslag om ')+esc(x.title)+'" aria-pressed="'+bookmarks.has(x.id)+'" title="'+(bookmarks.has(x.id)?'Fjern bogmærke':'Gem i Videnscenter')+'">'+ic('bookmark')+'</button>'
 const lessons=['sharpe','z-score','drawdown','overfitting','backtest','cointegration']
 const paths=[
  {id:'test',title:'Fra idé til backtest',icon:'chart',steps:['signal','backtest','omkostninger','out-of-sample','sharpe'],lab:'lab',action:'Test en strategi'},
  {id:'risiko',title:'Mål risikoen',icon:'pulse',steps:['simpelt-afkast','volatilitet','drawdown','risikoparitet'],lab:'lab/portefolje',action:'Sammenlign porteføljer'},
  {id:'model',title:'Forstå en model',icon:'code',steps:['feature','ridge','overfitting','out-of-sample'],lab:'lab/forklaring',action:'Forklar en beslutning'}
 ]
 const stepLink=(path,id)=>'#viden/'+id+'/forloeb/'+path.id
 function pathMenu(){
  return '<div class="wrap kb-tracks" aria-label="Læseforløb" role="group">'+paths.map(p=>
   '<a href="'+stepLink(p,p.steps[0])+'">'+ic(p.icon)+'<span>'+p.title+'<small>'+p.steps.length+' opslag · Quant Lab</small></span><b aria-hidden="true">→</b></a>'
  ).join('')+'</div>'
 }
 function pathStep(x){
  if(!activePath)return ''
  const {title,steps,lab,action}=activePath
  const i=steps.indexOf(x.id),next=steps[i+1]
  return '<section class="kb-progress" aria-label="Læseforløb"><strong>'+title+' · '+(i+1)+' af '+steps.length+'</strong><ol>'+steps.map(id=>
   '<li><a href="'+stepLink(activePath,id)+'" '+(id===x.id?'aria-current="step"':'')+'>'+esc(byId.get(id).title)+'</a></li>'
  ).join('')+'</ol><a class="kb-next" href="'+(next?stepLink(activePath,next):'#'+lab)+'">'+(next?'Næste · '+esc(byId.get(next).title):action+' i Quant Lab')+' →</a></section>'
 }
 // Link by topic for exploratory reading. A related tool is not necessarily a model implementation.
 const toolsByTopic={
  Trend:['lab/strategi/trend','Afprøv et trendfilter'], 'Relativ værdi':['marked/signaler','Sammenlign markedsserier'],
  'Alternative data':['katalog','Find alternative datakilder'],Faktorer:['samlinger/2','Find data om aktiefaktorer'],
  Maskinlæring:['lab/forklaring','Undersøg en modelbeslutning'],Portefølje:['lab/portefolje','Sammenlign porteføljer'],
  Risiko:['lab/regimer','Undersøg markedsudsving'],Statistik:['lab/regimer','Undersøg markedsregimer'],
  Handel:['samlinger/1','Find data om likviditet'],Modeltest:['lab','Test en strategi'],
  Valuta:['lab/27','Undersøg USD/DKK'],Renter:['marked/centralbanker','Se centralbanker på kortet'],
  Råvarer:['marked/raavarer','Se råvarehandlen'],Derivater:['samlinger/3','Find data om derivater'],
  Obligationer:['marked/centralbanker','Se centralbankernes renter'],Tidsserier:['lab','Afprøv en tidsserie'],
  Sprogteknologi:['samlinger/7','Find nyhedsdata']
 }
 function quick(ids){
  return ids.map(id=>byId.get(id)).filter(Boolean).map(x=>'<a class="kb-quick" href="'+link(x)+'">'+esc(x.title)+'<span>'+esc(x.category)+'</span></a>').join('')
 }
 function guide(){
  return '<details class="kb-key"><summary>'+ic('info')+'Sådan vurderes evidensen'+ic('down')+'</summary><div><p><strong>Veletableret</strong> betyder, at mekanismen er undersøgt i flere perioder eller markeder.</p><p><strong>Under debat</strong> betyder, at resultaterne er følsomme over for data, omkostninger eller valg af metode.</p><p><strong>Eksperimentel</strong> bruges om metoder med begrænset uafhængig afprøvning.</p><p>Vurderingerne er redaktionelle. Årstallet angiver det valgte studie. Historisk dokumentation garanterer intet fremtidigt afkast.</p></div></details>'
 }
 function side(){
  return '<aside class="kb-side">'+(recent.length?'<div class="kb-box"><h2>Senest læst</h2>'+quick(recent.slice(0,3))+'</div>':'')+'<div class="kb-box"><h2>Hurtige opslag</h2>'+quick(lessons)+'</div>'+guide()+'<a class="kb-jump" href="./investorer.html">'+ic('globe')+'Udforsk investorer i People →</a></aside>'
 }
 function drawing(){
  let lines='',dots=''
  for(let n=0;n<31;n++){
   const k=n/30,colors=n%6===0?'#99ffec':'#48dccb'
   let points=[]
   for(let j=0;j<=160;j++){
    const t=j/160,x=620*t,y=139+60*Math.sin(t*6.6+k*2.7)+33*Math.sin(t*11.4-3.1*k)+(k-.5)*100*Math.cos(t*7.7)
    points.push(x.toFixed(1)+','+y.toFixed(1))
    if([0,6,12,18,24,30].includes(n)&&j===42+n*3)dots+='<circle cx="'+x+'" cy="'+y+'" r="7" fill="#6fffdc" opacity=".14"/><circle cx="'+x+'" cy="'+y+'" r="2.6" fill="#acffeb"/>'
   }
   lines+='<polyline points="'+points.join(' ')+'" fill="none" stroke="'+colors+'" stroke-width="'+(n%6===0?1.35:.8)+'" opacity="'+(n%6===0?.85:.46)+'"/>'
  }
  return '<svg class="kb-art" aria-hidden="true" viewBox="0 0 620 280" preserveAspectRatio="none"><defs><pattern id="kb-grid" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#91d9d9" opacity=".28"/></pattern></defs><rect width="100%" height="100%" fill="url(#kb-grid)"/>'+lines+dots+'</svg>'
 }
 const art=drawing()
 const opts=(label,items,sel)=>[[label,''],...items.map(t=>Array.isArray(t)?t:[t,t])].map(([t,v])=>'<option value="'+esc(v)+'" '+(sel===v?'selected':'')+'>'+esc(t)+'</option>').join('')
 const select=(k,label,options)=>'<label class="kb-select"><select aria-label="'+label+'" data-filter="'+k+'">'+opts(label,options,state[k])+'</select>'+ic('down')+'</label>'
 const sortTitle=(a,b)=>a.title.localeCompare(b.title,'da')
 function base(){
  return entries.filter(x=>state.tab==='Alle'||state.tab==='Strategier'&&x.level||state.tab==='Begreber'&&!x.level||state.tab==='Gemte'&&bookmarks.has(x.id))
 }
 function filters(){
  const terms=state.tab==='Begreber'
  const topics=[...new Set(base().map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'da'))
  $('#kbFilters').innerHTML=select('topic','Alle emner',topics)+(terms?'':select('level','Evidens',['Veletableret','Under debat','Eksperimentel'])+select('era','Studieår',[['Før 2015','old'],['Fra 2015','new'],['Fra 2023','latest']]))+select('sort','Relevans',[['Alfabetisk','az'],...(terms?[]:[['Nyeste studier','desc'],['Ældste studier','asc']])])+'<button id="kbReset" hidden>Nulstil</button>'
 }
 function tabs(){
  const labels=['Alle','Strategier','Begreber','Forskning','Gemte']
  $('#kbTabs').innerHTML=labels.map(t=>{
   const route=t==='Forskning'?'forskning':sections[t]
   const total=t==='Alle'?entries.length:t==='Gemte'?bookmarks.size:entries.filter(x=>!!x.level===(t==='Strategier')).length
   const label=t==='Gemte'?' aria-label="Gemte opslag ('+total+')"':''
   return '<a href="#viden'+(route?'/'+route:'')+'"'+label+' '+((listing?state.tab:'Forskning')===t?'aria-current="page"':'')+'>'+t+(t==='Forskning'?'':'<span>'+total+'</span>')+'</a>'
  }).join('')
 }
 function row(x){
  const icon=({'Trend':'chart','Relativ værdi':'layers','Faktorer':'grid','Portefølje':'folder','Maskinlæring':'code','Alternative data':'globe','Risiko':'pulse','Statistik':'chart','Handel':'clock','Modeltest':'list'})[x.category]||'file'
  return '<article class="kb-row"><span class="kb-symbol tone-'+(x.level?x.level==='Eksperimentel'?'purple':x.level==='Under debat'?'amber':'green':'blue')+'">'+ic(icon)+'</span><div><div class="kb-meta">'+badge(x)+'<span>'+esc(x.category)+'</span>'+(x.year?'<span>Studie fra '+x.year+'</span>':'')+'</div><h3><a href="'+link(x)+'">'+esc(x.title)+'</a></h3><p>'+esc(x.summary)+'</p></div>'+bookmark(x)+'</article>'
 }
 function results(){
  const {query,topic,era,level,sort,tab}=state,s=clean(query)
  const hits=base().filter(x=>(!topic||x.category===topic)&&(!level||x.level===level)&&(!era||x.year&&(era==='old'?x.year<2015:x.year>=(era==='latest'?2023:2015)))).map(x=>[x,rank(x,s)]).filter(a=>a[1])
  hits.sort(([a,i],[b,j])=>sort==='az'?sortTitle(a,b):sort==='asc'?(a.year||9999)-(b.year||9999):sort==='desc'?(b.year||0)-(a.year||0):j-i||(tab==='Begreber'?sortTitle(a,b):0))
  $('#kbCount').textContent=hits.length+' opslag'
  const tracks=root.querySelector('.kb-tracks')
  if(tracks)tracks.hidden=!!(query||topic||level||era||sort)
  $('#kbClear').hidden=!query
  $('#kbReset').hidden=!(query||level||topic||era||sort)
  const empty=tab==='Gemte'&&!bookmarks.size
  $('#kbRows').innerHTML=hits.slice(0,limit).map(([x])=>row(x)).join('')||'<div class="kb-blank"><h3>'+(empty?'Ingen gemte opslag endnu':'Ingen opslag matcher')+'</h3><p>'+(empty?'Brug bogmærket ved en strategi eller et begreb for at gemme det i denne browser.':'Prøv et andet ord på dansk eller engelsk, eller fjern filtrene.')+'</p><button class="outlined" data-all>Vis alle opslag</button></div>'
  if(hits.length>limit)$('#kbRows').insertAdjacentHTML('beforeend','<button class="outlined kb-more" data-kmore>Vis flere opslag</button>')
 }
 function clear(tab='Alle'){
  limit=24
  Object.assign(state,{tab,topic:'',level:'',era:'',sort:'',query:'',scroll:0})
  tabs();filters();results()
 }
 function index(research=false){
  document.title='Videnscenter · QuantAtlas'
  root.innerHTML='<div class="kb-hero"><div class="wrap">'+art+'<h1>Videnscenter</h1><p>Find en strategi, forstå begreberne og afprøv idéen i Quant Lab.</p><div class="searchbox">'+ic('search')+'<input type="search" autocomplete="off" id="kbSearch" aria-label="Søg i Videnscenter" placeholder="Søg fx momentum, Sharpe eller AI…" value="'+esc(state?.query||'')+'"><kbd>/</kbd><button class="iconbtn" id="kbClear" aria-label="Ryd søgefelt">'+ic('x')+'</button></div></div></div><div class="kb-bar"><div class="wrap" id="kbTabs" role="navigation" aria-label="Opslagstype"></div></div><div class="wrap kb-body"><div class="kb-main"><div id="kbFilters"></div><div class="kb-head"><h2 id="kbCount" aria-live="polite"></h2><button id="kbExplain">'+ic('info')+'Om evidens</button></div><div id="kbRows"></div></div>'+side()+'</div>'
  tabs()
  if(research){
    root.querySelector('.kb-body').id='kbPapers'
    $('#kbExplain').outerHTML='<button id="paperReset">Nulstil filtre</button>'
    root.querySelector('.kb-side').replaceChildren()
    root.querySelector('.kb-hero h1').textContent='Ny quantforskning'
    root.querySelector('.kb-hero p').textContent='Find nye studier i handel, porteføljer og markedsrisiko.'
    window.paperLibrary.open()
    window.scrollTo(0,0)
    return
  }
  if(state.tab==='Alle')root.querySelector('.kb-bar').insertAdjacentHTML('afterend','<div class="wrap lp-kb"><a href="#learning-paths">'+ic('layers')+'Learning Paths · Se alle karrierespor og færdigheder →</a></div>'+pathMenu())
  if(state.tab==='Gemte')root.querySelector('.kb-side').insertAdjacentHTML('afterbegin','<a class="kb-jump" href="#gemte">'+ic('bookmark')+'Se alt gemt i QuantAtlas →</a>')
  filters();results()
  const box=document.createElement('div')
  box.className='kb-box'
  box.hidden=true
  root.querySelector('.kb-side .kb-box').after(box)
  window.paperLibrary.preview(box)
  $('#kbSearch').oninput=e=>{state.query=e.target.value;limit=24;results()}
  $('#kbSearch').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#kbRows h3 a')?.click();if(e.key==='Escape'){e.preventDefault();$('#kbClear').click()}}
  $('#kbClear').onclick=()=>{state.query=$('#kbSearch').value='';results();$('#kbSearch').focus()}
  $('#kbExplain').onclick=()=>show('<h2 id="modalTitle">Sådan vurderes evidensen</h2>'+$('.kb-key div').innerHTML)
  window.scrollTo(0,state.scroll)
 }
 const demos={
  sharpe:{label:'Sharpe-ratio',inputs:[['Gennemsnitligt merafkast (%)',6,-10,20,.5],['Standardafvigelse på merafkast (%)',12,1,40,.5]],calc:(a,b)=>a/b,note:'Begge tal gælder samme periode. Halver risikoen ved uændret positivt merafkast, og forholdstallet fordobles.'},
  'simpelt-afkast':{label:'Afkast',unit:' %',inputs:[['Startkurs',100,20,200,1],['Slutkurs',108,20,200,1]],calc:(a,b)=>100*(b/a-1),note:'Beregningen ser kun på kursændringen. Udbytte og handelsomkostninger er udeladt.'},
  omkostninger:{label:'Nettoafkast',unit:' %',inputs:[['Bruttoafkast (%)',6,-10,20,.5],['Antal enkelthandler',30,0,100,1],['Pris pr. handel (basispunkter)',10,0,30,1]],calc:(r,n,f)=>r-n*f/100,note:'Hvert køb eller salg tæller som én handel på et beløb svarende til startkapitalen. 100 basispunkter svarer til 1 %. Regnestykket ser bort fra renters rente.'},
  drawdown:{label:'Fald fra toppen',unit:' %',inputs:[['Hidtidig top',125,100,200,1],['Værdi nu',90,10,200,1]],calc:(a,b)=>100*(b/Math.max(a,b)-1),note:'Ved en ny top er faldet nul. Her ser du det aktuelle fald, mens maksimalt drawdown kræver hele forløbet.'},
  'z-score':{label:'Z-score',inputs:[['Observation',115,50,150,1],['Gennemsnit',100,70,130,1],['Standardafvigelse',10,1,30,1]],calc:(x,m,d)=>(x-m)/d,note:'Et negativt tal placerer observationen under gennemsnittet. En stor afvigelse fortæller ikke i sig selv, hvilken vej kursen vil gå.'}
 }
 const fmt=n=>n.toLocaleString('da-DK',{maximumFractionDigits:2})
 function demo(x){
  const d=demos[x.id];if(!d)return ''
  return '<div class="kb-demo"><h2>Prøv selv</h2>'+d.inputs.map(([name,v,min,max,step],i)=>'<label>'+name+'<span>'+fmt(v)+'</span><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" data-input="'+i+'"></label>').join('')+'<div>'+d.label+'<output></output></div><p>'+d.note+'</p></div>'
 }
 function article(x){
  document.title=x.title+' · Videnscenter · QuantAtlas'
  recent=[x.id,...recent.filter(id=>id!==x.id)].slice(0,5)
  try{sessionStorage.setItem('qa-read-recent',JSON.stringify(recent))}catch{}
  const labLink=({
   ridge:['lab/strategi/ridge','Prøv ridge-regression i Quant Lab'],trend:['lab/strategi/momentum','Prøv en enkel momentumregel i Quant Lab'],
   backtest:['lab','Åbn strategitest'],risikoparitet:['lab/portefolje','Udforsk porteføljer i Quant Lab'],regimeskift:['lab/regimer','Undersøg markedsregimer'],
   feature:['lab/forklaring','Se modellens input'],'z-score':['marked/signaler','Se signaler'],signal:['marked/signaler','Se signaler'],
   sentiment:['marked/nyheder','Læs markedsnyheder'],nyhedssignaler:['marked/nyheder','Læs markedsnyheder'],kundemomentum:['marked/forsyning','Se forsyningskæder'],
   sharpe:['lab','Afprøv en strategi'],drawdown:['lab','Se fald fra toppen i en backtest'],omkostninger:['lab','Juster handelsomkostninger i Quant Lab'],
   raavarelagre:['energi/lagre','Undersøg energilagre'],raavarekurve:['energi','Se energipriser'],
   'glidende-gennemsnit':['lab/strategi/trend','Afprøv et trendfilter'],satellitdata:['samlinger/8','Find data om fragt og råvarer']
  })[x.id]||toolsByTopic[x.category]
  root.innerHTML='<div class="kb-hero kb-detail"><div class="wrap"><a href="#viden" class="kb-back">'+ic('list')+'Alle opslag</a><div class="kb-meta">'+badge(x)+'<span>'+esc(x.category)+'</span>'+(x.year?'<span>Studie fra '+x.year+'</span>':'')+'</div><h1 tabindex="-1">'+esc(x.title)+'</h1><p>'+esc(x.summary)+'</p><div class="kb-actions">'+bookmark(x)+'<button id="kbCopy">'+ic('copy')+'Kopiér link</button></div></div></div><div class="wrap kb-body"><article class="kb-reading"><h2>'+(x.level?'Sådan virker strategien':'Sådan bruges begrebet')+'</h2><p>'+esc(x.mechanism)+'</p><div class="kb-example"><h2>Eksempel</h2><p>'+esc(x.example)+'</p></div>'+demo(x)+(x.evidence?'<h2>Hvad viser forskningen?</h2><p>'+esc(x.evidence)+'</p>':'')+'<h2>Vigtig faldgrube</h2><p>'+esc(x.risk)+'</p><div class="kb-ref"><h2>Kilde</h2><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.source)+'</a></div></article><aside class="kb-side"><div class="kb-box"><h2>Relaterede opslag</h2>'+quick(x.related)+'</div>'+(labLink?'<a class="kb-jump" href="#'+labLink[0]+'">'+ic('chart')+labLink[1]+'</a>':'')+'<div class="kb-box kb-alias"><h2>Søgeord</h2><p>'+x.aliases.map(esc).join(' · ')+'</p></div>'+(x.level?guide():'')+'</aside></div>'
  const box=document.createElement('div')
  const back=$('.kb-back')
  back.href=lastList
  back.innerHTML=ic('list')+(state?'Tilbage til '+(state.tab==='Alle'?'oversigten':state.tab.toLocaleLowerCase('da')):'Alle opslag')
  if(activePath){
   back.insertAdjacentHTML('afterend','<button class="kb-stage">'+activePath.title+' · '+(activePath.steps.indexOf(x.id)+1)+' af '+activePath.steps.length+' ↓</button>')
   root.querySelector('.kb-reading').insertAdjacentHTML('beforeend',pathStep(x))
   root.querySelector('.kb-stage').onclick=()=>{
    root.querySelector('.kb-progress').scrollIntoView({block:'center'})
    root.querySelector('.kb-next').focus({preventScroll:true})
   }
  }
  const similar=window.topicPath?.(x.id)
  if(similar)root.querySelector('.kb-side').insertAdjacentHTML('beforeend',similar)
  const jump=root.querySelector('.kb-jump')
  if(jump)root.querySelector('.kb-side').prepend(jump)
  box.className='kb-box';box.hidden=true
  root.querySelector('.kb-side').append(box)
  window.paperLibrary.preview(box,x)
  if(demos[x.id]){
   const inputs=$$('.kb-demo input')
   const update=()=>{const values=inputs.map(el=>{el.previousElementSibling.textContent=fmt(+el.value);return +el.value});$('.kb-demo output').textContent=fmt(demos[x.id].calc(...values))+(demos[x.id].unit||'')}
   inputs.forEach(el=>el.oninput=update);update()
  }
  $('#kbCopy').onclick=async e=>{
   const b=e.currentTarget
   try{await navigator.clipboard.writeText(location.href);b.innerHTML=ic('check')+'Kopieret'}catch{const field=document.createElement('input');field.value=location.href;field.readOnly=true;field.setAttribute('aria-label','Link til opslaget');b.replaceWith(field);field.select()}
  }
  window.scrollTo(0,0);$('#knowledge h1').focus({preventScroll:true})
 }
 root.addEventListener('change',e=>{
  const k=e.target.dataset.filter
  if(!k)return
  if(k==='topic'&&location.hash.startsWith('#viden/emne/')){
   const topic=e.target.value
   const next=topic?'#viden/emne/'+encodeURIComponent(topic):'#viden'
   listStates.set(next,{...state,topic,limit:24,scroll:0})
   location.hash=next
   return
  }
  state[k]=e.target.value;limit=24;results()
 })
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  const {mark,all}=b.dataset
  if(mark){
   const on=bookmarks.has(mark)
   if(on)bookmarks.delete(mark);else bookmarks.add(mark)
   try{localStorage.setItem('qa-reading',JSON.stringify([...bookmarks]));toast(on?'Bogmærke fjernet':'Gemt i Videnscenter')}catch{toast('Kun ændret i denne fane')}
   window.dispatchEvent(new Event('qa-saved'))
   if(listing){tabs();results()}else b.outerHTML=bookmark(byId.get(mark))
   ;(root.querySelector('[data-mark="'+mark+'"]')||$('#kbTabs [aria-current]'))?.focus({preventScroll:true})
  }
  if(b.hasAttribute('data-kmore')){
   const first=limit;limit+=24;results();$('#kbRows').children[first]?.querySelector('h3 a')?.focus();return
  }
  if(b.id==='kbReset'||all!==undefined){
   if((all!==undefined&&location.hash!=='#viden')||location.hash.startsWith('#viden/emne/')){
    listStates.delete('#viden');location.hash='viden';return
   }
   $('#kbSearch').value='';clear(state.tab);$('#kbSearch').focus()
  }
 })
 document.addEventListener('keydown',e=>{
  if(page!=='viden'||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('select,input,textarea,[contenteditable]'))return
  if(e.key==='/'){
   e.preventDefault()
   if(listing||$('#kbPapers'))$('#kbSearch').focus()
   else{window.addEventListener('hashchange',()=>$('#kbSearch')?.focus(),{once:true});location.hash='viden'}
  }
 })
 window.addEventListener('storage',e=>{
  if(e.key!=='qa-reading'&&e.key!==null)return
  readMarks()
  if(root.hidden||$('#kbPapers'))return
  if(listing){tabs();results()}
  else{const b=root.querySelector('[data-mark]');if(b)b.outerHTML=bookmark(byId.get(b.dataset.mark))}
 })
 window.rememberReading=()=>{
  if(listing&&!root.hidden){state.scroll=window.scrollY;state.limit=limit}
 }
 window.showKnowledge=id=>{
  const [,,mode,path]=location.hash.split('/')
  if(id==='forskning'){listing=false;index(true);return}
  const item=byId.get(id)
  listing=!item
  if(item){
   activePath=mode==='forloeb'&&paths.find(p=>p.id===path&&p.steps.includes(id))
   article(item)
   return
  }
  const tab=Object.keys(sections).find(t=>sections[t]===(id||''))
  let topic=''
  if(id==='emne'){
   try{topic=entries.find(x=>x.category===decodeURIComponent(mode))?.category||''}catch{}
  }
  if(!tab&&!topic)toast('Opslaget blev ikke fundet')
  lastList=topic?'#viden/emne/'+encodeURIComponent(topic):tab&&sections[tab]?'#viden/'+sections[tab]:'#viden'
  state=listStates.get(lastList)||{tab:tab||'Alle',topic,era:'',level:'',sort:'',query:'',scroll:0}
  listStates.set(lastList,state)
  limit=state.limit||24
  index()
 }
 if(page==='viden')window.showKnowledge(location.hash.split('/')[1])
})()
