// The dock is another presentation of Markedsblik. The existing loaders,
// holds, source dialog, five shortcuts and Radar watchlist remain authoritative.
import {date,esc,read,save,toggleWatch,watchlist} from './radar-common.mjs'
import {snapshotWarning} from './radar-quality.mjs'
import {inspectSeries,peersFor,chartWindow,changeFrom} from './terminal-model.mjs?v=810'
import {plotChart} from './terminal-chart.mjs?v=810'

const icon=path=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const split=icon('M4 4H20Q21 4 21 5V19Q21 20 20 20H4Q3 20 3 19V5Q3 4 4 4ZM14 4V20')
const edit=icon('m4 15 12-12 5 5-12 12-6 1zM14 5l5 5')
const star=icon('m12 2.5 3 6.2 6.9 1-5 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-5-4.8 6.9-1z')
const expand=icon('M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5')
const cross=icon('m6 6 12 12M6 18 18 6')
const refresh=icon('M20 5v6h-6M20 11a8 8 0 1 0-2 7')
const forward=icon('M4 12h16m-6-6 6 6-6 6')
const format=new Intl.NumberFormat('da-DK',{maximumSignificantDigits:7})
const deltaFmt=new Intl.NumberFormat('da-DK',{maximumFractionDigits:2,signDisplay:'exceptZero'})
const dmy=new Intl.DateTimeFormat('da-DK',{day:'numeric',month:'short',timeZone:'UTC'})
const clock=new Intl.DateTimeFormat('da-DK',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Copenhagen'})
const slowDate=new Intl.DateTimeFormat('da-DK',{month:'short',year:'numeric',timeZone:'UTC'})
const dateOnly=s=>s.step>=86400000&&s.points.every(p=>p[0]%86400000===0)
const short=new Map([[11,'WTI'],[13,'DK · Forbrugerpriser'],[23,'Elspot DK1'],[30,'USA · OECD-indikator'],
  [36,'BNP-skøn · GDPNow'],[46,'Guld · nettokontrakter'],[70,'DK1 · EUR'],[74,'Guldpris'],[78,'Geopolitisk risiko'],
  [84,'Vindprognose · Kbh.'],[85,'Temperatur · Kbh.'],[88,'Temperaturprognose · Kbh.'],[94,'BTC-PERP']])
function stamp(series,t){
  if(!dateOnly(series))return clock.format(t).replace(',','')
  return (series.step>=26*86400000?slowDate:dmy).format(t)
}
function delta(series,previous,value){
  const diff=changeFrom(previous,value,series.feed.unit)
  if(!diff)return '–'
  const {value:n,unit}=diff
  const label=n!==0&&Math.abs(n)<.005?(n>0?'+<0,01':'−<0,01'):deltaFmt.format(n)
  return `<em class="${n>0?'term-up':n<0?'term-down':''}">${label} ${esc(unit==='pct.point'?'pp':unit)}</em>`
}
function spark(points){
  const slice=points.slice(-30)
  const values=slice.map(p=>p[1]),lo=Math.min(...values),hi=Math.max(...values)
  const first=slice[0][0],span=slice.at(-1)[0]-first
  const d=slice.map(([t,v])=>[(1+62*(t-first)/span).toFixed(1),lo===hi?12:(21-18*(v-lo)/(hi-lo)).toFixed(1)]).join('L')
  return `<svg class="term-trace" viewBox="0 0 64 24" aria-hidden="true"><path d="M${d}" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linejoin="round"/></svg>`
}
export function mountTerminal(panel,{labels,redraw,source}){
  const toggle=document.createElement('button')
  toggle.id='termToggle'
  toggle.type='button'
  toggle.innerHTML=split+'<span>Terminal</span>'
  toggle.setAttribute('aria-controls',panel.id)
  document.querySelector('.qa-top .qa-saved').before(toggle)
  const focus=document.createElement('dialog')
  focus.id='termFocus'
  focus.setAttribute('aria-labelledby','termTitle')
  document.body.append(focus)
  const study=document.createElement('section')
  study.className='term-study'
  study.setAttribute('aria-labelledby','termTitle')
  const pref=read('terminal-v1',{})
  let open=pref.open!==false,count=[0,10,30].includes(pref.count)?pref.count:30
  let selected=pref.id,peerId=pref.peer,following=false,cleanup,warning=''
  const remember=()=>save('terminal-v1',{open,id:selected,peer:peerId,count})
  const name=s=>short.get(s.id)||labels.get(s.id)||s.feed?.label||data[s.id]?.[0]||'Ukendt'
  const inspect=id=>inspectSeries(feedBy(id)||{id,points:[]},window.radarStatus)
  const jump=id=>{if(focus.open)focus.close();source(id)}
  const activate=()=>panel.classList.contains('qa-terminal')
  toggle.onclick=()=>{open=!open;remember();redraw()}
  function expandChart(){
    focus.append(study)
    focus.showModal()
    setExpand()
    study.querySelector('#termExpand').focus()
  }
  function setExpand(){
    const b=study.querySelector('#termExpand')
    if(!b)return
    b.innerHTML=focus.open?cross:expand
    b.title=focus.open?'Luk stort diagram':'Forstør diagram'
    b.setAttribute('aria-label',b.title)
  }
  focus.addEventListener('close',()=>{
    if(!focus.contains(study))return
    if(activate()){
      panel.querySelector('.term-slot')?.append(study)
      setExpand()
      if(!document.querySelector('dialog[open]'))study.querySelector('#termExpand')?.focus({preventScroll:true})
    }else study.remove()
  })
  focus.addEventListener('click',event=>{if(event.target===focus)focus.close()})
  function row(id){
    const s=inspect(id),label=name(s),last=s.points.at(-1)
    const formatted=last?format.format(last[1]):'–'
    const title=last?[s.feed.label,formatted+' '+s.feed.unit,observation(s.feed,last[0]),'Fra forrige måling · kurve for op til 30 målinger'].join(' · '):label+' · '+s.reason
    const time=last?stamp(s,last[0]):s.reason
    return `<button type="button" class="pulseItem" data-metric="${id}" title="${esc(title)}" aria-pressed="${selected===id}">
      <span>${esc(label)}<small>${esc(time)}</small></span>
      ${last?spark(s.points):'<i></i>'}
      <b>${formatted}<small>${esc(s.feed.unit)}</small></b>
      ${last?delta(s,s.points.at(-2)[1],last[1]):'<em>–</em>'}</button>`
  }

  function paintStudy(){
    cleanup?.()
    cleanup=null
    if(selected==null){study.replaceChildren();return}
    const s=inspect(selected)
    if(!s.ready){
      // Only a valid, dated series marked stale gets a last-observation
      // explanation. A successful fetch alone cannot make its price current.
      const stale=s.reason==='Forældet'&&s.feed.points.length
      let note=''
      if(stale){
        const last=s.feed.points.at(-1)[0],limit=s.feed.maxAge
        const days=Number.isSafeInteger(limit)&&limit>0&&window.radarStatus.now-last>limit*86400000
        const fetched=s.feed.success
        note=`<p>Seneste observation · <time datetime="${new Date(last).toISOString()}">${esc(observation(s.feed,last))}</time></p>
        ${Number.isSafeInteger(fetched)&&fetched>0&&fetched<=window.radarStatus.now?`<p>Senest hentet · ${esc(date(fetched,true))} DK</p>`:''}
        <p>${days?`Målingen er ældre end ${limit} ${limit===1?'dag':'dage'}.`:'Kildens opdatering er forsinket.'} Graf og ændring vises igen, når der igen er aktuelle data.</p>`
      }
      study.innerHTML=`<div class="term-head"><h3 id="termTitle">${esc(name(s))}</h3></div>
        <div class="term-state" role="status"><strong>${esc(s.reason)}</strong>${note}</div>
        <div class="term-actions"><a href="#marked/kildestatus/${s.id}">Se kildestatus ${forward}</a></div>`
      return
    }
    const candidates=peersFor(s,feedRows,window.radarStatus)
    const peer=candidates.find(p=>p.id===peerId)
    const lost=peerId!=null&&!peer
    const view=chartWindow(s,peer,count)
    const pair=peer?[s,peer]:[s],{rows,indexed}=view
    const tracked=watchlist().includes(s.id)
    const title=name(s),label=s.feed.kind==='close'?'Timeluk':s.frequency
    const unit=indexed?'Indeks · start 100':s.feed.unit
    const description=indexed?'Indeks 100 ved første fælles måling. Værdierne under grafen er i oprindelige enheder.':measurementKind(s.feed)
    const withTime=!dateOnly(s)
    const formatDate=t=>date(t,withTime)+(withTime?' DK':'')
    const eligible=window.labEligible?.(s.feed)
    const links=peer?`<a href="#radar/sammenlign/${s.id}/${peer.id}/rel/${rows[0][0]}/${rows.at(-1)[0]}">Analysér par ${forward}</a>`
      :eligible?`<a href="#lab/${s.id}">Quant Lab ${forward}</a>`:`<a href="#marked/kildestatus/${s.id}">Kildestatus ${forward}</a>`
    study.innerHTML=`
      <div class="term-head">
        <h3 id="termTitle" title="${esc(s.feed.label)}">${esc(title)}</h3>
        <button id="termWatch" type="button" aria-pressed="${tracked}" aria-label="Følg ${esc(title)}" title="${tracked?'Fjern fra fulgte serier':'Følg i Radar'}">${star}</button>
        <button type="button" id="termExpand"></button>
      </div>
      ${warning?`<p class="term-warning">${esc(warning)}</p>`:''}
      <div class="term-filters">
        <span title="${esc(description)}">${esc(unit)} · ${esc(label)}</span>
        <div role="group" aria-label="Antal målinger">${[10,30,0].map(n=>`<button type="button" data-window="${n}" aria-pressed="${count===n}" title="${n?'Op til '+n+' målinger':'Hele serien'}">${n||'Alle'}</button>`).join('')}</div>
      </div>
      ${candidates.length?`<select id="termPeer" aria-label="Sammenlign med en anden serie"><option value="">+ Sammenlign med …</option>${candidates.map(p=>`<option value="${p.id}" ${p===peer?'selected':''}>↔ ${esc(name(p))} · ${esc(p.feed.unit)}</option>`).join('')}</select>`:''}
      ${lost?'<p role="status">Det valgte par mangler fælles observationer. Viser kun hovedserien.</p>':''}
      <div id="termChart"></div>
      ${indexed?'<p class="term-note">Fælles datoer kan have forskellige måletider.</p>':''}
      <div class="term-stats">${pair.map((item,k)=>{
        const vals=rows.map(r=>r[k+1])
        return `<div><b>${esc(name(item))} · ${esc(item.feed.unit)}</b><span>Lav ${format.format(Math.min(...vals))}</span><span>Høj ${format.format(Math.max(...vals))}</span><span>Ændring ${delta(item,vals[0],vals.at(-1))}</span></div>`
      }).join('')}<p>${rows.length} målinger · ${esc(formatDate(rows[0][0]))} – ${esc(formatDate(rows.at(-1)[0]))} · ${esc(description)}</p></div>
      <div class="term-actions">${pair.map((item,k)=>`<button type="button" data-term-source="${item.id}" ${k?'':'id="termSource"'} title="Kilde, historik og eksport for ${esc(name(item))}">${indexed?(k?'Kilde B':'Kilde A'):'Kilde og data'}</button>`).join('')}${links}</div>`
    setExpand()
    cleanup=plotChart(study.querySelector('#termChart'),{...view,labels:pair.map(name),units:pair.map(p=>p.feed.unit),formatDate})
  }
  function changeStudy(target){
    remember()
    paintStudy()
    revealSelection()
    study.querySelector(target)?.focus({preventScroll:true})
  }
  function revealSelection(){
    const scroller=panel.querySelector('.term-rows')
    const current=scroller?.querySelector('[aria-pressed=true]')
    if(!current)return
    const bottom=current.offsetTop+current.offsetHeight
    if(bottom>scroller.clientHeight+scroller.scrollTop)scroller.scrollTop=bottom-scroller.clientHeight
    if(current.offsetTop<scroller.scrollTop)scroller.scrollTop=current.offsetTop
  }
  study.addEventListener('change',e=>{
    if(e.target.id!=='termPeer')return
    peerId=e.target.value?Number(e.target.value):null
    changeStudy('#termPeer')
  })
  study.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.id==='termExpand'){if(focus.open)focus.close();else expandChart()}
    if(button.dataset.termSource)jump(Number(button.dataset.termSource))
    if(button.dataset.window){
      count=Number(button.dataset.window)
      changeStudy('[data-window="'+count+'"]')
    }
    if(button.id==='termWatch'&&toggleWatch(selected)){
      const local=document.querySelector('[data-gc-watch="'+selected+'"]')
      if(local){
        const followed=watchlist().includes(selected)
        local.setAttribute('aria-pressed',String(followed))
        local.textContent=followed?'★':'☆'
      }
      redraw()
    }
  })
  panel.addEventListener('click',e=>{
    if(!activate())return
    const b=e.target.closest('button')
    if(!b)return
    if(b.id==='termReload')window.refreshPulse()
    if(b.dataset.list){
      following=b.dataset.list==='watch'
      redraw()
    }
    if(b.dataset.metric){
      selected=Number(b.dataset.metric);peerId=null
      remember()
      for(const row of panel.querySelectorAll('[data-metric]'))row.setAttribute('aria-pressed',String(row===b))
      paintStudy()
      revealSelection()
    }
  })
  document.addEventListener('click',e=>{if(activate()&&e.target.closest('[data-gc-watch]'))redraw()})
  window.addEventListener('storage',e=>{if(activate()&&(!e.key||e.key==='qa-radar-watch'))redraw()})

  function render({enabled,ids,problem,snapshot}){
    toggle.hidden=!enabled
    toggle.setAttribute('aria-pressed',String(open))
    toggle.title=open?'Skjul terminal':'Vis terminal'
    const active=enabled&&open
    panel.classList.toggle('qa-terminal',active)
    if(!active){
      if(focus.open)focus.close()
      cleanup?.();cleanup=null
      return false
    }
    if(!feedRows.length)return false
    const watches=[...new Set(watchlist().filter(id=>feedBy(id)))]
    const list=following?watches:ids
    const previous=document.activeElement
    const restore=panel.contains(previous)||study.contains(previous)
    const previousList=panel.querySelector('.term-rows')?.scrollTop||0
    if(!list.includes(selected)){selected=list[0];peerId=null}
    if(focus.open&&!inspect(selected).ready)focus.close()
    warning=problem?'Opdatering mislykkedes. Viser gemte data.':snapshotWarning(snapshot)
    panel.innerHTML=`<div class="term-heading">
      <div role="group" aria-label="Vis serier">
        <button type="button" data-list="main" aria-pressed="${!following}">Markedsblik</button>
        <button type="button" data-list="watch" aria-pressed="${following}">Følger <span>${watches.length}</span></button>
      </div>
      <button type="button" id="pulseEdit" aria-label="Tilpas målinger" title="Tilpas Markedsblik">${edit}</button>
    </div>
    ${list.length?`<div class="term-columns" aria-hidden="true"><span>Serie</span><span>Kurve</span><span>Seneste</span><span>Ændr.</span></div>
    <div class="term-rows" role="group" aria-label="Ændring fra forrige måling. Klokkeslæt i dansk tid.">${list.map(row).join('')}</div>`:
    '<div class="term-empty">Brug stjernen i Markedsblik eller følg en serie fra et land på kortet. Listen gemmes i denne browser.</div>'}
    <div class="term-slot"></div>
    <div class="term-footer"><span>Udtræk · ${esc(date(snapshot,true))} DK</span>
      <button type="button" id="termReload" title="Genindlæs seneste udtræk" aria-label="Genindlæs seneste udtræk">${refresh}</button>
    </div>${warning?`<p class="term-warning" role="status">${esc(warning)}</p>`:''}`
    if(!focus.open)panel.querySelector('.term-slot').append(study)
    paintStudy()
    if(list.length)panel.querySelector('.term-rows').scrollTop=previousList
    revealSelection()
    if(restore){
      const target=previous.id?document.getElementById(previous.id):previous.dataset.list?panel.querySelector('[data-list][aria-pressed=true]'):
        previous.dataset.metric?panel.querySelector('[data-metric][aria-pressed=true]'):study.querySelector('input[type=range]')
      ;(target||panel.querySelector('[data-list][aria-pressed=true]')).focus({preventScroll:true})
    }
    return true
  }
  return {render}
}
