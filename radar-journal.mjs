import {esc,date,num,download,notes,save,noteKey} from './radar-common.mjs'
import {iterateArchive,openHistory} from './history-store.mjs'

const day=86400000
const internal=x=>typeof x==='string'&&x.length<=8192&&/^#(?:radar|lab|marked|energi|viden|learning-paths)(?:\/|$)/.test(x)&&!/[\r\n]/.test(x)
const latest=(f,cutoff)=>f?.points?.filter(([t,v])=>Number.isFinite(t)&&Number.isFinite(v)&&t<=cutoff).sort((a,b)=>a[0]-b[0]).at(-1)
const timestamp=t=>Number.isSafeInteger(t)&&Math.abs(t)<=8640000000000000
const valid=p=>Number.isFinite(p?.prior)&&Number.isFinite(p.p)&&p.p>=0&&p.p<=1&&timestamp(p.due)
function outcome(p,feed,recorded){
  if(!feed||feed.status!=='ok'||feed.unit!==p.unit||feed.label!==p.label)return null
  const point=feed.points.find(([t,v])=>t>=p.due&&t<=recorded&&Number.isFinite(v))
  if(!point)return null
  const [time,value]=point,up=value>p.prior?1:0
  return {time,value,up,recorded,brier:(up-p.p)**2}
}
export function evaluateForecast(entry,archive,now=Date.now()){
  if(entry.result)return entry.result
  const p=entry.forecast
  if(!valid(p)||p.due<=entry.at||p.due>now||!archive?.runs?.length||archive.runs[0].at>p.due)return null
  for(const vintage of iterateArchive(archive,[entry.feedId])){
    if(vintage.now<p.due)continue
    if(vintage.now>now)break
    const result=outcome(p,vintage.feeds.find(f=>f.id===entry.feedId),vintage.now)
    if(result)return result
  }
  return null
}
export function summarize(entries,missing=new Map()){
  const done=entries.filter(n=>n.forecast&&Number.isFinite(n.result?.brier))
  const unresolved=entries.filter(n=>n.forecast&&!n.result)
  const unavailable=unresolved.filter(n=>missing.has(n.id)).length
  const avg=fn=>done.length?done.reduce((sum,n)=>sum+fn(n),0)/done.length:null
  return {count:done.length,open:unresolved.length-unavailable,missing:unavailable,
    brier:avg(n=>n.result.brier),expected:avg(n=>n.forecast.p),actual:avg(n=>n.result.up)}
}

// Evaluate each forecast at the first qualifying publication. Never substitute
// a later revision if an earlier month is missing or unreadable.
export async function reviewJournal({archive,now=Date.now(),historyLoader=openHistory,signal,entries:source}={}){
  const initial=source??notes()
  const entries=initial.map(n=>({...n})),missing=new Map(),recent=[],older=[]
  const first=archive?.runs?.[0]?.at
  let resolved=0
  for(const n of entries){
    if(!n.forecast||n.result)continue
    if(!valid(n.forecast)||n.forecast.due<=n.at){missing.set(n.id,'Prognosen har ugyldige data.');continue}
    if(n.forecast.due>now)continue
    if(first<=n.forecast.due)recent.push(n)
    else older.push(n)
  }
  const ids=list=>[...new Set(list.map(n=>n.feedId))]
  async function score(list,vintages){
    const pending=new Set(list)
    for await(const v of vintages){
      if(v.now>now)break
      const byId=new Map(v.feeds.map(f=>[f.id,f]))
      for(const n of pending){
        const p=n.forecast
        if(v.now<p.due)continue
        const feed=byId.get(n.feedId)
        if(!feed||feed.unit!==p.unit||feed.label!==p.label){
          missing.set(n.id,'Serien mangler eller har skiftet definition.')
          continue
        }
        missing.delete(n.id)
        const result=outcome(p,feed,v.now)
        if(!result)continue
        n.result=result
        pending.delete(n)
        resolved++
      }
      if(!pending.size)break
    }
  }
  if(recent.length){
    try{await score(recent,iterateArchive(archive,ids(recent)))}
    catch{older.push(...recent.filter(n=>!n.result))}
  }
  if(older.length){
    try{
      const history=await historyLoader({signal})
      const covered=older.filter(n=>n.forecast.due>=history.first)
      for(const n of older)if(n.forecast.due<history.first)missing.set(n.id,'Fristen ligger før arkivets start.')
      if(covered.length){
        const from=Math.min(...covered.map(n=>n.forecast.due))
        await score(covered,history.vintages(from,now,ids(covered)))
      }
    }catch(error){
      if(signal?.aborted)throw error
      for(const n of older)if(!n.result)missing.set(n.id,'Historikken kunne ikke hentes. Prøv igen senere.')
    }
  }
  let stored=true
  if(!source){
    // A user may have changed the local journal in a second tab while loading.
    const current=notes()
    if(JSON.stringify(current)!==JSON.stringify(initial))return {entries:current,stats:summarize(current),missing:new Map(),stored:false}
    if(resolved)stored=save(noteKey,entries)
  }
  return {entries,stats:summarize(entries,missing),missing,stored}
}

const maxBytes=8*1024*1024
const text=(value,max)=>typeof value==='string'&&value.trim()&&value.length<=max

// Only recognised journal fields are copied. The file cannot update an
// existing entry, navigate outside QuantAtlas, or dictate a Brier score.
function validateEntry(row,index,now){
  const check=ok=>{if(!ok)throw Error('Ugyldige data i notat '+(index+1)+'. Ingen ændringer gemt.')}
  check(row&&typeof row.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(row.id)&&
    timestamp(row.at)&&row.at<=now&&text(row.title,220)&&text(row.body,6000)&&
    ['note','decision','forecast'].includes(row.kind))
  const {id,at,title,body,kind,feedId,source,reading:r,forecast:p,result,review}=row
  const item={id,at,title,body,kind}
  if(source!=null){check(internal(source));item.source=source}
  if(r!=null||feedId!=null){
    check(Number.isSafeInteger(feedId)&&feedId>0&&timestamp(r?.time)&&r.time<=at&&
      timestamp(r.asOf)&&r.time<=r.asOf&&Number.isFinite(r.value)&&text(r.label,512)&&text(r.unit,160))
    item.feedId=feedId
    item.reading={time:r.time,asOf:r.asOf,value:r.value,label:r.label,unit:r.unit}
  }
  if(kind==='forecast'){
    check(r&&valid(p)&&p.due>at&&p.unit===r.unit&&p.label===r.label&&p.prior===r.value)
    item.forecast={prior:p.prior,p:p.p,due:p.due,label:p.label,unit:p.unit}
    if(result!=null){
      const {time,recorded,value}=result
      check(timestamp(time)&&timestamp(recorded)&&time>=p.due&&recorded>=time&&recorded<=now&&Number.isFinite(value))
      const up=Number(value>p.prior),brier=(up-p.p)**2
      check(up===result.up&&Number.isFinite(result.brier)&&Math.abs(result.brier-brier)<1e-10)
      item.result={time,recorded,value,up,brier}
      item.restoredResult=true
    }
  }else check(p==null&&result==null)
  if(review!=null){
    check(timestamp(review.at)&&review.at>=at&&review.at<=now&&text(review.text,4000))
    item.review={at:review.at,text:review.text}
  }
  return item
}
export function journalImport(raw,current,now=Date.now()){
  let file
  try{file=JSON.parse(raw)}catch{throw Error('Filen indeholder ikke gyldig JSON.')}
  if(file?.version!==1||!Array.isArray(file.entries)||file.entries.length>20000)
    throw Error('Vælg en JSON-fil eksporteret fra QuantAtlas-journalen.')
  const ids=new Set(current.map(n=>n.id)),additions=[]
  for(const [index,row] of file.entries.entries()){
    const item=validateEntry(row,index,now)
    if(ids.has(item.id))continue
    additions.push(item)
    ids.add(item.id)
  }
  return {additions,skipped:file.entries.length-additions.length}
}

export async function mount(root,ctx){
  const {status,archive,prefill}=ctx
  const feeds=status.feeds.filter(f=>f.points?.length).sort((a,b)=>a.label.localeCompare(b.label,'da'))
  const preferred=Number(prefill?.feedId||ctx.parts[0])
  root.innerHTML='<p class="rd-meta" role="status">Kontrollerer prognoser mod de oprindelige tal…</p>'
  let {entries,missing,stored}=await reviewJournal({archive})
  let undo=null,filter='all'
  root.innerHTML=`<div class="rd-intro"><div><h2>Investeringsjournal</h2><p>Gem begrundelsen for en beslutning, og følg op, når nye tal er kommet ind.</p></div>
    <div class="rd-actions"><button class="rd-btn" data-import>Gendan fra fil</button>
    <input type="file" accept=".json,application/json" hidden data-file aria-label="Vælg journalfil">
    <button class="rd-btn" data-export>Hent journal ↓</button></div></div>
    <div class="jr-restore" hidden data-import-box>
      <div role="status" data-preview></div>
      <div class="rd-actions"><button class="rd-btn primary" data-merge>Tilføj nye notater</button>
      <button class="rd-btn" data-cancel>Annullér</button></div>
    </div>
    <div class="rd-log"><section class="rd-block"><form class="rd-form">
      <h3>${prefill?'Fra din analyse':'Ny note'}</h3>
      <label>Titel<input name="title" maxlength="220" required placeholder="Hvad undersøger du?" value="${esc(prefill?.title||'')}"></label>
      <label>Overvejelser<textarea name="body" maxlength="6000" placeholder="Hvad vil få dig til at ændre mening?" required>${esc(prefill?.body||'')}</textarea></label>
      <label>Serie<select name="series"><option value="">Uden måling</option>${feeds.map(f=>'<option value="'+f.id+'" '+(f.id===preferred?'selected':'')+'>'+esc(f.label)+'</option>').join('')}</select></label>
      <div class="rd-meta" data-snapshot></div>
      <label>Type<select name="kind"><option value="note">Note</option><option value="decision">Beslutning</option><option value="forecast">Prognose</option></select></label>
      <fieldset hidden><legend>Vil værdien være højere?</legend>
      <label>Horisont<select name="days"><option value="1">1 døgn</option><option value="7" selected>7 døgn</option><option value="30">30 døgn</option><option value="90">90 døgn</option></select></label>
      <label>Din sandsynlighed for stigning (%)<input type="number" min="0" max="100" step="1" value="60" name="chance"></label>
      <small class="rd-meta">Prognosen låses, når du gemmer. Første observation fra og med fristen i et senere arkivudtræk afgør udfaldet. Uændret tæller som ingen stigning.</small></fieldset>
      <button class="rd-btn primary" type="submit">Gem i journalen</button>
      <div role="status" data-feedback class="rd-label"></div>
      <p class="rd-meta">Journalen gemmes i denne browser. Hent en JSON-kopi, som du kan gendanne på en anden enhed. Morgenblik og journalen følger op på prognoser via arkivet.</p>
    </form></section>
    <section class="rd-block"><div class="rd-head"><h3 data-count></h3><button data-undo hidden>Fortryd sletning</button></div>
    <div class="jr-filters" role="group" aria-label="Vis notater efter status" hidden></div>
    <p data-summary></p>
    <details class="rd-changes"><summary>Hvordan måles træfsikkerhed?</summary><p>Brier-scoren er gennemsnittet af (sandsynlighed − udfald)². En stigning giver udfald 1, ellers 0. Lavere er bedre. En fast prognose på 50 % giver altid 0,25. Vi bruger det første gyldige arkivudtræk med en observation fra og med fristen. Senere rettelser ændrer ikke dette resultat.</p><p>Åbne prognoser venter på fristen eller en måling. Manglende historik vises særskilt og kontrolleres igen ved næste besøg. Kun vurderede prognoser indgår i scoren. Resultater fra en gendannet fil er markeret.</p></details>
    <div data-entries></div></section></div>`
  const $=s=>root.querySelector(s),form=$('form'),fields=form.elements
  let source=prefill?.href
  const feedback=$('[data-feedback]')
  if(!stored)feedback.textContent='Opdateringen blev ikke gemt. Genindlæs siden eller hent en kopi.'
  let baseline=JSON.stringify(notes())
  function update(){
    const feed=feeds.find(f=>f.id===Number(fields.series.value))
    const pt=latest(feed,Math.min(status.now||Date.now(),Date.now()))
    const predictive=fields.kind.value==='forecast'
    $('fieldset').hidden=!predictive
    fields.chance.required=predictive
    fields.series.required=predictive
    $('[data-snapshot]').textContent=pt?date(pt[0],true)+' · '+num(pt[1],5)+' '+feed.unit+(feed.status!=='ok'?' · Kontrollér kilden':''):predictive?'Vælg en aktiv serie som udgangspunkt.':''
    return {feed,pt,predictive}
  }
  function persist(next){
    if(baseline!==JSON.stringify(notes())){
      feedback.textContent='Journalen er ændret i en anden fane. Genindlæs siden, før du gemmer.'
      return false
    }
    if(!save(noteKey,next)){feedback.textContent='Ikke gemt. Kontrollér pladsen i browseren.';return false}
    baseline=JSON.stringify(next)
    entries=next
    window.dispatchEvent(new Event('qa-saved'))
    draw()
    return true
  }
  form.onchange=update
  form.onsubmit=e=>{
    e.preventDefault()
    const {feed,pt,predictive}=update()
    const title=fields.namedItem('title').value.trim(),body=fields.body.value.trim()
    if(!title||!body){feedback.textContent='Udfyld titel og overvejelser.';return}
    if(title.length>220||body.length>6000){feedback.textContent='Brug højst 220 tegn i titlen og 6.000 i overvejelserne.';return}
    const at=Date.now()
    const n={id:crypto.randomUUID(),title,body,kind:fields.kind.value,at,source:internal(source)?source:undefined}
    if(feed&&pt)Object.assign(n,{feedId:feed.id,reading:{time:pt[0],value:pt[1],label:feed.label,unit:feed.unit,asOf:status.now}})
    if(predictive){
      if(!pt||feed?.status!=='ok'||!archive?.runs?.length||feed.points.some(p=>p[0]>at)){
        feedback.textContent='En prognose kræver en aktiv serie uden fremtidige værdier og et tilgængeligt arkiv.';return
      }
      n.forecast={prior:pt[1],label:feed.label,unit:feed.unit,p:Number(fields.chance.value)/100,due:at+Number(fields.days.value)*day}
    }
    filter='all'
    if(!persist([n,...entries]))return
    feedback.textContent=predictive?'Prognose gemt og låst.':'Gemt i denne browser.'
    source=null
    form.reset();fields.namedItem('title').value=fields.body.value=fields.series.value=''
    update()
  }
  const state=n=>!n.forecast?'note':n.result?'done':missing.has(n.id)?'missing':'open'
  function verdict(n){
    const r=n.result,p=n.forecast
    if(!p)return ''
    const explanation=r?
      (r.up?'Stigning':'Ingen stigning')+' til '+num(r.value,5)+' '+esc(p.unit)+' · '+date(r.time,true)+'<br>'+
      'Registreret '+date(r.recorded,true)+' · Brier '+num(r.brier,3)+(n.restoredResult?' · Fra fil':''):
      missing.get(n.id)||(Date.now()<p.due?'Afventer fristen.':'Afventer en gyldig observation.')
    return '<div class="jr-result '+state(n)+'"><strong>'+num(p.p*100)+' % for stigning fra '+num(p.prior,5)+' · Frist '+
      date(p.due,true)+'</strong><small>'+explanation+'</small></div>'
  }
  function draw(){
    const stats=summarize(entries,missing)
    $('[data-count]').textContent=entries.length+' '+(entries.length===1?'notat':'notater')
    const filters=$('.jr-filters')
    filters.hidden=!entries.some(n=>n.forecast)
    if(!entries.some(n=>state(n)===filter))filter='all'
    filters.innerHTML=[['all','Alle',entries.length],['open','Åbne',stats.open],['done','Vurderet',stats.count],['missing','Mangler data',stats.missing]]
      .map(([key,title,count])=>'<button data-status="'+key+'" aria-pressed="'+(filter===key)+'" '+(!count?'disabled':'')+'>'+title+' · '+count+'</button>').join('')
    $('[data-summary]').textContent=stats.count?'Brier-score '+num(stats.brier,3)+' · Forventet andel stigninger '+num(stats.expected*100,1)+' % · Faktisk '+num(stats.actual*100,1)+' %.':''
    $('[data-summary]').hidden=!stats.count
    $('[data-export]').disabled=!entries.length
    $('[data-undo]').hidden=!undo
    $('[data-entries]').innerHTML=entries.map((n,i)=>{
      if(filter!=='all'&&filter!==state(n))return ''
      const r=n.reading,p=n.forecast
      const type=p?'Prognose':n.kind==='decision'?'Beslutning':'Note'
      return `<article class="rd-entry"><small>${type} · ${date(n.at,true)}</small><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
        ${r?'<small>'+esc(r.label)+' · '+num(r.value,5)+' '+esc(r.unit)+' · '+date(r.time,true)+'</small>':''}
        ${verdict(n)}
        ${n.review?'<p><b>Opfølgning</b> · '+date(n.review.at,true)+'<br>'+esc(n.review.text)+'</p>':''}
        <div class="rd-actions">${internal(n.source)?'<a href="'+esc(n.source)+'">Åbn analysen →</a>':''}
        ${n.feedId?'<a href="#radar/replay/'+Number(n.feedId)+'">Historik</a>':''}
        <button class="rd-btn" data-follow="${i}">Følg op</button><button class="rd-btn" data-remove="${i}">Slet</button></div></article>`
    }).join('')||'<p>Skriv din første note her, eller vælg journalen fra en analyse.</p>'
  }
  $('.jr-filters').onclick=e=>{
    const b=e.target.closest('button[data-status]')
    if(!b)return
    filter=b.dataset.status
    draw()
    $('.jr-filters [aria-pressed=true]').focus({preventScroll:true})
  }
  $('[data-entries]').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.remove){
      const index=Number(b.dataset.remove)
      const previous=undo
      undo={index,entry:entries[index]}
      if(!persist(entries.filter((n,i)=>i!==index)))undo=previous
    }
    if(b.dataset.follow){
      const index=Number(b.dataset.follow)
      const area=document.createElement('form')
      area.className='rd-form'
      area.innerHTML='<label>Hvad lærte du?<textarea maxlength="4000" required></textarea></label><div class="rd-actions"><button class="rd-btn primary">Gem opfølgning</button><button class="rd-btn" type="button">Annullér</button></div>'
      area.querySelector('textarea').value=entries[index].review?.text||''
      b.parentElement.replaceWith(area)
      area.querySelector('textarea').focus()
      area.querySelector('[type=button]').onclick=draw
      area.onsubmit=event=>{
        event.preventDefault()
        const text=area.querySelector('textarea').value.trim()
        if(text)persist(entries.map((n,i)=>i===index?{...n,review:{at:Date.now(),text}}:n))
      }
    }
  }
  $('[data-undo]').onclick=()=>{
    if(!undo)return
    const restored=[...entries];restored.splice(undo.index,0,undo.entry)
    if(persist(restored)){undo=null;$('[data-undo]').hidden=true}
  }
  $('[data-export]').onclick=()=>download('QuantAtlas-journal.json',JSON.stringify({version:1,entries},null,2),'application/json')
  const file=$('[data-file]'),box=$('[data-import-box]'),preview=$('[data-preview]'),merge=$('[data-merge]'),cancel=$('[data-cancel]')
  let incoming=null
  function closeImport(){
    box.hidden=true
    incoming=null
    $('[data-import]').focus({preventScroll:true})
  }
  function message(value){
    preview.textContent=value
    merge.hidden=true
    cancel.textContent='Luk'
    box.hidden=false
  }
  $('[data-import]').onclick=()=>{box.hidden=true;incoming=null;file.value='';file.click()}
  cancel.onclick=closeImport
  file.onchange=async()=>{
    const selected=file.files[0]
    if(!selected)return
    try{
      if(selected.size>maxBytes)throw Error('Filen må højst fylde 8 MB.')
      const raw=await selected.text()
      if(selected!==file.files[0])return
      const {additions,skipped}=journalImport(raw,entries)
      if(!additions.length){message('Ingen nye notater i filen. '+skipped+' findes allerede.');return}
      incoming=raw
      const added=additions.length===1?'1 nyt notat':additions.length+' nye notater'
      preview.textContent=selected.name+' · '+added+' · '+skipped+(skipped===1?' dublet. ':' dubletter. ')+'Eksisterende notater og prognoser bevares.'
      cancel.textContent='Annullér'
      box.hidden=false
      merge.hidden=false
      merge.focus({preventScroll:true})
    }catch(error){message(error.message||'Kunne ikke læse filen.')}
  }
  merge.onclick=async()=>{
    if(!incoming||merge.disabled)return
    const original=entries
    merge.disabled=cancel.disabled=$('[data-import]').disabled=true
    try{
      const {additions}=journalImport(incoming,entries)
      const result=await reviewJournal({archive,entries:additions})
      if(original!==entries||!root.isConnected){message('Journalen er ændret. Vælg filen igen.');return}
      const next=[...entries,...result.entries].sort((a,b)=>b.at-a.at)
      const prior=missing
      missing=new Map([...prior,...result.missing])
      filter='all'
      if(!persist(next)){missing=prior;message(feedback.textContent);return}
      undo=null;$('[data-undo]').hidden=true
      message(additions.length===1?'Ét notat blev tilføjet.':additions.length+' notater blev tilføjet.')
      incoming=null
    }catch{message('Journalen kunne ikke gendannes.')}
    finally{merge.disabled=cancel.disabled=$('[data-import]').disabled=false}
  }
  update();draw()
}
