// Restricted lag search. Each target has its own time grid. Require exact
// timestamp matches at every endpoint of each source difference, including
// the optional control. No interpolation or nearest-date joins.
const TRAIN=24, TEST=10, GAP=4
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const center=a=>{const m=mean(a);return a.map(v=>v-m)}
function corr(a,b){
  const u=center(a),v=center(b)
  const d=Math.sqrt(dot(u,u))*Math.sqrt(dot(v,v))
  return d>0&&Number.isFinite(d)?Math.max(-1,Math.min(1,dot(u,v)/d)):null
}

function observations(f){
  const map=new Map()
  for(const p of Array.isArray(f?.points)?f.points:[]){
    if(Array.isArray(p)&&Number.isFinite(p[0])&&Math.abs(p[0])<=8.64e15)
      map.set(p[0],Number.isFinite(p[1])&&Math.abs(p[1])<1e90?p[1]:NaN)
  }
  return map
}
function match(target,source,control){
  const times=[...target.keys()].sort((a,b)=>a-b)
  const split=Math.floor(times.length*.70)
  const rows=[]
  for(let t=4;t<times.length;t++){
    // The first validation row may use the first validation point, but
    // cannot share any endpoint with the training sample.
    if(t>=split&&t<split+GAP)continue
    const diff=(map,lag)=>map.get(times[t-lag])-map.get(times[t-lag-1])
    const x=[1,2,3].map(lag=>diff(source,lag))
    const y=diff(target,0)
    const z=[diff(target,1),diff(target,2)]
    if(control)z.push(diff(control,1),diff(control,2))
    if([y,...x,...z].every(Number.isFinite))
      rows.push({time:times[t],xTime:times.slice(t-3,t).reverse(),test:t>=split,x,y,z})
  }
  return rows
}

// Orthogonal projection with a training-only intercept and QR via modified
// Gram-Schmidt. Apply every fitted transformation unchanged to later rows.
function estimate(rows,n,lag){
  const col=f=>rows.map(f)
  const rawX=col(row=>row.x[lag-1]),rawY=col(row=>row.y)
  const controls=rows[0].z.map((_,j)=>col(row=>row.z[j]))
  for(const k of [1,2,3])if(k!==lag)controls.push(col(row=>row.x[k-1]))
  const train=a=>a.slice(0,n)
  const basis=[]
  function residual(v){
    const average=mean(train(v))
    let out=v.map(x=>x-average)
    const initial=dot(train(out),train(out))
    for(const q of basis){
      const coeff=dot(train(out),train(q))
      out=out.map((x,i)=>x-coeff*q[i])
    }
    const ss=dot(train(out),train(out))
    if(!(ss>initial*1e-16)||!Number.isFinite(ss))return null
    return {out,ss}
  }
  for(const control of controls){
    const r=residual(control)
    if(r)basis.push(r.out.map(x=>x/Math.sqrt(r.ss)))
  }
  const u=residual(rawX),v=residual(rawY)
  if(!u||!v)return null
  const score=corr(train(u.out),train(v.out))
  if(score===null)return null
  const xt=u.out.slice(n),yt=v.out.slice(n)
  const slope=dot(train(u.out),train(v.out))/u.ss
  const errors=yt.map((y,i)=>y-slope*xt[i])
  const gain=dot(yt,yt)>0?1-Math.sqrt(dot(errors,errors)/dot(yt,yt)):null
  const points=rows.map(({time,xTime,test},i)=>({
    time,from:xTime[lag-1],test,x:u.out[i]/Math.sqrt(u.ss/n),y:v.out[i]/Math.sqrt(v.ss/n)
  }))
  return {lag,score,n,raw:corr(train(rawX),train(rawY)),holdout:corr(xt,yt),testN:xt.length,
    gain:Number.isFinite(gain)?gain:null,points}
}

export function discover(feeds,id,controlId=null){
  if(!Array.isArray(feeds))return []
  const target=observations(feeds.find(f=>f?.id===Number(id)))
  const control=controlId==null?null:observations(feeds.find(f=>f?.id===Number(controlId)))
  if(target.size<TRAIN+TEST+GAP+4||control?.size===0||Number(id)===Number(controlId))return []
  const result=[]
  for(const feed of feeds){
    if(!Number.isInteger(feed?.id)||feed.id===Number(id)||feed.id===Number(controlId))continue
    const rows=match(target,observations(feed),control)
    const n=rows.findIndex(r=>r.test)
    if(n<TRAIN||rows.length-n<TEST)continue
    const all=[1,2,3].map(lag=>estimate(rows,n,lag)).filter(Boolean)
    if(!all.length)continue
    const best=all.reduce((a,b)=>Math.abs(a.score)>=Math.abs(b.score)?a:b)
    result.push({feedId:feed.id,label:feed.label,...best,all})
  }
  return result.sort((a,b)=>Math.abs(b.score)-Math.abs(a.score)||b.n-a.n||a.feedId-b.feedId)
}

import {esc} from './radar-common.mjs'
const number=new Intl.NumberFormat('da-DK',{minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'exceptZero'})
const fmt=n=>Number.isFinite(n)?number.format(n):'–'
const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')
const option=(item,id)=>`<option value="${item.id}"${item.id===id?' selected':''}>${esc(item.label)}</option>`
const path=(target,x,lag,extra)=>['#radar/relationer',target,x,lag,extra].filter(v=>v!=null).join('/')

function plot(node,item){
  const {points,score}=item
  const w=500,h=224
  const range=Math.max(2,Math.ceil(Math.max(...points.flatMap(p=>[Math.abs(p.x),Math.abs(p.y)]))))
  const x=v=>w/2+v*(w/2-28)/range, y=v=>h/2-v*(h/2-21)/range
  node.innerHTML=`<div class="rl-legend"><span>Træning</span><span>Test</span><span>Træningslinje</span></div>
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Punkter efter kontrol. Vandret akse viser den tidligere ændring og lodret akse målændringen i standardiserede enheder. Brug skyderen til at læse observationer.">
      ${[-1,-.5,0,.5,1].map(f=>`<path d="M${x(f*range)} 0V${h} M0 ${y(f*range)}H${w}" stroke="${f?'#e4edf3':'#aabeca'}"/>`).join('')}
      <g fill="#52677b" font-size="13" text-anchor="middle" pointer-events="none">
        ${[-range,0,range].map(v=>`<text x="${x(v)}" y="${h-4}">${v}</text><text x="12" y="${y(v)+4}">${v}</text>`).join('')}
      </g>
      <path d="M${x(-range)} ${y(-score*range)}L${x(range)} ${y(score*range)}" stroke="#214664" stroke-width="2" stroke-dasharray="6 4"/>
      ${points.map((p,i)=>`<circle data-i="${i}" cx="${x(p.x)}" cy="${y(p.y)}" r="4.3" fill="${p.test?'#c46221':'#087665'}" fill-opacity="0.74"/>`).join('')}
      <circle r="7" stroke="#172c41" fill="none" stroke-width="2" pointer-events="none"/>
    </svg>
    <div class="rl-axes">Vandret · tidligere ændring &nbsp; / &nbsp; Lodret · målændring</div>
    <input type="range" min="0" max="${points.length-1}" aria-label="Vælg observation i punktdiagram">
    <output></output>`
  const slider=node.querySelector('input'),ring=node.querySelector('circle:last-child')
  const output=node.querySelector('output')
  function show(i){
    const p=points[i]
    slider.value=i
    ring.setAttribute('cx',x(p.x))
    ring.setAttribute('cy',y(p.y))
    output.innerHTML=`<b>${p.test?'Test':'Træning'} · ${fmt(p.x)} → ${fmt(p.y)}</b>
      <span>${stamp(p.from)} → ${stamp(p.time)} UTC</span>`
    slider.setAttribute('aria-valuetext',output.textContent)
  }
  slider.oninput=()=>show(+slider.value)
  node.querySelector('svg').onclick=e=>{
    if(e.target.dataset.i!=null)show(+e.target.dataset.i)
  }
  show(points.length-1)
}

const method=`<details class="rl-panel rl-method">
  <summary>Sådan beregnes og afprøves relationerne</summary>
  <p>Vi måler ændringer fra ét tidspunkt i målserien til det næste. Hvert trin kan have forskellig længde. Tidligere ændringer kræver nøjagtigt matchende tidsstempler i kilden ved begge ender af intervallet. Manglende værdier bliver ikke udfyldt.</p>
  <p>For hvert af de tre tidsspring fjerner to lineære regressioner virkningen af målseriens to seneste ændringer og kildens to øvrige tidsspring. En valgfri kontrolserie bidrager med sine seneste to ændringer. Den partielle korrelation er sammenhængen mellem de to sæt restværdier i træningen. Manglende variation eller for få observationer giver ingen måling.</p>
  <p>De første 70 % af målseriens tidspunkter bruges til træning. Fire trin adskiller perioderne. Der kræves mindst 24 par til træning og ti til test. Rangeringen bruger den højeste absolutte træningskorrelation pr. kilde. De fastlåste modeller giver restværdier i den senere test, hvor vi igen måler korrelation. Punktdiagrammet viser restværdier i træningens standardafvigelser.</p>
  <p>Ændringen i fejl sammenligner testperiodens RMSE med og uden den valgte tidligere ændring. De øvrige kontrolvariable indgår i begge modeller. Testresultatet kan blive dårligere, selv når korrelationerne har samme fortegn.</p>
  <p>Der er ikke korrigeret for de mange sammenligninger. Fælles årsager, forskellige frekvenser, offentliggørelsestider og senere revisioner kan skabe tilsyneladende relationer. En tidsrækkefølge dokumenterer ingen årsag. Gentagne valg efter at have set testperioden gør den mindre egnet til uafhængig afprøvning.</p>
  <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6881151/" target="_blank" rel="noopener noreferrer">Læs om tidsforskudte sammenhænge og kausalitet · Runge m.fl. (2019) ↗</a>
</details>`

export function mount(root,ctx){
  const feeds=ctx.status?.feeds||[]
  const inputs=feeds.filter(f=>Number.isInteger(f?.id)&&f.points?.length>=TRAIN+TEST+GAP+4)
  const [wanted,sourceId,lag,extraId]=(ctx.parts||[]).map(Number)
  const view=document.createElement('section')
  view.className='rl-view'
  root.replaceChildren(view)
  if(!inputs.length){
    view.innerHTML='<div class="rl-panel">Der er for få observationer til at sammenligne serierne. <a href="#marked/kildestatus">Tjek kilder →</a></div>'
    return
  }
  const fallback=[14,15].find(id=>discover(feeds,id).length)||inputs[0].id
  const target=inputs.find(f=>f.id===(wanted||fallback))
  if(!target){
    view.innerHTML=`<div class="rl-panel">Denne serie har ikke tilstrækkelig historik. <a href="${path(fallback)}">Prøv en anden serie →</a></div>`
    return
  }
  const id=target.id
  const candidates=discover(feeds,id)
  const extra=candidates.find(r=>r.feedId===extraId)
  const links=extra?discover(feeds,id,extra.feedId):candidates
  const count=links.reduce((n,r)=>n+r.all.length,0)
  const $=s=>view.querySelector(s)
  view.innerHTML=`
    <div class="rl-intro"><div><h2>Hvad går forud for en ændring?</h2>
      <p>Find tidsforskudte sammenhænge og se, om de holder i en senere periode. Resultaterne kan pege på en hypotese. De dokumenterer ingen årsag.</p></div></div>
    <div class="rl-panel rl-config">
      <label>Målserie<select name="target">${inputs.map(f=>option(f,id)).join('')}</select></label>
      <label>Ekstra kontrolserie<select name="control"><option value="">Ingen ekstra kontrol</option>
      ${candidates.map(r=>option({id:r.feedId,label:r.label},extra?.feedId)).join('')}</select></label>
    </div>
    ${extraId&&!extra?'<p role="status">Kontrolserien kunne ikke anvendes. Viser resultatet uden ekstra kontrol.</p>':''}
    ${sourceId&&!links.some(r=>r.feedId===sourceId&&r.all.some(t=>!lag||t.lag===lag))?'<p role="status">Den valgte sammenligning har for få fælles observationer eller for lidt variation. Viser de tilgængelige relationer.</p>':''}
    ${links.length?`<div class="rl-content">
      <div class="rl-panel rl-table">
        <h3>Tidligere ændringer</h3>
        <p>${count} sammenligninger · Vælg et tal for at undersøge det.</p>
        <div class="rl-map">
          <div class="rl-row rl-head"><span>Serie</span><span>1 trin</span><span>2 trin</span><span>3 trin</span></div>
          ${links.map((r,j)=>`<div class="rl-row"><b>${esc(r.label)}</b>
            ${[1,2,3].map(k=>{
              const a=r.all.find(v=>v.lag===k)
              if(!a)return '<span>–</span>'
              const tint=a.score<0?'220,115,55':'18,157,133'
              const alpha=Math.min(.48,.04+Math.abs(a.score)*.75)
              return `<button type="button" data-row="${j}" data-lag="${k}" aria-label="${esc(r.label)}, ${k} trin, ${fmt(a.score)}" aria-pressed="false" style="background-color:rgba(${tint},${alpha})">${fmt(a.score)}</button>`
            }).join('')}</div>`).join('')}
        </div><div class="rl-scale"><span>−1 · Modsat</span><i></i><span>+1 · Samme retning</span></div>
      </div>
      <article class="rl-panel rl-inspect"></article>
    </div>`:`<div class="rl-panel rl-none"><h3>For få fælles tidspunkter eller for lidt variation</h3>
      <p>Hver relation kræver 24 brugbare par før og ti efter opdelingen. Prøv en anden målserie eller fjern den ekstra kontrolserie.</p>
      <a href="${path(extra?id:fallback)}">${extra?'Fjern ekstra kontrol':'Vis en anden serie'} →</a></div>`}
    ${method}`
  const targetChoice=$('[name=target]')
  targetChoice.onchange=()=>{location.hash=path(targetChoice.value)}
  const control=$('[name=control]')
  let chosen=null
  control.onchange=()=>{
    const keep=chosen&&chosen.feedId!==+control.value
    location.hash=path(id,keep?chosen.feedId:0,keep?chosen.lag:0,+control.value||null)
  }
  if(!links.length)return
  function select(index,k,update){
    const row=links[index]
    const item=row.all.find(t=>t.lag===k)||row
    chosen={feedId:row.feedId,lag:item.lag}
    const href=path(id,row.feedId,item.lag,extra?.feedId)
    if(update)history.replaceState(history.state,'',href)
    for(const cell of view.querySelectorAll('button[data-row]'))
      cell.setAttribute('aria-pressed',String(+cell.dataset.row===index&&+cell.dataset.lag===item.lag))
    const panel=$('.rl-inspect')
    const gain=item.gain
    const effect=gain==null?'Testfejlen kan ikke beregnes.':Math.abs(gain)<.00005?'Testfejlen er stort set uændret.':
      `Med den valgte ændring blev testfejlen ${number.format(Math.abs(gain)*100).replace('+','')} % ${gain>0?'lavere':'højere'}.`
    const confidence=item.holdout==null?'Testkorrelationen kan ikke beregnes.':
      item.score*item.holdout<0?'Sammenhængen skiftede fortegn i testperioden.':
      Math.abs(item.holdout)<.1?'Sammenhængen var tæt på nul i testperioden.':
      'Sammenhængen havde samme fortegn i testperioden.'
    panel.innerHTML=`
      <div class="rl-flow"><span>${esc(row.label)}</span><b>${item.lag} trin før</b><span>${esc(target.label)}</span></div>
      <div class="rl-numbers">
        <div>Uden kontrol<strong>${fmt(item.raw)}</strong><small>${item.n} par</small></div>
        <div>Træning<strong>${fmt(item.score)}</strong><small>${item.n} par</small></div>
        <div>Test<strong>${fmt(item.holdout)}</strong><small>${item.testN} par</small></div>
      </div>
      <p role="status">${confidence} ${effect}</p>
      <div class="rl-plot"></div>
      <div class="rl-actions"><button data-note>Skriv i journal</button>
        <a href="${path(row.feedId,id,item.lag,extra?.feedId)}">Byt retning ⇄</a>
        <a href="#radar/afvigelser/${row.feedId}">Undersøg kilden</a>
        <a href="#radar/test/${id}">Test målserien →</a>
      </div>`
    plot($('.rl-plot'),item)
    $('[data-note]').onclick=()=>ctx.record({
      title:row.label+' → '+target.label,
      body:`${item.lag} trin før. Træning ${fmt(item.score)} (${item.n} par), test ${fmt(item.holdout)} (${item.testN} par). ${effect} ${extra?'Ekstra kontrol · '+extra.label+'. ':''}Hvordan kan jeg afprøve sammenhængen med nye data?`,
      feedId:id,href
    })
  }
  $('.rl-map').onclick=e=>{
    const b=e.target.closest('button[data-row]')
    if(b)select(+b.dataset.row,+b.dataset.lag,true)
  }
  select(Math.max(0,links.findIndex(row=>row.feedId===sourceId)),lag,false)
  const map=$('.rl-map')
  const selected=$('.rl-row [aria-pressed=true]')
  const overflow=selected.getBoundingClientRect().bottom-map.getBoundingClientRect().bottom
  if(overflow>0)map.scrollTop=overflow+12
}
