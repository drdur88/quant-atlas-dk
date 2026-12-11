import {download} from './radar-common.mjs'
import {checkedFeeds} from './radar-quality.mjs'

// Each rule uses observations through t. The outcome spans t+1 through t+2.
// Do not split by event count: different rules must see the same date windows.
const rules = {
  momentum:['Momentum',n=>'niveauet er højere end for '+n+' målinger siden'],
  reversion:['Tilbage mod snittet',n=>'niveauet er under gennemsnittet af de foregående '+n+' målinger'],
  breakout:['Gennembrud',n=>'niveauet overstiger alle de foregående '+n+' målinger'],
  shock:['Negativt stød',n=>'seneste ændring er mere end 1,5 standardafvigelser under snittet af de foregående '+n+' ændringer']
}
const priceIds=new Set([15,92,93,28,53,33,50,27])
const fees=[0,2,5,10,25,50,100]
const storeKey='quantAtlas/hypotheses/1'
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const options=(rule='momentum',lookback=10,fee=10,direction='up')=>({rule,lookback,fee,direction})
const href=(id,o)=>['#radar/test',id,o.rule,o.lookback,o.fee,o.direction].join('/')
const label=(feed,o)=>feed.label+' · '+rules[o.rule][0]+' '+o.lookback+' · '+(o.direction==='up'?'stigning':'fald')

// Keep the most recent contiguous segment. Never bridge a hole in the closing prices.
export function usablePoints(feed){
  if(!Array.isArray(feed?.points))return []
  const p=feed.points
  let start=p.length
  while(start){
    const row=p[start-1]
    if(!Array.isArray(row)||!Number.isFinite(row[0])||Math.abs(row[0])>8.64e15||!Number.isFinite(row[1]))break
    if(priceIds.has(feed.id)&&row[1]<=0)break
    if(start<p.length){
      const gap=p[start][0]-row[0]
      if(gap<=0||(feed.kind==='close'?gap!==3600000:priceIds.has(feed.id)&&gap>7*86400000))break
    }
    start--
  }
  return p.slice(start)
}

function signal(values,t,{rule,lookback:n}){
  const x=values[t]
  if(rule==='momentum')return x>values[t-n]
  const previous=values.slice(t-n,t)
  if(rule==='reversion')return x<mean(previous)
  if(rule==='breakout')return x>Math.max(...previous)
  const deltas=previous.map((v,i)=>v-values[t-n+i-1])
  const average=mean(deltas)
  const sd=Math.sqrt(deltas.reduce((s,d)=>s+(d-average)**2,0)/(n-1))
  return x-values[t-1]<average-1.5*sd
}

function evaluate(points,values,o,price,start,end){
  const rows=[]
  const f=o.fee/10000
  let hits=0, events=0, marketHits=0, trades=0
  let equity=100, holding=false, benchmark=100
  for(let t=start;t<end;t++){
    const trigger=signal(values,t,o)
    const actual=values[t+2]-values[t+1]
    const match=o.direction==='up'?actual>0:actual<0
    if(trigger){events++;if(match)hits++}
    if(match)marketHits++
    if(price){
      if(trigger!==holding){
        equity*=trigger?1/(1+f):1-f
        trades++
        holding=trigger
      }
      if(holding)equity*=values[t+2]/values[t+1]
      benchmark=100*values[t+2]/values[start+1]/(1+f)
      if(t===end-1){
        if(holding){equity*=1-f;trades++}
        benchmark*=1-f
      }
      if(![equity,benchmark].every(v=>Number.isFinite(v)&&v>0))throw new Error('Kurser uden for beregningsområdet.')
    }
    rows.push({time:points[t][0],entry:points[t+1][0],exit:points[t+2][0],trigger,actual,match,
      curve:price?equity:events?100*hits/events:null,reference:price?benchmark:100*marketHits/(rows.length+1)})
  }
  const rate=events?hits/events:null
  const baseline=rows.length?marketHits/rows.length:null
  return {rows,events,hits,rate,baseline,lift:events?rate-baseline:null,
    posterior:(1+hits)/(2+events),price,trades,net:price?equity/100-1:null,buyHold:price?benchmark/100-1:null}
}

export function testHypothesis(feed,config={},since){
  const o={...options(),...config}
  const points=usablePoints(feed)
  if(!Object.hasOwn(rules,o.rule)||![10,20,30].includes(o.lookback)||!fees.includes(o.fee)||!['up','down'].includes(o.direction))
    throw new Error('Ugyldige testvalg.')
  if(points.length<o.lookback+30)throw new Error('For få sammenhængende målinger til dette tilbageblik.')
  const values=points.map(p=>p[1])
  const price=priceIds.has(feed.id)&&o.direction==='up'
  const run=(a,b)=>evaluate(points,values,o,price,a,b)
  const start=o.lookback+1, end=points.length-2, split=Math.floor(points.length*.7)
  // The final development outcome is strictly before the first holdout decision.
  const result={dev:run(start,split-2),test:run(split,end),last:points.at(-1)[0],count:points.length}
  if(Number.isFinite(since)){
    const index=points.findIndex(([time])=>time>since)
    result.follow=index>=0&&index<end?run(Math.max(index,start),end):null
    result.truncated=points[start][0]>since
  }
  return result
}

export function savedTests(){
  try{
    const a=JSON.parse(localStorage.getItem(storeKey))
    return Array.isArray(a)?a.filter(t=>t&&Number.isInteger(t.id)&&Object.hasOwn(rules,t.rule)
      &&[10,20,30].includes(t.lookback)&&fees.includes(t.fee)&&['up','down'].includes(t.direction)
      &&Number.isFinite(t.since)&&Math.abs(t.since)<=8.64e15):[]
  }catch{return []}
}

// A timestamp in a series can be earlier than its publication. Start a
// decision only when the archive records it. Never recalculate old decisions
// or overwrite the first observed value of an entry or exit.
function advance(state,feed,now){
  const {config,rows,pending}=state
  if(now<=config.since){
    state.prior=feed
    return
  }
  if(feed.status!=='ok'||state.changed)return
  for(const key of ['label','unit','kind','seriesType']){
    // Older registrations may not carry a copy of the definition.
    config[key]??=state.prior?.[key]
    if(feed[key]==null)continue
    if(config[key]!=null&&feed[key]!==config[key]){
      state.changed=true
      state.skipped+=pending.length
      pending.length=0
      return
    }
    config[key]=feed[key]
  }
  const latest=feed.points.at(-1)?.[0]
  if(latest==null||latest<=state.latest||latest>now)return
  // An archive batch can finish an outcome before a gap later in that
  // same batch. Only a new signal needs a contiguous tail of observations.
  for(const [time,value] of feed.points){
    if(time<=state.latest||!Number.isFinite(value)||priceIds.has(feed.id)&&value<=0)continue
    for(let i=pending.length-1;i>=0;i--){
      const r=pending[i]
      if(time<=r.time)continue
      if(r.entry==null){
        Object.assign(r,{entry:time,entryValue:value,entryRecorded:now})
        continue
      }
      pending.splice(i,1)
      // Do not settle a pair across a gap, even if an intervening point
      // was lost from a later rolling window.
      if(config.kind==='close'?time-r.entry!==3600000:priceIds.has(feed.id)&&time-r.entry>7*86400000){
        state.skipped++
        continue
      }
      const actual=value-r.entryValue
      const match=config.direction==='up'?actual>0:actual<0
      if(r.trigger){state.events++;if(match)state.hits++}
      if(match)state.total++
      rows.push({...r,exit:time,exitValue:value,exitRecorded:now,actual,match,
        curve:state.events?100*state.hits/state.events:null,reference:100*state.total/(rows.length+1)})
    }
  }
  state.latest=latest
  const points=usablePoints({...feed,kind:config.kind})
  // A batch can reveal multiple old readings. It creates at most one
  // decision, and two decisions must not share the same outcome pair.
  if(points.length<config.lookback+2||pending.some(r=>r.entry==null)){
    state.skipped++
    return
  }
  const trigger=signal(points.map(p=>p[1]),points.length-1,config)
  pending.push({time:now,observed:latest,trigger})
}

export async function forwardTests(saved,history,until=Date.now()){
  if(!saved.length)return []
  const states=saved.map(t=>({config:{...options(),...t},latest:t.since,rows:[],pending:[],
    changed:false,skipped:0,total:0,events:0,hits:0}))
  const first=Math.min(...saved.map(t=>t.since)),last=Math.min(until,history.last)
  const ids=[...new Set(saved.map(t=>t.id))]
  if(first<last){
    for await(const {now,feeds} of history.vintages(first,last,ids)){
      if(now>last)break
      for(const state of states){
        const feed=feeds.find(f=>f.id===state.config.id)
        if(feed)advance(state,feed,now)
      }
    }
  }
  return states.map(({config,rows,pending,changed,skipped,total,events,hits})=>{
    const rate=events?hits/events:null,baseline=rows.length?total/rows.length:null
    const follow=rows.length?{rows,events,hits,rate,baseline,lift:events?rate-baseline:null,
      posterior:(hits+1)/(events+2),price:false,trades:0,net:null,buyHold:null}:null
    return {follow,pending:pending.length,changed,skipped,partial:config.since<history.first,last}
  })
}

// Fisher's one-sided upper tail, conditional on both margins. This is a
// screening statistic under exchangeability, not a financial return or a
// time-series significance guarantee.
export function fisherGreater(n,successes,signals,hits){
  if(![n,successes,signals,hits].every(v=>Number.isSafeInteger(v)&&v>=0)
    ||successes>n||signals>n||hits>Math.min(signals,successes)||signals-hits>n-successes)
    throw new Error('Ugyldig krydstabel.')
  const first=Math.max(0,signals+successes-n),last=Math.min(signals,successes)
  if(hits===first)return 1
  const logFact=[0]
  for(let i=1;i<=n;i++)logFact.push(logFact.at(-1)+Math.log(i))
  const choose=(a,b)=>logFact[a]-logFact[b]-logFact[a-b]
  let sum=0
  for(let i=hits;i<=last;i++)
    sum+=Math.exp(choose(successes,i)+choose(n-successes,signals-i)-choose(n,signals))
  return Math.min(1,sum)
}

export function holm(values){
  let prev=0
  const result=[]
  const ranks=values.map((p,i)=>({p,i})).sort((a,b)=>a.p-b.p)
  ranks.forEach(({p,i},j)=>{
    if(!Number.isFinite(p)||p<0||p>1)throw new Error('Ugyldig p-værdi.')
    result[i]=prev=Math.min(1,Math.max(prev,p*(values.length-j)))
  })
  return result
}

function evidence(s){
  const {events,hits,lift,rate,baseline,rows}=s
  const n=rows.length
  return {n,events,hits,lift,rate,baseline,
    p:fisherGreater(n,rows.filter(r=>r.match).length,events,hits)}
}
function adjust(group){
  const corrected=holm(group.map(s=>s.p))
  group.forEach((s,i)=>{
    s.adjustedP=corrected[i]
    s.confirmed=s.events>=8&&s.n-s.events>=8&&s.lift>0&&s.adjustedP<=.05
  })
}
function verdict(s){
  if(!s.events)return 'Ingen testsignaler'
  if(s.n===s.events)return 'Alle trin gav signal'
  if(s.events<8||s.n-s.events<8)return 'Spinkelt testgrundlag'
  if(s.lift<=0)return 'Ingen forbedring i test'
  return s.confirmed?'Består Holm-grænsen':'Usikker forskel i test'
}

function screen(feeds,includeLater){
  const trials=[]
  for(const feed of feeds||[]){
    const points=usablePoints(feed)
    if(points.length<40||feed.status!=='ok')continue
    const values=points.map(p=>p[1]),split=Math.floor(points.length*.7)
    for(const rule of Object.keys(rules)){
      const o=options(rule,10,priceIds.has(feed.id)?10:0)
      const dev=evidence(evaluate(points,values,o,false,11,split-2))
      const trial={feedId:feed.id,rule,fee:o.fee,title:label(feed,o),href:href(feed.id,o),...dev}
      if(includeLater)trial.holdout=evidence(evaluate(points,values,o,false,split,points.length-2))
      trials.push(trial)
    }
  }
  // Both families include *every* attempted rule, even the ones never shown.
  adjust(trials)
  if(includeLater){
    adjust(trials.map(t=>t.holdout))
    for(const t of trials)t.holdout.verdict=verdict(t.holdout)
  }
  const candidates=trials.filter(c=>c.events>=8&&c.events<c.n&&c.lift>0)
  candidates.sort((a,b)=>a.adjustedP-b.adjustedP||b.lift-a.lift||b.events-a.events||a.feedId-b.feedId)
  for(const c of candidates){
    c.band=posteriorBand(c.hits,c.events)
    if(includeLater){
      const h=c.holdout
      h.band=h.events?posteriorBand(h.hits,h.events):null
    }
  }
  return {tested:trials.length,candidates,saved:savedTests().length,...(includeLater?{trials}:{}),
    confirmed:candidates.filter(c=>includeLater?c.holdout.confirmed:c.confirmed).length}
}
export function hypothesisSummary(feeds){return screen(feeds,false)}
export function validatedHypotheses(feeds){return screen(feeds,true)}

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const num=(n,d=1,sign=false)=>n.toLocaleString('da-DK',{maximumFractionDigits:d,minimumFractionDigits:d,signDisplay:sign?'exceptZero':'auto'})
const pct=(n,d=1,sign=false)=>n==null?'–':num(100*n,d,sign)+' %'
const pp=n=>n==null?'–':num(100*n,1,true)+' pp.'
const pValue=n=>n<.001?'&lt; 0,001':num(n,3)
const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')
const date=t=>new Date(t).toLocaleDateString('da-DK',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const selected=(a,b)=>a===b?' selected':''
const item=(a,b,text)=>'<option value="'+esc(a)+'"'+selected(a,b)+'>'+esc(text)+'</option>'
const tone=x=>x==null?'':x>0?'ht-pos':x<0?'ht-neg':''

// For integer Beta parameters the CDF is a binomial upper tail. Invert it
// directly for a central interval under a Beta(1,1) prior and Bernoulli data.
export function posteriorBand(hits,events){
  if(!Number.isInteger(hits)||!Number.isInteger(events)||hits<0||hits>events)throw new Error('Ugyldige træftal.')
  const n=events+1
  const quantile=q=>{
    let lo=0,hi=1
    for(let i=0;i<36;i++){
      const x=(lo+hi)/2
      let sum=0,logTerm=n*Math.log1p(-x)
      for(let j=1;j<=n;j++){
        logTerm+=Math.log((n-j+1)/j)+Math.log(x)-Math.log1p(-x)
        if(j>hits)sum+=Math.exp(logTerm)
      }
      if(sum<q)lo=x
      else hi=x
    }
    return (lo+hi)/2
  }
  return [quantile(.05),quantile(.95)]
}

function exportTest(feed,o,run,phase){
  const iso=n=>new Date(n).toISOString()
  const fields=['serie_id','signalregel','tilbageblik','retning','gebyr_bp','periode','beslutning_utc',
    'start_utc','slut_utc','signal','ændring','træf',...(run.price?['netto_indeks','køb_behold_indeks']:['træf_pct','alle_pct']),
    ...(phase==='follow'?['måling_utc','startværdi','slutværdi','start_registreret_utc','slut_registreret_utc']:[])]
  const rows=run.rows.map(r=>[feed.id,o.rule,o.lookback,o.direction,run.price?o.fee:'',phase,iso(r.time),iso(r.entry),
    iso(r.exit),+r.trigger,r.actual,r.trigger?+r.match:'',r.curve,r.reference,
    ...(phase==='follow'?[iso(r.observed),r.entryValue,r.exitValue,iso(r.entryRecorded),iso(r.exitRecorded)]:[])])
  const csv=[fields,...rows].map(row=>row.map(v=>typeof v==='number'?String(v).replace('.',','):v).join(';')).join('\r\n')
  download('QuantAtlas-'+feed.id+'-'+o.rule+'-'+phase+'.csv','\ufeff'+csv,'text/csv')
}

function drawChart(container,run,feed){
  const {price,rows}=run
  const w=680,h=176
  const values=rows.flatMap(r=>[r.curve,r.reference]).filter(Number.isFinite)
  const min=price?Math.floor(Math.min(100,...values)-.2):0
  const max=price?Math.ceil(Math.max(100,...values)+.2):100
  const x=i=>w*i/Math.max(1,rows.length-1)
  const y=v=>h-(v-min)/(max-min)*h
  const path=key=>rows.map((r,i)=>r[key]==null?'':(i&&rows[i-1][key]!=null?'L':'M')+x(i)+' '+y(r[key])).join(' ')
  container.innerHTML=`
    <div class="ht-legend"><b>${price?'Netto · indeks 100':'Træf siden start'}</b><span>${price?'Køb og behold':'Alle intervaller'}</span></div>
    <div class="ht-drawing">
      <div>${[max,(min+max)/2,min].map(n=>'<span>'+num(n,1)+'</span>').join('')}</div>
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${price?'Formueindeks efter handelsomkostninger':'Løbende træfprocenter'}. Vælg et interval på skyderen for at se tallene.">
        ${[0,h/2,h].map(v=>'<path stroke="#dbe4ed" d="M0 '+v+'H'+w+'"/>').join('')}
        <path stroke="#76899d" stroke-width="2" stroke-dasharray="5 4" fill="none" d="${path('reference')}"/>
        <path stroke="#087669" stroke-width="2.6" stroke-linejoin="round" fill="none" d="${path('curve')}"/>
        <line y1="0" y2="${h}" stroke="#0c2539" stroke-dasharray="2 3"/>
        <circle r="4" fill="#087669" stroke="#fff" stroke-width="2"/>
      </svg>
    </div>
    <input type="range" min="0" max="${rows.length-1}" value="${rows.length-1}" aria-label="Undersøg interval">
    <div class="ht-ends"><span>${stamp(rows[0].exit)}</span><span>${stamp(rows.at(-1).exit)} UTC</span></div>
    <div class="ht-inspector" aria-live="polite"></div>`
  const $=s=>container.querySelector(s), slider=$('input'), svg=$('svg')
  function inspect(i){
    const row=rows[i]
    slider.value=String(i)
    for(const k of ['x1','x2'])$('line').setAttribute(k,x(i))
    const dot=$('circle')
    dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(row.curve??min))
    dot.style.display=row.curve==null?'none':''
    const status=row.trigger?(row.match?'Træf':'Forkert retning'):'Intet signal'
    slider.setAttribute('aria-valuetext',stamp(row.exit)+' UTC · '+status)
    const v=n=>n==null?'–':num(n,2)+(price?'':' %')
    const changeUnit=feed.unit==='%'?'procentpoint':feed.unit||''
    $('.ht-inspector').innerHTML=`<b>${status} · ${num(row.actual,4,true)} ${esc(changeUnit)}</b>
      <span>${v(row.curve)} mod ${v(row.reference)}</span>
      <small>Beslutning ${stamp(row.time)}. Målt fra ${stamp(row.entry)} til ${stamp(row.exit)} UTC.</small>
      ${row.exitRecorded?`<small>Først registreret i arkivet ${stamp(row.entryRecorded)} og ${stamp(row.exitRecorded)} UTC.</small>`:''}`
  }
  slider.oninput=()=>inspect(+slider.value)
  svg.onclick=e=>{
    const rect=svg.getBoundingClientRect()
    inspect(Math.min(rows.length-1,Math.max(0,Math.round((e.clientX-rect.left)/rect.width*(rows.length-1)))))
  }
  inspect(rows.length-1)
}

export function mount(root,ctx){
  const all=ctx.status?.feeds||[]
  const eligible=all.filter(f=>usablePoints(f).length>=40)
  const [id,rule,n,fee,dir,tab]=ctx.parts||[]
  const requested=all.find(f=>f.id===Number(id))
  const view=document.createElement('section')
  view.className='ht-view'
  root.replaceChildren(view)
  if(!eligible.length){
    view.innerHTML='<div class="ht-panel"><h3>Historikken er for kort</h3><p>En test kræver mindst 40 sammenhængende målinger.</p><a href="#marked/kildestatus">Tjek kilder</a></div>'
    return
  }
  const fallback=eligible.find(f=>f.id===15)||eligible[0]
  if(id&&!eligible.includes(requested)){
    view.innerHTML=`<div class="ht-panel"><h3>${requested?esc(requested.label):'Serien er utilgængelig'}</h3>
      <p>En test kræver mindst 40 sammenhængende målinger. ${requested?'Serien har '+usablePoints(requested).length+'.':''}</p>
      <a href="#radar/test/${fallback.id}">Prøv ${esc(fallback.label)} →</a></div>`
    return
  }
  let feed=requested||fallback
  let o=options(Object.hasOwn(rules,rule)?rule:'momentum',[10,20,30].includes(+n)?+n:10,
    fees.includes(+fee)?+fee:10,dir==='down'?'down':'up')
  let phase=['dev','follow'].includes(tab)?tab:'test',saved=savedTests(),current,result
  const route=()=>href(feed.id,o)+(phase==='test'?'':'/'+phase)
  function rememberView(){
    if(location.hash.startsWith('#radar/test'))history.replaceState(history.state,'',route())
  }
  const summary=validatedHypotheses(checkedFeeds(ctx.status))
  const controller=new AbortController(),updates=new Map()
  const cutoff=Math.min(ctx.status?.now??Infinity,Date.now())
  const $=s=>view.querySelector(s)
  view.innerHTML=`
    <div class="ht-panel ht-config">
      <div class="ht-header"><h3>Byg en hypotese</h3><button data-ht-save></button></div>
      <div class="ht-controls">
        <label>Måleserie<select name="feed">${eligible.map(f=>item(f.id,feed.id,f.label)).join('')}</select></label>
        <label>Signal<select name="rule">${Object.entries(rules).map(([v,[s]])=>item(v,o.rule,s)).join('')}</select></label>
        <label>Tilbageblik<select name="lookback"></select></label>
        <label>Forventning<select name="direction">${item('up',o.direction,'Stigning')+item('down',o.direction,'Fald')}</select></label>
        <label>Handelsgebyr<select name="fee">${fees.map(f=>item(f,o.fee,f+' bp')).join('')}</select></label>
      </div>
      <p class="ht-sentence"></p>
      <div role="status" class="ht-notice"></div>
    </div>
    <div class="ht-grid">
      <div class="ht-panel ht-result">
        <div class="ht-header"><h3>Historisk test</h3><div class="ht-switch">
          <button data-ht-phase="dev">Udvikling</button><button data-ht-phase="test">Test</button>
          <button data-ht-phase="follow">Opfølgning</button></div></div>
        <div class="ht-summary"></div>
        <div class="ht-chart"></div>
        <div class="ht-analysis"></div>
        <div class="ht-links"></div>
      </div>
      <div class="ht-rail">
        <div class="ht-panel ht-saved" aria-live="polite"></div>
        <div class="ht-panel ht-suggestions"><h3>Forslag fra historikken</h3>
          <p>${summary.tested} kombinationer af serier og regler. Kun udviklingsperioden afgør rækkefølgen. Testen viser, hvordan det gik bagefter.</p>
          <div class="ht-count"><b>${summary.confirmed} af ${summary.candidates.length} forslag</b> består kontrollen i testperioden</div>
          ${summary.candidates.slice(0,4).map(c=>`<a href="${c.href}"><b>${esc(c.title)}</b>
          <span>Udvikling · ${c.hits}/${c.events} træf</span><strong>${pp(c.lift)}</strong>
          <span>Test · ${c.holdout.events?c.holdout.hits+'/'+c.holdout.events+' træf':'ingen signaler'}</span><strong>${pp(c.holdout.lift)}</strong>
          <small>${c.holdout.verdict}${c.holdout.events?' · Holm p '+pValue(c.holdout.adjustedP):''}</small></a>`).join('')||'<p>Ingen forslag med tilstrækkelig historik.</p>'}
          <small>Op til fire forslag med mindst otte signaler og positiv forskel i udviklingsperioden. Rangeringen følger den korrigerede p-værdi og derefter forskellen i procentpoint. Testen kræver Holm p på højst 0,05 og mindst otte intervaller både med og uden signal.</small>
        </div>
      </div>
    </div>`
  function controls(){
    const count=usablePoints(feed).length
    const windows=[10,20,30].filter(v=>v+30<=count)
    if(!windows.includes(o.lookback))o.lookback=10
    $('[name=lookback]').innerHTML=windows.map(v=>item(v,o.lookback,v+' trin')).join('')
    const price=priceIds.has(feed.id)&&o.direction==='up'
    $('[name=fee]').disabled=!price
    if(!price)o.fee=0
    $('[name=fee]').value=String(o.fee)
    $('.ht-sentence').innerHTML=`<b>Når ${rules[o.rule][1](o.lookback)},</b> ${o.direction==='up'?'stiger':'falder'} værdien så oftere fra den næste måling til den efterfølgende?`
    current=saved.find(item=>href(item.id,item)===href(feed.id,o))
    if(!current&&phase==='follow')phase='test'
    $('[data-ht-save]').textContent=current?'Fjern fra gemte':'Gem hypotese'
    $('[data-ht-phase=follow]').hidden=!current
    result=testHypothesis(feed,o)
    renderSaved()
    show()
  }
  function followStatus(t){
    const data=updates.get(t)
    if(!data)return 'Afventer nye målinger'
    if(data.error)return 'Kunne ikke hente hele arkivet'
    if(data.loading)return 'Henter arkiv …'
    const {follow:s,pending,changed,partial,skipped}=data
    const count=s?s.events?s.hits+' af '+s.events+' træf':'Ingen signaler endnu':'Afventer nye målinger'
    return [count,pending&&pending+(pending===1?' uafsluttet':' uafsluttede'),skipped&&skipped+' sprunget over',
      changed&&'Stoppet ved ændret serie',partial&&'Delvis historik'].filter(Boolean).join(' · ')
  }
  function renderSaved(){
    result.follow=updates.get(current)?.follow
    const panel=$('.ht-saved')
    panel.hidden=!saved.length
    panel.innerHTML='<h3>Gemte hypoteser</h3><p>Opfølgningen bruger arkivets første registreringer efter lagring. Senere rettelser ændrer ikke tidligere udfald.</p>'+saved.map(t=>{
      const series=eligible.find(f=>f.id===t.id)
      return `<div><a href="${href(t.id,t)}/follow">${series?esc(label(series,t)):'Serie '+t.id}
        <small>${date(t.since)} · ${followStatus(t)}${t.fee?' · '+t.fee+' bp':''}</small></a>
        <button data-ht-remove="${t.id}" aria-label="Fjern gemt hypotese ${esc(series?label(series,t):t.id)}">×</button></div>`
    }).join('')
  }
  async function loadArchive(){
    const tests=saved.filter(t=>t.since<cutoff)
    if(!tests.length)return
    tests.forEach(t=>updates.set(t,{loading:true}))
    try{
      const {openHistory}=await import('./history-store.mjs')
      const archive=await openHistory({signal:controller.signal})
      const data=await forwardTests(tests,archive,cutoff)
      tests.forEach((t,i)=>updates.set(t,data[i]))
    }catch{
      tests.forEach(t=>updates.set(t,{error:true}))
    }
    if(controller.signal.aborted)return
    renderSaved()
    if(phase==='follow')show()
  }
  function show(){
    for(const button of view.querySelectorAll('[data-ht-phase]'))
      button.setAttribute('aria-pressed',String(button.dataset.htPhase===phase))
    const s=result[phase]
    const forward=phase==='follow',data=updates.get(current)
    $('.ht-result h3').textContent=forward?'Opfølgning fra arkivet':'Historisk test'
    const main=$('.ht-summary'),chart=$('.ht-chart'),analysis=$('.ht-analysis')
    chart.replaceChildren();analysis.replaceChildren()
    const {id}=feed
    const toLab=priceIds.has(id)&&result.count>=80?'#lab/'+id+'/momentum/'+o.lookback+'/'+o.fee+'/100/0':''
    $('.ht-links').innerHTML=`<button data-ht-record>Notér i journal</button>
       ${s?'<button data-ht-csv>Hent CSV</button>':''}
       <a href="#radar/afvigelser/${id}">Se afvigelser</a>
       <a href="#radar/replay/${id}">Genspil</a>
       <a href="${toLab||'#lab'}">${toLab?'Sammenlign med momentum i Quant Lab':'Åbn Quant Lab'} →</a>`
    const followText=forward?`<p>Gemt ${stamp(current.since)} UTC${data?.last?' · Arkiv til '+stamp(data.last)+' UTC':''}</p>
      <p class="${data?.partial||data?.changed||data?.error?'ht-warn':''}">${followStatus(current)}</p>`:''
    const followMethod='<p>Ved en ny måling efter lagring tager vi én beslutning pr. dataudtræk ud fra den seneste måling. Vi bedømmer retningen mellem de næste to målinger med tidspunkter efter beslutningen. Begge værdier låses, første gang arkivet registrerer dem fra en aktiv kilde.</p><p>Ufuldstændige kursserier og gentagne signaler for samme fremtidige interval springes over. En ændring af serien stopper opfølgningen. Der beregnes ingen afkast eller gebyrer.</p>'
    if(!s){
      main.innerHTML=followText+followMethod
      return
    }
    const trial=!forward&&o.lookback===10&&o.direction==='up'&&summary.trials.find(c=>c.feedId===id&&c.rule===o.rule)
    const stats=phase==='test'?trial?.holdout:trial
    const metric=(title,val,t)=>'<div><span>'+title+'</span><b class="'+tone(t)+'">'+val+'</b></div>'
    const dates=date(s.rows[0].time)+' – '+date(s.rows.at(-1).exit)
    main.innerHTML=`${followText}<p>${dates} · ${s.rows.length} intervaller${feed.status!=='ok'?' · Forsinket kilde':''}</p>
      <div class="ht-metrics">${metric('Træf',s.events?s.hits+' / '+s.events:'–')+metric('Træfprocent',pct(s.rate))+metric('Alle intervaller',pct(s.baseline))+metric('Forskel',pp(s.lift),s.lift)}</div>
      ${s.price?'<p><b>Netto '+pct(s.net,2,true)+'</b> · Køb og behold '+pct(s.buyHold,2,true)+' · '+s.trades+' handler</p>':''}
      ${phase==='test'&&result.dev.events?'<p>Til sammenligning gav udviklingsperioden '+result.dev.hits+' af '+result.dev.events+' træf ('+pct(result.dev.rate)+'). Forskellen var '+pp(result.dev.lift)+'</p>':''}
      ${s.events<8?'<p class="ht-warn">'+(s.events?'Færre end otte signaler. Ét udfald kan flytte resultatet markant.':'Ingen signaler i perioden. Træfprocenten kan ikke beregnes.')+'</p>':
        s.rows.length-s.events<8?'<p class="ht-warn">Færre end otte intervaller uden signal. Sammenligningsgrundlaget er spinkelt.</p>':''}
      ${stats&&s.events&&s.events<s.rows.length?`<p class="ht-check"><b>${stats.verdict||'Kontrol i udviklingsperioden'}</b>
        <span>Fisher p ${pValue(stats.p)} · Holm p ${pValue(stats.adjustedP)} efter ${summary.tested} forsøg</span></p>`:
        !stats&&!forward?'<p>Dette valg indgår ikke i den korrigerede sammenligning.</p>':''}`
    drawChart(chart,s,feed)
    const [low,high]=s.events?posteriorBand(s.hits,s.events):[]
    analysis.innerHTML=`${s.events?`<div class="ht-bayes"><b>Bayesiansk træfestimat · ${pct(s.posterior)}</b>
      <p>90 % af modellens sandsynlighedsmasse for træfraten ligger mellem ${pct(low)} og ${pct(high)}.</p>
      <p>En ensartet startfordeling Beta(1, 1) opdateres til Beta(${s.hits+1}, ${1+s.events-s.hits}). Modellen antager uafhængige udfald. Ved afhængighed kan intervallet blive for snævert.</p></div>`:''}
      <details><summary>Sådan er testen beregnet</summary>
      ${forward?followMethod:`<p>De første 70 % af seriens ${result.count} målinger bruges til udvikling. De sidste 30 % er testperioden. Et signal ved t bedømmes på ændringen fra t + 1 til t + 2. Intervaller, der krydser grænsen mellem perioderne, er udeladt.</p>
      <p>Vi undersøger fire regler med ti målingers tilbageblik og forventet stigning på hver aktiv serie med nok data. <a href="https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.fisher_exact.html" target="_blank" rel="noopener">Fishers ensidede test</a> sammenligner andelen af stigninger med og uden signal.
      <a href="https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html" target="_blank" rel="noopener">Holms metode</a> korrigerer p-værdierne for alle ${summary.tested} kombinationer i hver periode, også de fravalgte.</p>
      <p>Kontrollen kræver en positiv forskel, korrigeret p højst 0,05 og mindst otte intervaller både med og uden signal. Tidsmæssig afhængighed kan gøre p-værdierne upålidelige. Gentagen justering efter testresultater svækker den uafhængige kontrol.</p>
      <p>Det aktuelle dataudtræk kan være revideret. Tidspunkterne viser måleperioder og kan ligge før offentliggørelsen.</p>`}
      <p>Træfprocenten er andelen af signaler med den valgte retning. Referencen bruger alle intervaller i samme periode. Uændrede værdier tæller som fejl. Forskellen måles i procentpoint (pp.). Grafen giver alle intervaller samme bredde og viser værdien ved slutningen af hvert interval.</p>
      ${s.price?`<p>Ved signal er hele beløbet investeret, ellers står det kontant uden rente. Strategien og køb og behold starter ved indeks 100 og betaler ${o.fee} basispoint pr. køb og salg, også ved afsluttende salg. Ét basispoint er 0,01 %. Der indgår ingen særskilte kursspænd eller skat. Quant Lab har et andet starttidspunkt.</p>`:
        forward?'':'<p>Her testes kun retningen. Afkast og gebyrer beregnes kun ved forventet stigning for udvalgte positive valuta- og kryptokurser.</p>'}</details>`
  }
  function save(list){
    try{
      localStorage.setItem(storeKey,JSON.stringify(list))
      saved=list
      window.dispatchEvent(new Event('radar:hypotheses'))
      return true
    }catch{
      $('.ht-notice').textContent='Kunne ikke gemme lokalt i browseren.'
      return false
    }
  }
  $('.ht-controls').onchange=e=>{
    const f=$('[name=feed]')
    feed=eligible.find(item=>item.id===Number(f.value))
    if($('[name=fee]').disabled)$('[name=fee]').value='10'
    o=options($('[name=rule]').value,+$('[name=lookback]').value,+$('[name=fee]').value,$('[name=direction]').value)
    phase='test'
    $('.ht-notice').textContent=''
    controls()
    rememberView()
  }
  view.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.htPhase){phase=button.dataset.htPhase;show();rememberView();return}
    if(button.hasAttribute('data-ht-csv')){exportTest(feed,o,result[phase],phase);return}
    if(button.hasAttribute('data-ht-record')){
      const s=result[phase]
      const name={dev:'Udvikling',test:'Test',follow:'Siden lagring'}[phase]
      const body=[$('.ht-sentence').textContent,
        s?name+' · '+stamp(s.rows[0].time)+' – '+stamp(s.rows.at(-1).exit)+' UTC. '+(s.events?s.hits+' af '+s.events+' træf.':'Ingen signaler.')+' Alle intervaller '+pct(s.baseline)+'. Forskel '+pp(s.lift)+'.':'',
        phase==='follow'?'Gemt '+stamp(current.since)+' UTC · '+followStatus(current):$('.ht-check')?.textContent.trim(),
        s?.price?'Netto '+pct(s.net,2,true)+' mod køb og behold '+pct(s.buyHold,2,true)+' med '+o.fee+' bp pr. handel.':'',
        Number.isFinite(ctx.status?.now)?'Dataudtræk '+stamp(ctx.status.now)+' UTC.':'',route()].filter(Boolean).join('\n')
      ctx.record({title:label(feed,o),feedId:feed.id,body,href:route()})
      return
    }
    if(!button.hasAttribute('data-ht-save')&&!button.hasAttribute('data-ht-remove'))return
    const remove=button.hasAttribute('data-ht-remove')?saved[Array.from(view.querySelectorAll('[data-ht-remove]')).indexOf(button)]:current
    const registration={...o,id:feed.id,label:feed.label,unit:feed.unit,kind:feed.kind,seriesType:feed.seriesType,
      since:Math.max(result.last,Date.now(),ctx.status?.now??0)}
    const update=remove?saved.filter(t=>t!==remove):[registration,...saved]
    if(!save(update))return
    if(remove&&remove===current)phase='test'
    $('.ht-notice').textContent=remove?'Hypotesen er fjernet.':'Gemt i denne browser. Nye målinger evalueres ved næste besøg.'
    controls()
    rememberView()
    $('[data-ht-save]').focus({preventScroll:true})
  }
  loadArchive()
  controls()
  return ()=>controller.abort()
}
