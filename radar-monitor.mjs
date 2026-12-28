import {date,esc,num,read,save,watchlist} from './radar-common.mjs'
import {ALERT_SCORE} from './radar-models.mjs'

const key='monitor-1'
let firstSnapshot=0
const label={ok:'Aktiv',pending:'Afventer data',manual:'Manuel',key:'Kræver adgang',error:'Fejl',stale:'Forsinket',missing:'Mangler i udtræk'}
const modes={above:'Værdi mindst',below:'Værdi højst',score:'Score mindst'}
const format=(v,u)=>num(v,6)+(u?' '+u:'')
const ruleText=r=>modes[r.mode]+' '+format(r.cut,r.mode==='score'?'point':r.unit)
const validRule=r=>r&&Number.isSafeInteger(r.id)&&Object.hasOwn(modes,r.mode)&&Number.isFinite(r.cut)&&
  typeof r.label==='string'&&typeof r.unit==='string'&&Number.isSafeInteger(r.at)
const storage=()=>{
  const p=read(key,{seen:firstSnapshot})
  return {
    scope:['all','watch','custom'].includes(p.scope)?p.scope:'all',
    rules:Array.isArray(p.rules)?p.rules.filter(validRule):[],
    seen:Number.isSafeInteger(p.seen)?p.seen:0,
    read:Array.isArray(p.read)?p.read.filter(s=>typeof s==='string'):[],
    notify:p.notify===true,notified:Number.isSafeInteger(p.notified)?p.notified:0
  }
}
function valueOf(point,rule){
  return rule.mode==='score'?point.score:point.value
}
export function applies(rule,point){
  const n=valueOf(point,rule)
  return Number.isFinite(n)&&(rule.mode==='below'?n<=rule.cut:n>=rule.cut)
}

// Only changes from one published snapshot to the next are observable.
// Personal rules run locally on the retained transitions, even after reopening.
export function monitorEvents(log,prefs={},followed=[]){
  const out=[]
  const scope=prefs.scope||'all',rules=(prefs.rules||[]).filter(validRule)
  const open=new Set(followed.concat(rules.map(r=>r.id)))
  const readIds=new Set(prefs.read||[])
  for(const row of log.changes){
    const {at,id,label:name,unit,from,to,edit}=row
    const emit=(kind,title,detail,sub='')=>{
      const uid=[at,id,kind,sub].join('/')
      out.push({uid,at,kind,feedId:id,name,title,detail,time:to.time,score:to.score,unread:at>(prefs.seen||0)&&!readIds.has(uid)})
    }
    const mine=rules.filter(r=>r.id===id&&r.label===name&&r.unit===unit)
    if(scope==='custom'&&!mine.length||scope==='watch'&&!open.has(id))continue
    if(from.status==='ok'&&to.status!=='ok')emit('source','Kilden kræver opmærksomhed',label[to.status]||'Ingen aktuelle data')
    if(from.status!=='ok'&&to.status==='ok')emit('source','Kilden er aktiv igen','Før · '+(label[from.status]||'Utilgængelig'))
    if(edit&&scope!=='custom'){
      const change=format(edit.from,unit)+' → '+format(edit.to,unit)
      emit('edit',edit.count>1?edit.count+' observationer rettet':'En observation rettet',change+' · '+date(edit.time,true))
    }
    if(to.status!=='ok')continue
    if(scope!=='custom'&&Number.isFinite(to.score)){
      if(to.flag&&!from.flag)emit('flag','Ny afvigelse',num(to.score)+' point · grænse '+ALERT_SCORE)
      else if(from.flag&&!to.flag)emit('flag','Under grænsen igen',num(to.score)+' point · grænse '+ALERT_SCORE)
    }
    for(const rule of mine){
      if(at<=rule.at||!Number.isFinite(valueOf(from,rule))||applies(rule,from)||!applies(rule,to))continue
      const u=rule.mode==='score'?'point':unit
      emit('rule',ruleText(rule),format(valueOf(from,rule),u)+' → '+format(valueOf(to,rule),u),rule.mode)
    }
  }
  return out.sort((a,b)=>b.at-a.at||a.feedId-b.feedId||a.kind.localeCompare(b.kind))
}

let data,pending,checked=0
async function getLog(force=false){
  if(!force&&data&&Date.now()-checked<120000)return data
  if(pending)return pending
  pending=(async()=>{
    try{
      const response=await fetch('./monitor.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
      if(!response.ok)throw Error('Mangler log')
      const next=await response.json()
      if(next?.version!==1||!Array.isArray(next.changes)||!Array.isArray(next.state)||!Number.isSafeInteger(next.at))throw Error('Ugyldig log')
      // Establish a baseline once, before the inbox, badges and alerts use the
      // shared response. Keep it in memory too if browser storage is blocked.
      if(!data&&read(key,null)===null){
        firstSnapshot=next.at
        save(key,{seen:firstSnapshot})
      }
      if(!data||next.at>=data.at)data=next
      checked=Date.now()
      return data
    }catch{return null}
    finally{pending=null}
  })()
  return pending
}
function summarize(log,p=storage()){
  const items=log?monitorEvents(log,p,watchlist()):[]
  const unread=items.filter(item=>item.unread)
  const first=unread[0]||items[0]
  return {available:!!log,unread:unread.length,total:items.length,latest:first?{...first,title:first.name+' · '+first.title}:null}
}
export async function monitorSummary(){
  return summarize(await getLog())
}
function badges(count){
  for(const b of document.querySelectorAll('[data-monitor-count]')){
    b.hidden=!count
    b.textContent=count>99?'99+':String(count)
    b.setAttribute('aria-label',count+' ulæste hændelser')
  }
}
function broadcast(){
  badges(summarize(data).unread)
  window.dispatchEvent(new Event('qa-monitor'))
}
const supported=()=>window.isSecureContext&&typeof window.Notification==='function'&&typeof Notification.requestPermission==='function'
function notify(log){
  const p=storage()
  if(!p.notify||!supported()||Notification.permission!=='granted'||document.visibilityState!=='visible'||p.notified>=log.at)return
  const fresh=monitorEvents(log,p,watchlist()).filter(e=>e.unread&&e.at>p.notified)
  if(!save(key,{...p,notified:log.at})||!fresh.length)return
  try{
    const n=new Notification('QuantAtlas · Overvågning',{body:fresh.length===1?'En ny hændelse i Radar':fresh.length+' nye hændelser i Radar',tag:'qa-monitor'})
    n.onclick=()=>{n.close();window.focus();location.hash='#radar/overvaagning'}
  }catch{save(key,{...p,notify:false})}
}
export function watchMonitor(){
  const check=async(force=false)=>{
    if(document.hidden)return
    const log=await getLog(force)
    if(log)notify(log)
    broadcast()
  }
  const measurement=e=>{if(!data||data.at<e.detail)check(true)}
  const other=e=>{if(!e.key||['qa-radar-'+key,'qa-radar-watch'].includes(e.key))broadcast()}
  const visible=()=>check(),timer=setInterval(()=>check(true),180000)
  document.addEventListener('visibilitychange',visible)
  window.addEventListener('atlas:measurements',measurement)
  window.addEventListener('storage',other)
  window.addEventListener('hashchange',visible)
  check()
  return ()=>{
    clearInterval(timer)
    document.removeEventListener('visibilitychange',visible)
    window.removeEventListener('atlas:measurements',measurement)
    window.removeEventListener('storage',other)
    window.removeEventListener('hashchange',visible)
  }
}

function eventCard(event,index){
  const {name,feedId:id,title,detail,at,kind,unread,time,score}=event
  const href=kind==='source'?'#marked/kildestatus/'+id:kind==='edit'||score==null?'#radar/replay/'+id:'#radar/afvigelser/'+id
  return `<article class="mo-card" data-kind="${kind}">
    <div><small>${unread?'<b>Ny</b> · ':''}${date(at,true)}</small>
    <h4>${esc(name)}</h4><strong>${esc(title)}</strong>
    <p>${esc(detail)}</p>${kind==='source'||kind==='edit'?'':'<small>Observation · '+date(time,true)+'</small>'}
    </div><div class="mo-links"><a href="${href}">${kind==='source'?'Kildestatus':kind==='edit'||score==null?'Historik':'Forklaring'} →</a>
    <button data-mo-note="${index}">Notér</button>${unread?'<button data-mo-read="'+index+'">Markér læst</button>':''}</div>
    </article>`
}

export async function mount(root,ctx){
  const log=await getLog(!data||data.at<ctx.status?.now)
  if(!log){
    root.innerHTML='<section class="rd-empty"><h2>Overvågning kunne ikke indlæses</h2><p>Prøv Opdatér igen, eller se <a href="#marked/kildestatus">kildestatus</a>.</p></section>'
    return
  }
  if(!root.isConnected)return
  const feeds=log.state.slice().sort((a,b)=>a.label.localeCompare(b.label,'da'))
  const preferred=+ctx.parts?.[0]||watchlist()[0]||14
  root.innerHTML=`<div class="rd-intro"><div><h2>Overvågning</h2>
    <p>Kun hændelser efter dit første besøg tæller som nye. Du kan stadig se ældre hændelser under Alle hændelser. Tider vises i dansk tid.</p></div>
    <div class="rd-actions"><button class="rd-btn" data-mo-notify></button><button class="rd-btn primary" data-mo-seen>Markér alle som læst</button></div></div>
    <section class="mo-overview" aria-label="Status"></section>
    <div class="mo-grid">
    <section class="rd-block"><div class="rd-head"><h3>Indbakke</h3><select aria-label="Vis hændelser" data-mo-filter>
    <option value="all">Alle hændelser</option><option value="new">Ulæste</option><option value="rule">Mine grænser</option><option value="flag">Afvigelser</option><option value="source">Kildestatus</option><option value="edit">Rettelser</option></select></div>
    <div data-mo-list></div><div data-mo-active></div></section>
    <section class="rd-block mo-controls"><h3>Dine valg</h3>
    <label>Overvåg<select data-mo-scope><option value="all">Alle serier</option><option value="watch">Fulgte serier og egne grænser</option><option value="custom">Kun egne grænser og kildestatus</option></select></label>
    <p class="rd-meta">${watchlist().length} fulgte serier · <a href="#radar/afvigelser">Redigér liste →</a></p>
    <form class="rd-form"><h3>Personlig grænse</h3>
    <label>Serie<select name="series">${feeds.map(r=>'<option value="'+r.id+'" '+(r.id===preferred?'selected':'')+'>'+esc(r.label)+'</option>').join('')}</select></label>
    <div class="mo-row"><label>Giv besked ved<select name="mode">${Object.entries(modes).map(([m,t])=>'<option value="'+m+'">'+t+'</option>').join('')}</select></label>
    <label>Grænse<input type="number" step="any" name="cut" required></label></div>
    <div class="rd-meta" data-mo-preview></div>
    <button type="submit" class="rd-btn primary">Gem grænse</button>
    </form><div class="rd-label" role="status" data-mo-msg></div><div data-mo-rules></div>
    <details class="mo-explain"><summary>Hvad udløser en besked?</summary>
    <p>Ved hver planlagt opdatering gemmes de seneste målinger, ændret kildestatus og rettelser af tidligere tal. Afvigelser markeres, når scoren går over eller under grænsen på ${ALERT_SCORE} point. Vi ser kun ændringer mellem udtræk. Kortere udsving kan mangle.</p>
    <p>Dine grænser gemmes i denne browser og testes mod de gemte ændringer, når du åbner siden igen. Du får først en hændelse, når værdien går fra ikke at opfylde reglen til at opfylde den. En ny værdi for samme serie og retning erstatter den tidligere regel.</p>
    <p>Historikken rummer de seneste 4.000 ændringer på tværs af serier. Browserbeskeder kræver dit samtykke og en åben, synlig fane med understøttelse. Der sendes ingen mail eller sms.</p>
    </details><div class="mo-links"><a href="#radar/test">Hypoteser →</a><a href="#radar/portefoelje">Portefølje →</a></div>
    </section></div>`
  const $=s=>root.querySelector(s),form=$('form'),{series,mode,cut}=form.elements
  let limit=10,events=[]
  const msg=s=>{$('[data-mo-msg]').textContent=s}
  const selected=()=>data.state.find(f=>f.id===Number(series.value))
  const preview=(reset=true)=>{
    const r=selected()
    if(!r)return
    const score=mode.value==='score'
    if(score){cut.min=0;cut.max=100}
    else{cut.removeAttribute('min');cut.removeAttribute('max')}
    const rule=storage().rules.find(q=>q.id===r.id&&q.mode===mode.value&&r.unit===q.unit&&r.label===q.label)
    if(reset)cut.value=rule?.cut??''
    const v=score?r.score:r.value
    cut.placeholder=v==null?'Vælg grænse':String(+v.toFixed(5))
    $('[data-mo-preview]').textContent=(r.status==='ok'?'Senest':label[r.status]||'Mangler')+' · '+(v==null?'Ingen måling':format(v,score?'point':r.unit)+' · '+date(r.time,true))
  }
  const draw=()=>{
    preview(false)
    const p=storage(),list=watchlist()
    const active=data.state.filter(f=>f.status==='ok'&&f.flag&&(p.scope==='all'||(p.scope==='watch'&&list.includes(f.id))||p.rules.some(r=>r.id===f.id))).sort((a,b)=>b.score-a.score)
    const all=monitorEvents(data,p,list),unread=all.filter(e=>e.unread).length
    const filter=$('[data-mo-filter]').value
    events=all.filter(e=>filter==='all'||(filter==='new'?e.unread:e.kind===filter))
    $('.mo-overview').innerHTML=`<div><small>Ulæste</small><b>${unread}</b></div><div><small>Personlige grænser</small><b>${p.rules.length}</b></div>
      <div><small>Seneste kontrol</small><b>${date(data.at,true)}</b></div>`
    $('[data-mo-list]').innerHTML=(events.slice(0,limit).map(eventCard).join('')||'<p class="mo-empty">'+(filter==='all'?'Ingen hændelser i dit udvalg siden '+date(data.since,true)+'.':'Ingen hændelser med dette filter.')+'</p>')+
      (events.length>limit?'<button class="rd-btn" data-mo-more>Vis flere</button>':'')
    $('[data-mo-active]').innerHTML='<h3>Mindst '+ALERT_SCORE+' point nu</h3><p class="rd-meta">Seneste score for hver serie. En høj score ved første udtræk giver ingen besked.</p>'+
      (active.map(f=>'<a class="mo-score" href="#radar/afvigelser/'+f.id+'"><span>'+esc(f.label)+'<small>'+date(f.time,true)+'</small></span><b>'+num(f.score,1)+'</b></a>').join('')||'<p>Ingen markerede serier i dit udvalg.</p>')
    $('[data-mo-rules]').innerHTML=p.rules.map((r,i)=>{
      const f=data.state.find(f=>f.id===r.id&&f.label===r.label&&f.unit===r.unit)
      const state=!f||f.status!=='ok'||valueOf(f,r)==null?'Afventer data':applies(r,f)?'Opfyldt':'Ikke opfyldt'
      return `<div class="mo-rule"><strong>${esc(r.label)}</strong><small>${esc(ruleText(r))} · ${state}</small><div class="mo-links"><button data-mo-edit="${i}">Redigér</button><button data-mo-remove="${i}">Fjern</button></div></div>`
    }).join('')
    $('[data-mo-scope]').value=p.scope
    const notification=$('[data-mo-notify]')
    const enabled=p.notify&&supported()&&Notification.permission==='granted'
    notification.disabled=!supported()||Notification.permission==='denied'
    notification.textContent=notification.disabled?'Browserbeskeder blokeret':enabled?'Slå browserbeskeder fra':'Slå browserbeskeder til'
    notification.setAttribute('aria-pressed',String(enabled))
    $('[data-mo-seen]').disabled=!unread
    badges(unread)
  }
  function change(p){
    if(!save(key,{...storage(),...p}))return false
    broadcast()
    return true
  }
  series.onchange=mode.onchange=()=>preview()
  form.onsubmit=e=>{
    e.preventDefault()
    const f=selected(),n=cut.valueAsNumber
    if(!f||!Number.isFinite(n))return
    const rule={id:f.id,label:f.label,unit:f.unit,mode:mode.value,cut:n,at:Math.max(data.at,Date.now())}
    const rules=storage().rules.filter(r=>r.id!==rule.id||r.mode!==rule.mode)
    if(change({rules:[rule,...rules]}))msg('Gemt i denne browser. Reglen gælder fremtidige skift.')
  }
  $('[data-mo-filter]').onchange=()=>{limit=10;draw()}
  $('[data-mo-scope]').onchange=e=>change({scope:e.target.value})
  $('[data-mo-seen]').onclick=()=>change({seen:data.at,read:[]})
  $('[data-mo-notify]').onclick=async()=>{
    if(!supported())return
    if(storage().notify&&Notification.permission==='granted'){change({notify:false});msg('Browserbeskeder er slået fra.');return}
    try{
      if(await Notification.requestPermission()!=='granted'){msg('Ingen adgang til browserbeskeder. Indbakken fungerer stadig.');draw();return}
      if(change({notify:true,notified:data.at})){
        new Notification('QuantAtlas',{body:'Beskeder er slået til i denne browser, mens fanen er synlig.',tag:'qa-monitor'})
        msg('Browserbeskeder er slået til, mens fanen er synlig.')
      }
    }catch{change({notify:false});msg('Denne browser understøtter ikke beskeder fra fanen. Brug indbakken.')}
  }
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const d=b.dataset
    if('moMore' in d){limit+=10;draw()}
    if('moRead' in d){
      const ids=new Set(storage().read)
      ids.add(events[+d.moRead].uid)
      change({read:[...ids].slice(-4000)})
    }
    if('moNote' in d){
      const a=events[+d.moNote]
      ctx.record({title:a.name,feedId:a.feedId,body:date(a.at,true)+' · '+a.title+'. '+a.detail,href:'#radar/overvaagning/'+a.feedId})
    }
    if('moRemove' in d){
      if(change({rules:storage().rules.filter((_,i)=>i!==+d.moRemove)})){msg('Grænsen er fjernet.');preview()}
    }
    if('moEdit' in d){
      const r=storage().rules[+d.moEdit]
      series.value=r.id;mode.value=r.mode;preview();cut.focus()
    }
  }
  preview();draw()
  window.addEventListener('qa-monitor',draw)
  return ()=>window.removeEventListener('qa-monitor',draw)
}
