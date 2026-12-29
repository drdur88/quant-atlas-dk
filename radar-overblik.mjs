import {reviewedLegacyNews} from './legacy-news-rights.mjs'
import {date,esc,line,num,read,save,signed,toggleWatch,watchlist} from './radar-common.mjs'
import {isFast} from './radar-quality.mjs'
import {ALERT_SCORE} from './radar-models.mjs'
import {supportsComparison} from './radar-sammenlign.mjs?v=748'

const key='dashboards-v1'
const panels={markets:'Markeder og favoritter',agents:'Agentanalyser',news:'Verdensnyheder'}
const starter=()=>({name:'Markeder',series:0,panels:Object.keys(panels)})
const icons={
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  tune:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  star:'m12 2 3.1 6.4 7 1-5.1 5 1.2 7L12 18l-6.2 3.4 1.2-7-5.1-5 7-1Z',
  arrow:'M4 12h16M14 6l6 6-6 6',close:'M5 5l14 14m0-14L5 19',
  cross:'M12 4v16M4 12h16'
}
const icon=name=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
const link=(href,text)=>`<a class="ob-link" href="${href}">${text} ${icon('arrow')}</a>`
const stamp=(row,t=row.time)=>date(t,row.quality.period==='intraday')
const direction=v=>v<0?'ob-down':v>0?'ob-up':''
const precision=r=>r.unit==='DKK/MWh'||r.unit==='EUR/MWh'?2:5
const delta=r=>signed(r.change,precision(r))+' '+esc(r.changeUnit)
const detail=r=>'#radar/afvigelser/'+r.id
const denseDate=(row)=>new Date(row.time).toLocaleString('da-DK',{day:'numeric',month:'short',...(row.quality.period==='intraday'?{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Copenhagen'}:{year:'numeric',timeZone:'UTC'})})

function layouts(){
  const saved=read(key,null)
  const items=Array.isArray(saved?.items)?saved.items.filter(v=>typeof v?.name==='string'&&v.name.trim()&&Array.isArray(v.panels))
    .map(v=>({name:v.name.slice(0,32),series:Number.isSafeInteger(v.series)?v.series:0,panels:v.panels.filter(k=>Object.hasOwn(panels,k))})):[]
  if(!items.length)items.push(starter())
  return {items,active:Number.isInteger(saved?.active)&&items[saved.active]?saved.active:0}
}

// Equal spacing represents observations, even across weekends and holidays.
function scale(points){
  const values=points.map(p=>p[1]),min=Math.min(...values),max=Math.max(...values)
  const y=values.map(v=>max===min?50:5+90*(max-v)/(max-min))
  return {min,max,y}
}
function plot(points,r){
  const {min,max,y}=scale(points)
  const path='M'+y.map((v,i)=>(600*i/(y.length-1)).toFixed(2)+','+v.toFixed(2)).join('L')
  return `<div class="ob-chart">
    <div class="ob-scale" aria-hidden="true">${max===min?'':`<span>${num(max,precision(r))}</span><span>${num(min,precision(r))}</span>`}</div>
    <div class="ob-curve">
      <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="ob-fade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>
        <path d="M0 5H600M0 50H600M0 95H600" fill="none" stroke="currentColor" stroke-dasharray="3 5" vector-effect="non-scaling-stroke" opacity=".25"/>
        <path d="${path}V100H0Z" fill="url(#ob-fade)"/>
        <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      </svg>
      <i data-ob-cursor></i>
      <input data-ob-graph type="range" min="0" max="${points.length-1}" value="${points.length-1}" aria-label="Vælg en måling i grafen for ${esc(r.label)}">
    </div>
  </div>
  <div class="ob-axis"><span>${stamp(r,points[0][0])}</span><span>${stamp(r)}</span></div>
  <div class="ob-read" data-ob-read></div>`
}

function bindPlot(root,points,r){
  const input=root.querySelector('[data-ob-graph]'),cursor=root.querySelector('[data-ob-cursor]')
  const {y}=scale(points)
  function show(index,initial=false){
    const [time,value]=points[index]
    cursor.style.left=(100*index/(points.length-1))+'%'
    cursor.style.setProperty('--pos',y[index]+'%')
    const text=stamp(r,time)+' · '+num(value,precision(r))+' '+r.unit
    root.querySelector('[data-ob-read]').textContent=initial?points.length+' målinger · Vælg et punkt på grafen':text
    if(index===input.valueAsNumber)input.setAttribute('aria-valuetext',text)
  }
  input.onpointermove=e=>{
    if(e.buttons||e.pointerType!=='mouse')return
    const {left,width}=input.getBoundingClientRect()
    show(Math.round(Math.min(1,Math.max(0,(e.clientX-left)/width))*(points.length-1)))
  }
  input.onpointerleave=input.oninput=input.onfocus=()=>show(input.valueAsNumber)
  show(points.length-1,true)
}

function observation(points,r){
  const last=points.slice(-6)
  const changes=last.slice(1).map(([time,v],i)=>({time,change:v-last[i][1]}))
  const largest=changes.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))[0]
  if(!largest.change)return 'De sidste fem ændringer var alle nul.'
  const move=largest.change>0?'steg':'faldt'
  return `Den ${stamp(r,largest.time)} ${move} værdien med ${num(Math.abs(largest.change),precision(r))} ${esc(r.changeUnit)}. Det var det største af de fem seneste udsving.`
}

function spotlight(r,points,level,automatic){
  const label=automatic?'Højeste score'+(isFast(r)?' · Time og dag':''):'Valgt serie'
  const followed=watchlist().includes(r.id)
  const score=num(r.score,1)+' / 100'
  const info=level==='quant'?`z = ${signed(r.z,3)} · ${esc(r.scaleMethod)} · ${r.referenceCount} referenceændringer · Grænse ${ALERT_SCORE}`:
    level==='analyst'?`Medianændring ${signed(r.median,5)} ${esc(r.changeUnit)} · ${r.referenceCount} referenceændringer`:
    observation(points,r)
  return `<div class="ob-row"><span class="ob-tag">${label}</span>
    ${automatic?link('#radar/afvigelser','Alle serier'):'<button type="button" class="ob-link" data-ob-auto>Vis største afvigelse</button>'}</div>
    <div class="ob-title"><h2>${esc(r.label)}</h2><button class="ob-star" type="button" data-ob-current aria-pressed="${followed}" aria-label="Følg ${esc(r.label)}" title="${followed?'Fjern fra favoritter':'Føj til favoritter'}">${icon('star')}</button></div>
    <div class="ob-value"><strong>${num(r.value,precision(r))} <small>${esc(r.unit)}</small></strong><span class="${direction(r.change)}">${delta(r)} <small>fra forrige måling</small></span></div>
    ${plot(points,r)}
    <div class="ob-info"><span title="Afvigelsesscore">Afvigelse ${score}</span><p>${info}</p></div>
    <div class="ob-row ob-footer">${link(detail(r),'Forklar scoren')}${supportsComparison(r.id)?link('#radar/sammenlign/'+r.id,'Sammenlign'):link('#radar/sammenlign','Sammenlign markeder')}</div>`
}

function newsCard(news){
  const items=reviewedLegacyNews(news).items.filter(n=>n?.title&&/^https:\/\//i.test(n.url)).slice(0,3)
  return `<section class="ob-box ob-news">
    <div class="ob-row"><h2>Energinyt · EIA</h2>${link('#marked/nyheder','Se alle')}</div>
    <p>Kun gennemgået EIA-energiudvalg. Se det flersprogede nyhedsoverblik for andre perspektiver.</p>
    ${items.map(n=>`<a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">
      <small>${esc(n.source)} · ${date(n.time,true)}</small>
      <span>${esc(n.title)} <span aria-hidden="true">↗</span></span></a>`).join('')||'<p>Ingen tilgængelige overskrifter i udtrækket.</p>'}
  </section>`
}

function agentsCard(report,maintenance,level){
  const studies=report?.version===1&&Array.isArray(report.studies)?report.studies.filter(s=>s?.review&&Number.isFinite(s.gain)&&Array.isArray(s.test)):[]
  const better=studies.filter(s=>s.gain>0).length
  const passed=studies.filter(s=>s.review?.verdict==='Robust i historisk test').length
  const count=studies.reduce((n,s)=>n+(s.test?.length||0),0)
  const health=Number.isInteger(maintenance?.ok)&&Number.isInteger(maintenance.total)
  return `<section class="ob-box ob-agents">
    <div class="ob-row"><h2>Agentanalyser</h2>${link('#radar/agenter','Alle agenter')}</div>
    ${studies.length?`<small>Historisk test · ${date(report.at,true)}</small>
      <a class="ob-result" href="#radar/analyser">${passed} af ${studies.length} modeller bestod alle tjek</a>
      <p>${better} af ${studies.length} modeller ramte prisudsving bedre end den historiske median. ${passed<better?'En lavere fejl kan skyldes tilfældigheder.':''}</p>
      ${level==='analyst'||level==='quant'?'<p>'+num(count)+' prognoser'+(level==='quant'?' · Holm-korrigeret p ≤ 0,05 og tre følsomhedstjek':'')+'</p>':''}`:
      '<p>Der er ingen tilgængelige modeltest i dette udtræk.</p>'}
    ${link('#radar/analyser','Se analyserne')}
    <div class="ob-row ob-footer">
      ${health?`<span><b>${maintenance.ok} af ${maintenance.total}</b> kilder i orden${maintenance.at!==report?.at?' · '+date(maintenance.at,true):''}</span>`:'<span>Kildestatus mangler</span>'}
      ${link('#marked/kildestatus','Se kilder')}</div>
  </section>`
}

const marketIds=[15,92,11,14,50,23]
const starButton=(r,watched)=>`<button type="button" class="ob-star" data-ob-star="${r.id}" aria-pressed="${watched.includes(r.id)}" aria-label="Favorit · ${esc(r.label)} · ${esc(r.unit)}" title="${watched.includes(r.id)?'Fjern fra favoritter':'Føj til favoritter'}">${icon('star')}</button>`
function markets(rows,feeds,mode,watched,current){
  const selected=mode==='favorites'
  const ids=selected?watched:marketIds
  const cards=ids.map(id=>{
    const r=rows.get(id)
    if(!r?.quality.ready){
      const missing={id,label:feeds.get(id)?.label||'Serie '+id,unit:feeds.get(id)?.unit||''}
      return `<div class="ob-market">${starButton(missing,watched)}<a href="#marked/kildestatus/${id}">${esc(missing.label)} · ${esc(r?.quality.state||'Mangler målinger')} ↗</a></div>`
    }
    return `<div class="ob-market">
      ${starButton(r,watched)}
      <button type="button" data-ob-pick="${id}" aria-pressed="${r===current}" title="Vis ${esc(r.label)} i grafen">
        <span>${esc(r.label)}<small>${denseDate(r)}</small></span>
        ${line(feeds.get(id).points)}
        <span>${num(r.value,precision(r))} ${esc(r.unit)}<small class="${direction(r.change)}">${delta(r)}</small></span>
      </button></div>`
  }).join('')
  return `<section class="ob-box ob-markets">
    <div class="ob-tabs" role="group" aria-label="Vælg markedsliste">
      <button type="button" data-ob-mode="markets" aria-pressed="${!selected}">Markeder</button>
      <button type="button" data-ob-mode="favorites" aria-pressed="${selected}">Favoritter <span>${watched.length}</span></button>
      <button type="button" data-ob-add aria-label="Tilføj favoritter" title="Tilføj favoritter">${icon('cross')}</button>
    </div>
    <div class="ob-list">${cards||'<p>Tryk på stjernen ved en serie for at følge den her og i Morgenblik.</p><button class="ob-link" data-ob-add>Vælg favoritter</button>'}</div>
    <div class="ob-row ob-footer"><small>Ændring siden forrige måling</small>${link('#radar','Morgenblik')}</div>
  </section>`
}

export function mount(root,{signals=[],status,world,research,maintenance,level}){
  const feeds=new Map((status?.feeds||[]).map(r=>[r.id,r]))
  const rows=new Map(signals.map(r=>[r.id,r]))
  const usable=signals.filter(r=>r.quality.ready&&Number.isSafeInteger(r.id))
  const top=usable.find(isFast)||usable[0]
  const choices=usable.slice().sort((a,b)=>a.label.localeCompare(b.label,'da'))
  const state=layouts(),layout=()=>state.items[state.active]
  const find=s=>root.querySelector(s)
  let mode=watchlist().length?'favorites':'markets',chosen
  root.classList.add('ob-dashboard')
  function draw(){
    const prefs=layout(),fixed=rows.get(chosen??prefs.series),r=fixed?.quality.ready?fixed:top
    const points=r?feeds.get(r.id).points.slice(-60):[]
    const show=k=>prefs.panels.includes(k)
    const focus=r?spotlight(r,points,level,!fixed?.quality.ready):'<h2>Målinger mangler</h2><p>Ingen serier kan vises i det aktuelle udtræk.</p>'+link('#marked/kildestatus','Tjek kilder')
    root.innerHTML=`<div class="ob-row ob-toolbar"><h1>Mit overblik</h1>
      <div class="ob-tools">
        <a href="#marked">${icon('globe')} Globus</a>
        <select data-ob-layout aria-label="Vælg dashboard">
          ${state.items.map((v,i)=>`<option value="${i}" ${i===state.active?'selected':''}>${esc(v.name)}</option>`).join('')}
          <option value="new">+ Nyt dashboard</option>
        </select>
        <button type="button" data-ob-edit>${icon('tune')} Tilpas</button>
      </div></div>
      <div class="ob-grid">
        <section class="ob-box ob-focus">
          ${chosen===undefined&&prefs.series&&!fixed?.quality.ready?'<p role="status">Den valgte serie mangler brugbare data.</p>':''}
          ${focus}
        </section>
        ${show('markets')?markets(rows,feeds,mode,watchlist(),r):''}
      </div>
      <div class="ob-grid">
        ${show('agents')?agentsCard(research,maintenance,level):''}
        ${show('news')?newsCard(world?.news):''}
      </div>
      <dialog aria-labelledby="ob-title"></dialog>`
    if(r){
      bindPlot(root,points,r)
      find('[data-ob-current]').onclick=()=>{if(toggleWatch(r.id))redraw('[data-ob-current]')}
    }
    find('[data-ob-layout]').onchange=e=>{
      if(e.target.value==='new'){e.target.value=state.active;edit(true);return}
      state.active=+e.target.value
      update('[data-ob-layout]')
    }
    find('[data-ob-edit]').onclick=()=>edit(false)
    const table=find('.ob-markets')
    if(table)table.onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      const {obMode,obPick,obStar}=button.dataset
      if(obMode){mode=obMode;redraw('[data-ob-mode="'+mode+'"]')}
      if(obPick){
        chosen=+obPick
        redraw('[data-ob-pick="'+obPick+'"]')
        const chart=find('.ob-focus')
        if(chart.getBoundingClientRect().top<0)chart.scrollIntoView({block:'start'})
      }
      if(obStar&&toggleWatch(+obStar))redraw('[data-ob-star="'+obStar+'"]')
      if(button.hasAttribute('data-ob-add'))favorites()
    }
    const auto=find('[data-ob-auto]')
    if(auto)auto.onclick=()=>{chosen=0;redraw('.ob-focus a')}
  }
  function redraw(selector){
    const before=find('.ob-list')?.scrollTop||0
    draw()
    if(find('.ob-list'))find('.ob-list').scrollTop=before
    const target=find(selector)||find('[data-ob-mode="favorites"]')
    target?.focus({preventScroll:true})
  }
  function update(selector){
    save(key,state)
    chosen=undefined
    redraw(selector)
  }
  function dialog(title,content){
    const box=find('dialog')
    box.innerHTML=`<div class="ob-row"><h2 id="ob-title">${title}</h2><button type="button" data-ob-close aria-label="Luk">${icon('close')}</button></div>${content}`
    find('[data-ob-close]').onclick=()=>box.close()
    box.showModal()
    return box
  }
  function favorites(){
    const box=dialog('Vælg favoritter',`<p>Listen bruges også i Morgenblik og Afvigelser.</p>
      <input autofocus data-ob-search type="search" aria-label="Søg i serier" placeholder="Søg efter serie eller enhed">
      <div class="ob-matches"></div>
      <button type="button" class="rd-btn primary" data-ob-finish>Færdig</button>`)
    const input=find('[data-ob-search]'),matches=find('.ob-matches')
    function list(){
      const followed=watchlist(),query=input.value.trim().toLocaleLowerCase('da')
      matches.innerHTML=choices.filter(r=>(r.label+' '+r.unit).toLocaleLowerCase('da').includes(query))
        .map(r=>`<button data-ob-fav="${r.id}" aria-pressed="${followed.includes(r.id)}">${icon('star')} ${esc(r.label)} · ${esc(r.unit)}</button>`).join('')||'<p>Ingen serier fundet.</p>'
    }
    input.oninput=list
    matches.onclick=e=>{
      const id=e.target.closest('button')?.dataset.obFav
      if(id&&toggleWatch(+id)){list();find('[data-ob-fav="'+id+'"]').focus({preventScroll:true})}
    }
    find('[data-ob-finish]').onclick=()=>box.close()
    box.onclose=()=>{if(root.isConnected){mode='favorites';redraw('[data-ob-mode="favorites"]')}}
    list()
  }
  function edit(create){
    const prefs=layout()
    const box=dialog(create?'Nyt dashboard':'Tilpas dashboard',`<p>Dine dashboards og favoritter bliver gemt i denne browser.</p>
      <form class="ob-form">
        <label>Navn<input data-ob-name required autofocus maxlength="32" value="${create?'':esc(prefs.name)}" placeholder="Fx Energi"></label>
        <label>Vis først i grafen<select data-ob-series><option value="0">Største afvigelse · Time og dag</option>
          ${prefs.series&&!rows.get(prefs.series)?.quality.ready?`<option value="${prefs.series}" selected>Serie ${prefs.series} · Mangler data</option>`:''}
          ${choices.map(r=>`<option value="${r.id}" ${r.id===prefs.series?'selected':''}>${esc(r.label)} · ${esc(r.unit)}</option>`).join('')}</select></label>
        <fieldset><legend>Vis også</legend>${Object.entries(panels).map(([k,v])=>`<label><input type="checkbox" data-ob-panel="${k}" value="${k}" ${prefs.panels.includes(k)?'checked':''}>${v}</label>`).join('')}</fieldset>
        <div class="ob-row">
          ${create?'':state.items.length>1?'<button type="button" class="ob-remove" data-ob-delete>Slet dashboard</button>':'<button type="button" class="ob-link" data-ob-new>Nyt dashboard</button>'}
          <button type="submit" class="rd-btn primary" data-ob-save>Gem dashboard</button></div>
      </form>`)
    const name=find('[data-ob-name]')
    name.oninput=()=>name.setCustomValidity('')
    find('.ob-form').onsubmit=e=>{
      e.preventDefault()
      const title=name.value.trim()
      if(!title||state.items.some((p,i)=>(create||i!==state.active)&&p.name.toLocaleLowerCase('da')===title.toLocaleLowerCase('da'))){
        name.setCustomValidity(title?'Du har allerede et dashboard med det navn.':'Skriv et navn.')
        name.reportValidity()
        return
      }
      if(create)state.active=state.items.length
      state.items[state.active]={name:title,series:+find('[data-ob-series]').value,panels:[...root.querySelectorAll('[data-ob-panel]:checked')].map(c=>c.value)}
      box.close()
      update('[data-ob-layout]')
    }
    const remove=find('[data-ob-delete]'),add=find('[data-ob-new]')
    if(remove)remove.onclick=()=>{
      if(!remove.dataset.confirm){remove.dataset.confirm='true';remove.textContent='Bekræft sletning';return}
      state.items.splice(state.active,1)
      state.active=0
      box.close()
      update('[data-ob-layout]')
    }
    if(add)add.onclick=()=>{box.close();edit(true)}
  }
  draw()
}
