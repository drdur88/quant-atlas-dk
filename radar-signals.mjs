import {date,esc,num,signed,score,line,toggleWatch,watchlist} from './radar-common.mjs'
import {explainFeed,ALERT_SCORE} from './radar-models.mjs'
import {regionFor} from './radar-data.mjs'

import {qualityOf,elapsed,isFast} from './radar-quality.mjs'

const bar=(label,value,info)=>`<div class="rd-bar"><b>${esc(label)}</b><span>${num(value,1)}</span><i><em style="width:${Math.max(0,Math.min(100,value))}%"></em></i><small>${esc(info)}</small></div>`
const heading=(label,link='<a href="#radar/afvigelser">← Alle serier</a>')=>`<div class="rd-head rd-breadcrumb">${link} <span>${esc(label)}</span></div>`
function list(root,{status,signals}){
  let mode='all',group='all'
  const feeds=new Map(status.feeds.map(x=>[x.id,x]))
  const used=new Set(signals.map(f=>f.id))
  const excluded=status.feeds.filter(f=>!used.has(f.id))
  root.innerHTML=`<div class="rd-intro"><div><h2>Afvigelser</h2><p>${signals.filter(r=>r.flag&&r.quality.ready).length} aktive markeringer · ${signals.length} serier vurderet · ${excluded.length} uden tilstrækkelige data</p></div><a class="rd-btn" href="#marked/afvigelser">Se på globussen →</a></div>
    <div class="rd-block"><div class="rd-filters"><input type="search" placeholder="Søg efter serie eller enhed" aria-label="Søg efter serie eller enhed">
    <select aria-label="Målefrekvens" data-frequency><option value="all">Alle intervaller</option><option value="fast">Time og dag</option><option value="slow">Uge og længere</option><option value="excluded">Kildetjek påkrævet</option></select>
    <div class="rd-actions"><button data-mode="all" aria-pressed="true">Alle</button><button data-mode="hot" aria-pressed="false">${ALERT_SCORE}+ point</button><button data-mode="mine" aria-pressed="false">Følger</button></div></div>
    <p class="rd-meta">Markér de serier, der skal med i Morgenblik. Uden valg vises hele markedet. Scoren går fra 0 til 100 og måler, hvor atypiske de seneste fem ændringer er for serien.</p>
    <div class="rd-sub" role="status"></div><div class="rd-list"></div></div>
    ${excluded.length?`<details class="rd-changes"><summary>Serier uden score · ${excluded.length}</summary><p>Der kræves mindst 25 gyldige, forskellige tidspunkter.</p>${excluded.map(f=>'<a href="#marked/kildestatus/'+f.id+'">'+esc(f.label||'Kilde '+f.id)+' · '+f.points.length+' observationer →</a>').join('')}</details>`:''}`
  const filter=root.querySelector('input'),container=root.querySelector('.rd-list')
  function draw(){
    const watched=watchlist()
    const rows=signals.filter(r=>group==='all'||(group==='excluded'?!r.quality.ready:r.quality.ready&&isFast(r)===(group==='fast'))).filter(r=>(mode==='all'||(mode==='hot'?r.flag&&r.quality.ready:watched.includes(r.id)))&&(r.label+' '+r.unit).toLocaleLowerCase('da').includes(filter.value.trim().toLocaleLowerCase('da')))
    root.querySelector('.rd-sub').textContent=rows.length+' vist · '+watched.length+' i din liste'
    container.innerHTML=rows.map(r=>`<div class="rd-item"><a href="#radar/afvigelser/${r.id}">${score(r)}
      <span>${esc(r.label)}<small>${r.quality.frequency} · ${date(r.time,r.quality.period==='intraday')} · ${!r.quality.ready?r.quality.state+' · ':''}${signed(r.change,4)} ${esc(r.changeUnit)}</small></span>
      ${line(feeds.get(r.id).points)}<b>${num(r.value,4)} <small>${esc(r.unit)}</small></b></a><button aria-pressed="${watched.includes(r.id)}" data-watch="${r.id}" aria-label="Følg ${esc(r.label)}">${watched.includes(r.id)?'Følger':'Følg'}</button></div>`).join('')||'<p class="rd-empty">Ingen serier i dette udvalg. Vælg Alle for at finde flere.</p>'
  }
  root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.mode
    root.querySelectorAll('[data-mode]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
    draw()
  })
  container.onclick=e=>{
    const button=e.target.closest('[data-watch]')
    if(button&&toggleWatch(+button.dataset.watch)){
      draw()
      const next=container.querySelector('[data-watch="'+button.dataset.watch+'"]')
      ;(next||root.querySelector('[data-mode="mine"]')).focus({preventScroll:true})
    }
  }
  root.querySelector('[data-frequency]').onchange=e=>{group=e.target.value;draw()}
  filter.oninput=draw
  draw()
}
export function mount(root,ctx){
  if(!ctx.parts[0])return list(root,ctx)
  const id=Number(ctx.parts[0]),feed=ctx.status.feeds.find(r=>r.id===id)
  const r=feed&&explainFeed(feed)
  if(!r){
    root.innerHTML=heading('Datadækning')+'<div class="rd-empty">Denne serie har ikke tilstrækkelig historik til en score. <a href="#marked/kildestatus">Tjek kildestatus →</a></div>'
    return
  }
  const quality=qualityOf(feed,ctx.status)
  const watched=watchlist().includes(id),region=regionFor(id)
  const points=feed.points.slice(-70),cf=r.counterfactual,c=r.comparison
  const main=r.contributions.slice().sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))[0]
  root.innerHTML=heading('Afvigelser · '+date(r.time))+
    `<div class="rd-intro"><div><h2>${esc(r.label)}</h2><p>${quality.ready?'':quality.state+' · '}${r.referenceCount} referenceændringer · ${r.flag?'Markeret ved '+ALERT_SCORE+' point':'Under grænsen på '+ALERT_SCORE+' point'}</p></div>
    <div class="rd-actions"><button class="rd-btn" aria-pressed="${watched}" data-watch>${watched?'Følger':'Følg serie'}</button><button class="rd-btn" data-note>Notér</button><a class="rd-btn primary" href="#radar/test/${id}/shock">Test en hypotese →</a></div></div>
    <div class="rd-source"><a href="#marked/kildestatus/${id}">${quality.frequency} · ${elapsed(quality.age)} ved udtræk · ${quality.availability} →</a>
      <div class="rd-actions"><a href="#radar/overvaagning/${id}">Opret alarm</a><a href="#radar/arena/${id}">Sammenlign modeller →</a></div>
    </div>
    <div class="rd-grid">
    <section class="rd-feature"><div class="rd-cap">Seneste observation <span>${num(r.score,1)} / 100</span></div>
    <div class="rd-quote">${num(r.value,5)} <small>${esc(r.unit)}</small></div>
    <div class="rd-move">${signed(r.change,5)} ${esc(r.changeUnit)} · Medianændring ${signed(r.median,5)}</div>
    ${line(points,true)}<div class="rd-times"><span>${date(points[0][0])}</span><span>${date(r.time,quality.period==='intraday')}</span></div>
    <a class="rd-go" href="#radar/replay/${id}">Genspil historikken <span>→</span></a></section>
    <section class="rd-block"><h3>Hvorfor denne score?</h3>
    <p class="rd-level" data-level-hint="explorer">En høj score betyder, at de sidste fem ændringer skiller sig ud fra seriens normale udsving. Den viser hverken den fremtidige retning eller sandsynligheden for et kursfald.</p>
    <p class="rd-level" data-level-hint="analyst">Seneste ændring ${signed(r.change,5)} ${esc(r.changeUnit)} · Median ${signed(r.median,5)} · ${r.referenceCount} referenceændringer.</p>
    <p class="rd-level" data-level-hint="quant">z = (ændring − median) / skala = ${signed(r.z,3)}. Skalaen er ${num(r.scale,7)} (${esc(r.scaleMethod)}). Scoren kombinerer de fire modeller nedenfor.</p>
    <p>${Math.abs(main.value)<.05?'Ingen enkelt faktor flytter scoren mærkbart.':esc(main.name)+' bidrager mest med '+signed(main.value,1)+' point.'} Udgangspunktet er ${num(r.base,1)} point.</p>
    <div class="rd-shap">${r.contributions.map(x=>`<div><span>${esc(x.name)}</span><b>${signed(x.value,1)}</b><i><em style="${x.value<0?'right':'left'}:50%;width:${Math.min(50,Math.abs(x.value)*.5)}%"></em></i></div>`).join('')}</div>
    <p class="rd-meta">Shapley-bidrag beregnet mod faste referenceværdier. Summen med udgangspunktet giver scoren før afrunding.</p>
    </section></div>
    <section class="rd-block rd-next"><div class="rd-head"><h3>Hvad hvis den sidste måling var anderledes?</h3><button data-reset>Nulstil</button></div>
    <p>${cf?'Ved '+num(cf.value,5)+' '+esc(r.unit)+' falder scoren til '+num(cf.score,1)+'.':'Prøv en anden værdi. Resten af serien holdes fast.'} Kun modelscoren ændres.</p>
    <form class="rd-what"><label>Sidste værdi <input required type="number" step="any" value="${r.value}" aria-label="Alternativ sidste værdi"></label><button class="rd-btn primary">Beregn</button><output aria-live="polite">${num(r.score,1)} / 100</output></form></section>
    <div class="rd-models rd-next"><section class="rd-block"><h3>Fire modeller</h3>${r.models.map(m=>bar(m.name+' · '+num(m.weight*100,0)+' %',m.score,m.explanation)).join('')}</section>
      <section class="rd-block"><h3>Hvad fulgte efter en høj score?</h3><p>${esc(c.description)}</p>
      ${c.rows.filter(row=>row.selected).map(t=>bar(t.name,t.rate*100,t.hits+' træf ud af '+t.selected+' · '+num(t.rate*100,1)+' %')).join('')||'<p>For få observationer til modeltesten.</p>'}
      ${c.samples?'<p class="rd-meta">Alle trin · '+c.events+' af '+c.samples+' ('+num(c.events*100/c.samples,1)+' %)</p>':''}</section></div>
    <details class="rd-changes"><summary>Metode og begrænsninger</summary><p>${esc(r.description)}</p></details>
    <div class="rd-actions rd-next">${region?'<button class="rd-btn" data-map>Vis '+region[1]+' på globussen</button>':''}<a class="rd-btn" href="#radar/relationer/${id}">Undersøg sammenhænge</a>
    ${window.labEligible?.(feed)?'<a class="rd-btn" href="#lab/'+id+'">Quant Lab</a>':''}<a class="rd-btn" href="#katalog/kilde/${id}">Se datakilde</a></div>`
  const form=root.querySelector('form'),input=form.querySelector('input'),out=form.querySelector('output')
  form.onsubmit=e=>{
    e.preventDefault()
    const value=input.valueAsNumber
    if(!Number.isFinite(value)||Math.abs(value)>1e18){out.textContent='Vælg en mindre værdi';return}
    const alt=explainFeed({...feed,points:feed.points.map(p=>p[0]===r.time?[r.time,value]:p)})
    out.textContent=num(alt.score,1)+' / 100 · '+signed(alt.score-r.score,1)+' point'
  }
  root.querySelector('[data-reset]').onclick=()=>{input.value=r.value;form.requestSubmit()}
  root.querySelector('[data-watch]').onclick=e=>{
    toggleWatch(id)
    const on=watchlist().includes(id)
    e.currentTarget.textContent=on?'Følger':'Følg serie'
    e.currentTarget.setAttribute('aria-pressed',String(on))
  }
  root.querySelector('[data-note]').onclick=()=>ctx.record({title:r.label,feedId:id,body:date(r.time)+' · '+num(r.value,5)+' '+r.unit+'. Score '+num(r.score,1)+'/100. Største bidrag fra '+main.name.toLowerCase()+' ('+signed(main.value,1)+').'})
  if(region)root.querySelector('[data-map]').onclick=()=>ctx.map('rd-'+region[0])
}
