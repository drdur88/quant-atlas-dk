import {arenaNames,arenaPoints,arenaScore,ALERT_SCORE} from './radar-models.mjs'
import {date,esc,num,signed,download} from './radar-common.mjs'

// Version 1 intentionally fixes both the alarm threshold and the target
// definition. Future changes require a separate cohort of recorded calls.
export const ARENA_VERSION=1
const percent=n=>n===null?'–':num(100*n,1)+' %'
const when=t=>date(t,true)
const stamp=t=>new Date(t).toISOString()
const ratio=(a,b)=>b?a/b:null

export function settle(score,[nextTime,nextValue]){
  const delta=nextValue-score.value
  return {...score,nextTime,nextValue,delta,event:Math.abs(delta-score.median)>=2*score.scale}
}

export function retrospective(feed,cutoff=Infinity){
  const points=arenaPoints(feed,cutoff)
  const rows=[]
  for(let i=25;i<points.length;i++){
    const prediction=arenaScore(points.slice(0,i))
    rows.push(settle(prediction,points[i]))
  }
  return rows
}

// Descriptive intervals, not a significance test for overlapping market series.
// https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm
function interval(k,n){
  if(!n)return null
  const p=k/n,z=1.959963984540054,den=1+z*z/n
  const mid=(p+z*z/(2*n))/den
  const radius=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/den
  return [Math.max(0,mid-radius),Math.min(1,mid+radius)]
}

// Apply the time cut before conditioning on regime to keep periods comparable.
export function compareArena(series,period='all',regime='all'){
  const group=period==='recent'?series.slice(-24):period==='earlier'?series.slice(0,-24).slice(-24):series
  const trials=group.filter(row=>regime==='all'||row.turbulent===(regime==='high'))
  const n=trials.length,events=trials.filter(row=>row.event).length
  const baseline=ratio(events,n)
  const models=arenaNames.map((name,i)=>{
    const calls=trials.filter(row=>row.scores[i]>=ALERT_SCORE)
    const positives=calls.length
    const hits=calls.filter(row=>row.event).length
    const rate=ratio(hits,positives)
    return {name,positives,hits,rate,band:interval(hits,positives),miss:events-hits,
      falseAlarms:positives-hits,recall:ratio(hits,events),difference:rate===null?null:rate-baseline}
  })
  return {trials,n,events,baseline,models}
}

async function live(feed,signal){
  async function fetchJSON(name){
    const r=await fetch('./arena/'+name+'.json',{signal,cache:'no-cache'})
    if(!r.ok)throw Error('Mangler registreringer')
    const data=await r.json()
    if(data?.version!==ARENA_VERSION)throw Error('Ukendt modelversion')
    return data
  }
  const index=await fetchJSON('index')
  const same=r=>r.id===feed.id&&r.label===feed.label&&r.unit===feed.unit
  const pending=index.pending.find(same)
  const months=index.months.slice(-6)
  const runs=await Promise.all(months.map(m=>{
    if(!/^\d{4}-\d\d$/.test(m))throw Error('Ukendt måned')
    return fetchJSON(m)
  }))
  const rows=runs.flatMap(batch=>batch.rows.filter(r=>same(r)&&r.nextTime>r.recorded&&r.settled<=index.last))
  return {rows,pending,skipped:index.skipped[feed.id]||0,months}
}

const option=(id,name,on)=>`<option value="${id}" ${on?'selected':''}>${esc(name)}</option>`
const state=(row,i)=>row.scores[i]>=ALERT_SCORE?(row.event?'hit':'false'):(row.event?'miss':'quiet')
const stateText={hit:'Træf',false:'Falsk alarm',miss:'Overset udsving',quiet:'Korrekt ro'}
const info=i=>[
  'Fast vægtning af de fire modeller. En høj samlet score kræver ofte, at flere signaler peger samme vej.',
  'Sammenligner den seneste ændring med tidligere ændringer omkring deres median.',
  'Leder efter gentagne afvigelser i samme retning over de seneste fem trin.',
  'Måler, hvor let modellen kan adskille det aktuelle mønster fra tidligere observationer.',
  'Sammenligner tætheden omkring det aktuelle mønster med tætheden omkring de nærmeste naboer.'
][i]

function saveCSV(trials,feed,i){
  const columns=['serie_id','model','observation_utc','registreret_utc','score','alarm','regime','udfald_utc','afgjort_utc','ændring','stort_udsving','resultat']
  const rows=trials.map(r=>[feed.id,arenaNames[i],stamp(r.time),r.recorded?stamp(r.recorded):'',r.scores[i],+(r.scores[i]>=ALERT_SCORE),
    r.turbulent?'Uroligt':'Roligt',stamp(r.nextTime),r.settled?stamp(r.settled):'',r.delta,+r.event,stateText[state(r,i)]])
  const text=[columns,...rows].map(row=>row.map(x=>typeof x==='number'?String(x).replace('.',','):x).join(';')).join('\r\n')
  download('QuantAtlas-modelarena-'+feed.id+'-'+i+'.csv','\ufeff'+text,'text/csv')
}

export function mount(root,ctx){
  const feeds=ctx.status.feeds.filter(f=>arenaPoints(f,ctx.status.now).length>=25).sort((a,b)=>a.label.localeCompare(b.label,'da'))
  const [id,kind,category,windowKey,pick]=ctx.parts
  const feed=feeds.find(f=>f.id===Number(id))||feeds.find(f=>f.id===14)||feeds[0]
  if(!feed){
    root.innerHTML='<div class="rd-empty">Der er ingen serier med mindst 25 observationer. <a href="#marked/kildestatus">Tjek kildestatus →</a></div>'
    return
  }
  const controller=new AbortController()
  let mode=kind==='frem'?'frem':'historik'
  let regime=['high','low'].includes(category)?category:'all'
  let period=['recent','earlier'].includes(windowKey)?windowKey:'all'
  let chosen=arenaNames[+pick]?+pick:0
  let saved,loading=false,error=false,history
  const href=()=>['#radar/arena',feed.id,mode,regime,period,chosen].join('/')
  const $=s=>root.querySelector(s)
  root.innerHTML=`<div class="ra-shell">
    <div class="rd-intro"><div><h2>Modelarena</h2><p>Hvor ofte bliver en alarm fulgt af et stort udsving i næste måling?</p></div>
      <a class="rd-btn" href="#radar/afvigelser/${feed.id}">Forklar den aktuelle score →</a></div>
    ${id&&+id!==feed.id?'<p class="rd-meta">Den valgte serie mangler historik. Viser en anden serie.</p>':''}
    <section class="ra-select" aria-label="Vælg modeltest">
      <label>Måleserie<select name="series">${feeds.map(f=>option(f.id,f.label,f===feed)).join('')}</select></label>
      <label>Periode<select name="period">${option('all','Alle testtrin',period==='all')}${option('recent','Seneste 24 trin',period==='recent')}${option('earlier','Foregående 24 trin',period==='earlier')}</select></label>
      <label>Regime<select name="regime">${option('all','Alle perioder',regime==='all')}${option('low','Rolige perioder',regime==='low')}${option('high','Urolige perioder',regime==='high')}</select></label>
    </section>
    <div class="ra-switch" role="group" aria-label="Testgrundlag">
      <button data-source="historik">Historisk test</button>
      <button data-source="frem">Registreret på forhånd</button>
    </div>
    <div class="ra-message" role="status"></div>
    <div class="ra-results"></div>
    <details class="rd-changes">
      <summary>Hvad måler testen?</summary>
      <p>En model udløser en alarm ved mindst ${ALERT_SCORE} point. Scoren er et indeks. Vi måler, om den næste ændring afviger fra medianændringen med mindst to skalaenheder uanset retning. Det siger intet om fortjeneste.</p>
      <p>Hver model beregnes på ny for hvert trin. De fem seneste ændringer sammenholdes med op til 64 tidligere ændringer. Skalaen er 1,4826 gange medianen af de absolutte afvigelser fra medianen. Ved en flad serie bruges standardafvigelsen og til sidst et lille numerisk minimum.</p>
      <p>I et uroligt regime er kvadratroden af gennemsnittet af de fem seneste kvadrerede standardiserede afvigelser mindst 1,5. Afvigelserne begrænses til ±12 før beregningen. Regimet fastlægges inden næste måling. Vi vælger tidsvinduet før regimefilteret.</p>
      <p>Præcision er træf blandt alarmer. Dækning er andelen af alle store udsving, som modellen fangede. Referencen er andelen af store udsving blandt alle valgte trin. En model med få alarmer kan få høj præcision og samtidig overse mange udsving.</p>
      <p>De farvede intervaller er omtrentlige <a href="https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm" target="_blank" rel="noopener noreferrer">95 % Wilson-intervaller</a> under antagelse om uafhængige hændelser. Tidsafhængighed og overlappende perioder gør dem vejledende. Flere sammenligninger kan give tilfældige forskelle.</p>
      <p>I historikken kan udgivelser være forsinkede eller reviderede. Den særskilte forhåndstest gemmer den første score for hvert nyt måletidspunkt ved dataopdatering. Næste målings tidspunkt skal ligge efter registreringen. Vi springer et trin over ved manglende startpunkt, ændret seriedefinition eller forsinket datering. Et fastlagt udfald ændres ikke ved senere rettelser.</p>
    </details>
  </div>`
  function select(index){
    chosen=index
    showResults(true)
  }
  function showResults(update=false){
    if(update&&location.hash.startsWith('#radar/arena'))window.history.replaceState(window.history.state,'',href())
    const target=$('.ra-results')
    const message=$('.ra-message')
    const forward=mode==='frem'
    for(const b of root.querySelectorAll('[data-source]'))b.setAttribute('aria-pressed',String(b.dataset.source===mode))
    if(forward&&!saved){
      target.replaceChildren()
      message.textContent=error?'De registrerede modeltest kunne ikke hentes. Vælg Opdatér for at prøve igen.':'Henter registrerede test…'
      if(!error&&!loading){
        loading=true
        live(feed,controller.signal).then(result=>{saved=result}).catch(()=>{error=true}).finally(()=>{
          loading=false
          if(!controller.signal.aborted&&mode==='frem')showResults()
        })
      }
      return
    }
    if(!forward&&!history)history=retrospective(feed,ctx.status.now)
    const series=forward?saved.rows:history
    const {trials,n,events,baseline,models}=compareArena(series,period,regime)
    const model=models[chosen]
    const pending=forward?saved.pending:null
    message.textContent=forward?
      'Registrerede resultater fra op til seks seneste måneder med udfald. '+(saved.skipped?'Udeladte trin i alt · '+saved.skipped+'. ':'')+
      (pending?'Seneste registrering '+when(pending.recorded)+' DK afventer en ny observation.':'Ingen åben registrering for serien.'):
      'Beregnet trin for trin på seneste udtræk. Tidligere værdier kan være revideret.'+(feed.status!=='ok'?' Tjek kildens status før brug.':'')
    const waiting=pending?`<section class="ra-wait">
      <h3>Åben registrering</h3><p>${esc(feed.label)} · ${num(pending.value,4)} ${esc(feed.unit)} · ${when(pending.time)} DK</p>
      <div>${arenaNames.map((name,i)=>`<span>${name} <b>${num(pending.scores[i],1)} / 100</b>${pending.scores[i]>=ALERT_SCORE?'Alarm':'Ingen alarm'}</span>`).join('')}</div>
      <small>Regime ved registrering · ${pending.turbulent?'Uroligt':'Roligt'} · Grænse ${ALERT_SCORE} point. Den åbne registrering indgår endnu ikke i sammenligningen.</small>
    </section>`:''
    if(!n){
      const reason=series.length?'Ingen testtrin i det valgte udsnit. Prøv Alle testtrin og Alle perioder.':
        forward?'Ingen afgjorte test endnu. Resultater vises først, når der er modtaget en ny måling med tidspunkt efter registrering.':'Der skal mindst 26 målinger til at afprøve én alarm.'
      target.innerHTML=waiting+'<p class="rd-empty">'+reason+'</p>'
      return
    }
    const metric=(title,x,description)=>`<div><span>${title}</span><b>${x}</b><small>${description}</small></div>`
    target.innerHTML=`<div class="ra-board">
      <div class="ra-table">
        <div class="ra-heading"><h3>Præcision</h3><span>${n} testtrin · ${events} store udsving</span></div>
        <div class="ra-key"><i></i>95 % interval <strong></strong>Reference ${percent(baseline)}</div>
        <div class="ra-label"><span>Model</span><span>Træf / alarmer</span><span>Præcision</span></div>
        ${models.map((m,i)=>`<button type="button" class="ra-row" data-model="${i}" aria-pressed="${i===chosen}">
          <span>${m.name}</span><span>${m.hits} / ${m.positives}</span><b>${percent(m.rate)}</b>
          <i><em style="left:${100*baseline}%"></em>${m.band?`<u style="left:${100*m.band[0]}%;width:${100*(m.band[1]-m.band[0])}%"></u><s style="left:${100*m.rate}%"></s>`:''}</i>
        </button>`).join('')}
        <div class="ra-scale"><span>0 %</span><span>50 %</span><span>100 %</span></div>
      </div>
      <div class="ra-detail" aria-live="polite">
        <h3>${model.name}</h3>
        <p>${info(chosen)}</p>
        <div class="ra-numbers">
          ${metric('Præcision',percent(model.rate),model.difference===null?'Ingen alarmer':signed(model.difference*100,1)+' procentpoint mod reference')}
          ${metric('Dækning',percent(model.recall),events?model.hits+' af '+events+' udsving':'Ingen store udsving')}
          ${metric('Falske alarmer',model.falseAlarms,'Alarm uden stort udsving')}
          ${metric('Overset',model.miss,'Stort udsving uden alarm')}
        </div>
        <p>${model.band?'95 % interval for præcision · '+percent(model.band[0])+' til '+percent(model.band[1]):'Præcision kan ikke beregnes uden alarmer.'}</p>
        ${model.positives<10?'<p class="ra-caution">Under ti alarmer. For få til en robust vurdering.</p>':''}
      </div>
    </div>
    <section class="ra-audit">
      <div class="ra-heading"><h3>Fra alarm til udfald</h3><span>${when(trials[0].time)} – ${when(trials.at(-1).nextTime)} DK</span></div>
      <div class="ra-cells${n>200?' ra-dense':''}" aria-hidden="true">${trials.map((t,i)=>`<i data-index="${i}" class="ra-${state(t,chosen)}"></i>`).join('')}</div>
      <input type="range" min="0" max="${Math.max(n-1,1)}" value="${n-1}" aria-label="Undersøg et testtrin" ${n===1?'disabled':''}>
      <div class="ra-key">${Object.entries(stateText).map(([v,t])=>`<span><i class="ra-${v}"></i>${t}</span>`).join('')}</div>
      <div class="ra-inspect" aria-live="polite"></div>
      <div class="rd-actions"><button data-csv class="rd-btn">Hent testtrin ↓</button><button data-journal class="rd-btn">Skriv i journal</button><a class="rd-btn" href="#radar/replay/${feed.id}">Genspil serien →</a></div>
    </section>${waiting}`
    const slider=$('.ra-audit input')
    const values=$('.ra-cells')
    function inspect(index){
      const t=trials[index]
      const text=stateText[state(t,chosen)]
      slider.value=index
      slider.setAttribute('aria-valuetext',(index+1)+' af '+n+' · '+text)
      values.querySelector('.ra-selected')?.classList.remove('ra-selected')
      values.children[index].classList.add('ra-selected')
      $('.ra-inspect').innerHTML=`<span><small>Trin ${index+1} af ${n} · ${t.turbulent?'Uroligt':'Roligt'}</small><b>${text}</b></span>
        <span><small>${when(t.time)} DK</small><b>${num(t.scores[chosen],1)} / 100 point</b></span>
        <span><small>${when(t.nextTime)} DK</small><b>${signed(t.delta,5)} ${esc(feed.unit==='%'?'procentpoint':feed.unit)}</b></span>
        ${forward?'<small>Registreret '+when(t.recorded)+' DK · Afgjort '+when(t.settled)+' DK</small>':''}`
    }
    inspect(n-1)
    slider.oninput=()=>inspect(+slider.value)
    values.onclick=e=>{if(e.target.dataset.index!==undefined)inspect(+e.target.dataset.index)}
    for(const b of target.querySelectorAll('[data-model]'))b.onclick=()=>{
      select(+b.dataset.model)
      $('[data-model="'+chosen+'"]').focus({preventScroll:true})
    }
    $('[data-csv]').onclick=()=>saveCSV(trials,feed,chosen)
    $('[data-journal]').onclick=()=>ctx.record({
      title:feed.label+' · '+model.name,feedId:feed.id,href:href(),
      body:(forward?'Registreret på forhånd':'Historisk test')+' · '+when(trials[0].time)+' til '+when(trials.at(-1).nextTime)+' DK. '+
        $('[name="regime"]').selectedOptions[0].textContent+'. '+model.hits+' træf ud af '+model.positives+' alarmer i '+n+' testtrin. '+
        'Reference '+events+' store udsving. '+model.falseAlarms+' falske alarmer og '+model.miss+' oversete udsving.'
    })
  }
  $('[name="series"]').onchange=e=>{location.hash='#radar/arena/'+e.target.value+'/'+mode+'/'+regime+'/'+period+'/'+chosen}
  $('[name="regime"]').onchange=e=>{regime=e.target.value;showResults(true)}
  $('[name="period"]').onchange=e=>{period=e.target.value;showResults(true)}
  for(const button of root.querySelectorAll('[data-source]'))button.onclick=()=>{mode=button.dataset.source;showResults(true)}
  showResults()
  return ()=>controller.abort()
}
