import {paths,byPath,topics,byTopic,url,progress,values,matches} from './learning-model.mjs'
import {catalog,card,compare,compareUrl,explore,resourceCard} from './learning-ui.mjs?v=2'
import {course} from './learning-course.mjs?v=2'
import {resourceUrl,filterResources} from './learning-resources.mjs'

const root=document.getElementById('learning')
const $=q=>root.querySelector(q)
const home='#learning-paths'
const keys={pins:'qa-paths',done:'qa-learned',projects:'qa-projects',last:'qa-last-path',list:'qa-lesson-list'}
const local=new Map()
function read(key){
  if(local.has(key))return local.get(key)
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));local.delete(key)}
  catch{local.set(key,value);window.toast?.('Kun gemt i denne fane. Lokal lagring er slået fra.')}
}
function state(){
  return {pins:new Set(values(read(keys.pins),byPath)),done:new Set(values(read(keys.done),byTopic)),projects:new Set(values(read(keys.projects),byPath))}
}
const empty=()=>({area:'Alle områder',level:'Alle niveauer',term:'',format:'',lang:'',track:null})
let filter=empty(),view='',active,selected,mode='role',pair,priorHash=''
const responses=new Map()
const list=()=>read(keys.list)===true
const modeFor=key=>key==='skills'?'skill':key==='mine'||key==='resources'?key:'role'
function paintResources(){
  const rows=filterResources(filter)
  $('[data-lp-clear]').hidden=!(filter.track||filter.term||filter.format||filter.lang)
  $('#lpCount').textContent=rows.length===1?'1 ressource':rows.length+' ressourcer'
  $('.lp-cards').innerHTML=rows.map(r=>resourceCard(r,filter.track)).join('')||
    '<div class="lp-blank"><h3>Ingen ressourcer matcher</h3><p>Prøv et andet søgeord, eller fjern filtrene.</p><button class="lp-btn" data-lp-clear>Vis alle ressourcer</button></div>'
}
function paintCards(){
  if(mode==='resources')return paintResources()
  const s=state(),all=paths.filter(p=>mode==='mine'?s.pins.has(p.id):p.kind===mode)
  const filtered=all.filter(p=>(filter.area==='Alle områder'||filter.area===p.area)&&(filter.level==='Alle niveauer'||filter.level===p.level)&&matches(p,filter.term))
  const changed=!!filter.term||filter.level!=='Alle niveauer'||filter.area!=='Alle områder'
  $('[data-lp-clear]').hidden=!changed
  $('#lpCount').textContent=changed?filtered.length+' af '+all.length+' spor':mode==='mine'?'Dine gemte spor':mode==='skill'?'Vælg en færdighed':'Vælg en karrierevej'
  $('.lp-cards').innerHTML=filtered.map(p=>card(p,s)).join('')||(!all.length?
    '<div class="lp-blank"><h3>Gem dit første spor</h3><p>Brug bogmærket på et spor for at finde det her igen.</p><a class="lp-btn lp-solid" href="#learning-paths">Find et spor</a></div>':
    '<div class="lp-blank"><h3>Ingen spor matcher</h3><p>Prøv et andet søgeord, eller fjern filtrene.</p><button class="lp-btn" data-lp-clear>Vis alle i denne kategori</button></div>')
}
function draw(){
  const s=state()
  if(view==='course'){
    root.innerHTML=course(active,s,selected,list(),responses.get(selected))
  }else if(view==='compare'){
    root.innerHTML=compare(...pair,s)
  }else if(view==='catalog'){
    root.innerHTML=catalog(s,filter,mode,byPath.get(read(keys.last)))
    paintCards()
  }else{
    root.innerHTML='<div class="wrap lp-blank"><h1 id="lpTitle" tabindex="-1">Vi kan ikke finde sporet</h1><a class="lp-btn" href="#learning-paths">Se alle spor</a></div>'
  }
}
function goToReader(){
  const panel=$('.lp-reader')
  if(!panel)return
  $('#lpLesson').focus({preventScroll:true})
  const y=panel.getBoundingClientRect().top
  if(innerWidth<=850||y<74||y>innerHeight*.44)panel.scrollIntoView({block:'start'})
}
function route(){
  const [,key,lesson,right]=location.hash.split('/')
  const old=active,oldView=view,oldMode=mode,s=state(),fromLearning=priorHash.startsWith(home)
  active=byPath.get(key)
  let title='Learning Paths'
  if(active){
    view='course'
    selected=lesson==='projekt'||active.ids.includes(lesson)?lesson:progress(active,s.done,s.projects).next
    save(keys.last,active.id)
    title=active.title+' · '+title
  }else if(key==='compare'){
    view='compare'
    const a=byPath.get(lesson)||paths[0],b=byPath.get(right)
    pair=[a,!b||b===a?explore(a):b]
    title='Sammenlign spor · '+title
  }else if(!key||key==='skills'||key==='mine'||key==='resources'){
    view='catalog'
    const next=modeFor(key)
    if(next!==mode||next==='resources'&&oldView!=='catalog')filter=empty()
    mode=next
    if(mode==='resources'){
      filter.track=byPath.get(lesson)||null
      title='Gratis ressourcer · '+title
    }
  }else view='missing'
  document.title=title+' · QuantAtlas'
  draw()
  if(active&&lesson&&(innerWidth<=850||old===active&&fromLearning))goToReader()
  else if(oldView==='catalog'&&view==='catalog'&&fromLearning){
    const sameLibrary=oldMode==='resources'&&mode==='resources'
    $(sameLibrary?'[data-lp-filter="track"]':'.lp-tabs [aria-current]').focus({preventScroll:true})
    if(!sameLibrary&&$('.lp-bar').getBoundingClientRect().top<65)window.scrollTo(0,0)
  }else{
    window.scrollTo(0,0)
    if(oldView==='compare'&&view==='compare'&&fromLearning)$('[data-lp-picker]').focus({preventScroll:true})
    else if(fromLearning)$('#lpTitle').focus({preventScroll:true})
  }
  priorHash=location.hash
}
function toggle(group,value){
  const flags=state()[group]
  if(flags.has(value))flags.delete(value)
  else flags.add(value)
  save(keys[group],[...flags])
  return flags.has(value)
}
root.addEventListener('input',e=>{
  if(e.target.matches('.lp-search input')){filter.term=e.target.value;paintCards()}
})
root.addEventListener('change',e=>{
  const facet=e.target.dataset.lpFilter
  if(facet==='track')location.hash=resourceUrl(byPath.get(e.target.value))
  if(facet==='format'||facet==='lang'){
    filter[facet]=e.target.value
    paintResources()
  }
  if(e.target.matches('[data-lp-picker]')){
    const [a,b]=Array.from(root.querySelectorAll('[data-lp-picker]'),el=>byPath.get(el.value))
    if(a&&b&&a!==b)location.hash=compareUrl(a,b)
  }
  if(e.target.matches('[data-lp-area],[data-lp-level]')){
    filter.area=$('[data-lp-area]').value
    filter.level=$('[data-lp-level]').value
    paintCards()
  }
})
root.addEventListener('click',async e=>{
  const step=e.target.closest('[data-lp-step]')
  if(step?.hash===location.hash){goToReader();return}
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.lpSave){
    const pinned=toggle('pins',d.lpSave)
    draw()
    const focus=$('[data-lp-save="'+d.lpSave+'"]')||$('.lp-tabs [aria-current]')
    focus?.focus({preventScroll:true})
    window.dispatchEvent(new Event('qa-saved'))
    window.toast?.(pinned?'Sporet ligger nu i Mine spor og Gemte.':'Sporet er fjernet fra Gemte. Dine fremskridt er bevaret.')
  }else if('lpClear' in d){
    const clearTrack=filter.track
    filter=empty()
    if(clearTrack)location.hash=resourceUrl()
    else{draw();$('.lp-search input').focus()}
  }else if('lpSwap' in d){
    location.hash=compareUrl(pair[1],pair[0])
  }else if('lpMode' in d){
    save(keys.list,d.lpMode==='list')
    draw()
    $('[data-lp-mode][aria-pressed=true]').focus({preventScroll:true})
  }else if('lpToMap' in d){
    const node=$('[aria-current=step]')
    node.focus({preventScroll:true})
    node.scrollIntoView({block:'center'})
  }else if('lpAnswer' in d){
    const t=byTopic.get(selected),i=Number(d.lpAnswer),ok=i===t.correct
    responses.set(selected,i)
    for(const answer of root.querySelectorAll('[data-lp-answer]')){
      answer.setAttribute('aria-pressed',String(answer===b))
      answer.classList.toggle('is-right',answer===b&&ok)
      answer.classList.toggle('is-wrong',answer===b&&!ok)
      answer.firstElementChild.textContent=answer===b?(ok?'✓':'×'):'ABC'[+answer.dataset.lpAnswer]
    }
    $('.lp-result').textContent=(ok?'Korrekt. ':'Prøv igen. ')+t.why
  }else if('lpDone' in d){
    // Persist the precise step in the URL so reload and Back do not skip ahead.
    if(location.hash===url(active))history.replaceState(null,'',url(active,selected))
    const final=selected==='projekt'
    const checked=toggle(final?'projects':'done',final?active.id:selected)
    draw()
    const aim=(checked&&$('.lp-complete a'))||$('[data-lp-done]')
    aim.focus({preventScroll:true})
    if(aim.getBoundingClientRect().bottom>innerHeight||aim.getBoundingClientRect().top<100)aim.scrollIntoView({block:'center'})
    window.toast?.(checked?(final?'Projekt afsluttet':'Emnet er markeret som lært i alle spor.'):'Markeringen er fjernet.')
  }else if('lpJournal' in d){
    const {project,title,brief,criteria}=active
    if(window.radarRecord)window.radarRecord({title:title+' · '+project,body:[brief,criteria,'Min metode og mine resultater','Det vil jeg undersøge videre'].join('\n\n'),href:url(active,'projekt')})
    else location.hash='#radar/journal'
  }else if('lpShare' in d){
    const address=new URL(url(active,selected),location.href).href
    try{await navigator.clipboard.writeText(address);window.toast?.('Link til emnet er kopieret.')}
    catch{window.prompt('Kopiér linket til emnet',address)}
  }
})
document.addEventListener('keydown',e=>{
  if(root.hidden||view!=='catalog'||e.key!=='/'||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||e.target.closest('input,textarea,select,dialog,[contenteditable]'))return
  e.preventDefault();$('.lp-search input').focus()
},true)
window.addEventListener('storage',e=>{
  if(!root.hidden&&(!e.key||Object.values(keys).includes(e.key))&&e.key!==keys.last)draw()
})
window.addEventListener('hashchange',()=>{priorHash=location.hash})
window.addEventListener('pageshow',e=>{if(e.persisted&&!root.hidden)draw()})
window.savedLearningPaths=()=>[...state().pins].map(id=>[byPath.get(id).title,url(byPath.get(id))])
window.topicPath=id=>{
  const lesson=topics.find(t=>t.href==='#viden/'+id)
  if(!lesson)return ''
  const p=[byPath.get(read(keys.last)),...paths].find(o=>o?.ids.includes(lesson.id))
  return `<a class="kb-jump" href="${url(p,lesson.id)}">Learning Paths · ${p.title} →</a>`
}
window.learningIndex=[
  {name:'Gratis ressourcer',path:resourceUrl().slice(1),kind:'Learning Paths',icon:'file',tags:'free learning resources gratis kurser øvelser videoer guides læring MIT Harvard Yale NYU Nationalbanken'},
  ...paths.map(p=>({name:p.title,path:url(p).slice(1),kind:p.kind==='skill'?'Færdighed':'Karrierespor',icon:'layers',tags:'Learning Paths '+p.area+' '+p.keywords+' '+p.intro})),
  ...topics.map(t=>({name:t.title,path:url(paths.find(p=>p.ids.includes(t.id)),t.id).slice(1),kind:'Learning Paths · Lektion',icon:'file',tags:t.id+' '+t.action}))
]
window.switchLearning=route
window.dispatchEvent(new Event('qa-saved'))
if(!root.hidden)route()
