import {esc,date,num,download,notes,save,noteKey} from './radar-common.mjs'
import {snapshotAt} from './radar-replay.mjs'

const day=86400000
const internal=x=>typeof x==='string'&&/^#(?:radar|lab|marked|energi|viden)\//.test(x)
const latest=(f,cutoff)=>f?.points?.filter(([t,v])=>Number.isFinite(t)&&Number.isFinite(v)&&t<=cutoff).sort((a,b)=>a[0]-b[0]).at(-1)
const valid=p=>Number.isFinite(p?.prior)&&p.p>=0&&p.p<=1&&Number.isSafeInteger(p.due)
export function evaluateForecast(entry,archive,now=Date.now(),cache=new Map()){
  if(entry.result)return entry.result
  const p=entry.forecast
  if(!valid(p)||p.due<=entry.at||p.due>now||!archive?.runs?.length||archive.runs[0].at>p.due)return null
  for(const run of archive.runs){
    if(run.at<p.due||run.at>now)continue
    // Once an observation is scored, later revisions never replace that outcome.
    const key=run.at+':'+entry.feedId
    if(!cache.has(key)){
      const feed=snapshotAt(archive,run.at)?.feeds.find(f=>f.id===entry.feedId)
      cache.set(key,feed??null)
    }
    const feed=cache.get(key)
    if(!feed||feed.status!=='ok'||feed.unit!==p.unit||feed.label!==p.label)continue
    const point=feed.points.find(([t,v])=>t>=p.due&&t<=run.at&&Number.isFinite(v))
    if(!point)continue
    const [time,value]=point,up=value>p.prior?1:0
    return {time,value,up,recorded:run.at,brier:(up-p.p)**2}
  }
  return null
}
export function summarize(entries){
  const done=entries.filter(n=>n.forecast&&Number.isFinite(n.result?.brier))
  const avg=fn=>done.length?done.reduce((sum,n)=>sum+fn(n),0)/done.length:null
  return {count:done.length,open:entries.filter(n=>n.forecast&&!n.result).length,
    brier:avg(n=>n.result.brier),expected:avg(n=>n.forecast.p),actual:avg(n=>n.result.up)}
}
export function mount(root,ctx){
  const {status,archive,prefill}=ctx
  const feeds=status.feeds.filter(f=>f.points?.length).sort((a,b)=>a.label.localeCompare(b.label,'da'))
  const preferred=Number(prefill?.feedId||ctx.parts[0])
  let entries=notes(),undo=null
  const cache=new Map()
  let resolved=0
  for(const n of entries)if(n.forecast&&!n.result){
    const value=evaluateForecast(n,archive,Date.now(),cache)
    if(value){n.result=value;resolved++}
  }
  if(resolved)save(noteKey,entries)
  root.innerHTML=`<div class="rd-intro"><div><h2>Investeringsjournal</h2><p>Gem begrundelsen for en beslutning, og følg op, når nye tal er kommet ind.</p></div>
    <button class="rd-btn" data-export>Hent journal ↓</button></div>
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
      <p class="rd-meta">Kun i denne browser. Eksportér til JSON for at beholde en kopi. Genbesøg siden for at få prognoser vurderet.</p>
    </form></section>
    <section class="rd-block"><div class="rd-head"><h3 data-count></h3><button data-undo hidden>Fortryd sletning</button></div>
    <p data-summary></p>
    <details class="rd-changes"><summary>Hvordan måles træfsikkerhed?</summary><p>Brier-scoren er gennemsnittet af (sandsynlighed − udfald)². En stigning giver udfald 1, ellers 0. Lavere er bedre. En fast prognose på 50 % giver altid 0,25. Det første resultat gemmes også ved senere revisioner. Hvis arkivet ikke længere dækker fristen, lader vi prognosen stå uden resultat.</p></details>
    <div data-entries></div></section></div>`
  const $=s=>root.querySelector(s),form=$('form'),fields=form.elements
  let source=prefill?.href
  const feedback=$('[data-feedback]')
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
    if(!save(noteKey,next)){feedback.textContent='Ikke gemt. Kontrollér pladsen i browseren.';return false}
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
    const at=Date.now()
    const n={id:crypto.randomUUID(),title,body,kind:fields.kind.value,at,source:internal(source)?source:undefined}
    if(feed&&pt)Object.assign(n,{feedId:feed.id,reading:{time:pt[0],value:pt[1],label:feed.label,unit:feed.unit,asOf:status.now}})
    if(predictive){
      if(!pt||feed?.status!=='ok'||!archive?.runs?.length||feed.points.some(p=>p[0]>at)){
        feedback.textContent='En prognose kræver en aktiv serie uden fremtidige værdier og et tilgængeligt arkiv.';return
      }
      n.forecast={prior:pt[1],label:feed.label,unit:feed.unit,p:Number(fields.chance.value)/100,due:at+Number(fields.days.value)*day}
    }
    if(!persist([n,...entries]))return
    feedback.textContent=predictive?'Prognose gemt og låst.':'Gemt i denne browser.'
    source=null
    form.reset();fields.namedItem('title').value=fields.body.value=fields.series.value=''
    update()
  }
  function draw(){
    const stats=summarize(entries)
    $('[data-count]').textContent=entries.length+' '+(entries.length===1?'notat':'notater')
    $('[data-summary]').textContent=stats.open+' åbne prognoser · '+stats.count+' vurderet'+(stats.count?' · Brier-score '+num(stats.brier,3)+'. Forventet andel stigninger '+num(stats.expected*100,1)+' % · Faktisk '+num(stats.actual*100,1)+' %.':'')
    $('[data-export]').disabled=!entries.length
    $('[data-undo]').hidden=!undo
    $('[data-entries]').innerHTML=entries.map((n,i)=>{
      const r=n.reading,p=n.forecast,result=n.result
      const type=p?'Prognose':n.kind==='decision'?'Beslutning':'Note'
      return `<article class="rd-entry"><small>${type} · ${date(n.at,true)}</small><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
        ${r?'<small>'+esc(r.label)+' · '+num(r.value,5)+' '+esc(r.unit)+' · '+date(r.time,true)+'</small>':''}
        ${p?'<p><strong>'+num(p.p*100)+' % for stigning fra '+num(p.prior,5)+' · Frist '+date(p.due,true)+'</strong></p><small>'+(result?'Udfald '+num(result.value,5)+' · '+date(result.time,true)+' · Brier '+num(result.brier,3):!archive?'Arkivet kunne ikke hentes.':archive.runs[0]?.at>p.due?'Fristen er uden for arkivet.':'Afventer observation.')+'</small>':''}
        ${n.review?'<p><b>Opfølgning</b> · '+date(n.review.at,true)+'<br>'+esc(n.review.text)+'</p>':''}
        <div class="rd-actions">${internal(n.source)?'<a href="'+esc(n.source)+'">Åbn analysen →</a>':''}
        ${n.feedId?'<a href="#radar/replay/'+Number(n.feedId)+'">Historik</a>':''}
        <button class="rd-btn" data-follow="${i}">Følg op</button><button class="rd-btn" data-remove="${i}">Slet</button></div></article>`
    }).join('')||'<p>Skriv din første note her, eller vælg journalen fra en analyse.</p>'
  }
  $('[data-entries]').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.remove){
      const index=Number(b.dataset.remove)
      undo={index,entry:entries[index]}
      persist(entries.filter((n,i)=>i!==index))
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
    undo=null;persist(restored)
  }
  $('[data-export]').onclick=()=>download('QuantAtlas-journal.json',JSON.stringify({version:1,entries},null,2),'application/json')
  update();draw()
}
