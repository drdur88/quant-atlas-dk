import {runPortfolio} from './portfolio-engine.mjs'
import {analyzeRegimes} from './regimes.mjs'
import {runLab} from './lab-engine.mjs'
import {signedReturn} from './xai-display.mjs'
import {drawLabChart} from './lab-chart.mjs?v=2'

const $=s=>document.querySelector(s)
const root=$('#research')
const iso=t=>t==null?'':new Date(t).toISOString()
const num=(n,d=2)=>n==null?'–':n.toLocaleString('da-DK',{minimumFractionDigits:d,maximumFractionDigits:d})
const field=(id,label,items,selected)=>`<label>${label}<select id="${id}">${Object.entries(items).map(([k,v])=>`<option value="${k}" ${String(selected)===k?'selected':''}>${v}</option>`).join('')}</select></label>`
const stat=(title,value,cls='')=>`<div><span>${title}</span><strong class="${cls}">${value}</strong></div>`
const chartTitle=(title,sub)=>`<div><h2>${title}</h2><p>${sub}</p></div>`
const row=(name,val)=>`<div class="res-line"><span>${name}</span><strong>${val}</strong></div>`
const info=(title,html)=>()=>show(`<h2 id="modalTitle">${title}</h2>${html}`)
const caveat='Simuleringen bygger på et kort historisk udsnit. Der sendes ingen ordrer.'
let resize
export function closeResearch(){
  resize?.disconnect()
  root.replaceChildren()
  root.onchange=root.onclick=root.oninput=null
}
export function openResearch(ctx){
  ctx.download.disabled=false
  if(ctx.view==='portefolje')return portfolio(ctx)
  if(ctx.view==='regimer')return regimes(ctx)
  explain(ctx)
}
function portfolio({series,formatTime,pct,tone,saveCSV,guide,download,fields,savePrefs,readPrefs,restore,difference}){
  const assets=[15,92].map(id=>series.find(s=>s.id===id))
  const names={minvar:'Minimumsvarians',inverse:'Invers volatilitet',equal:'Lige vægt'}
  const settings={method:'minvar',lookback:30,rebalance:12,cap:75,fee:10}
  const date=t=>formatTime(t,true)
  guide.onclick=info('Sådan testes porteføljen',`<p>BTC/USD fra Coinbase og ETH/USD fra Kraken sammenlignes på fælles, sammenhængende timelukninger. De første 60 observationer bruges som historik. Et mål beregnet ved én timelukning bruges ved den næste.</p>
  <h3>Tre fordelinger</h3><p>Minimumsvarians finder den fordeling, der giver lavest estimeret varians under grænsen pr. aktiv. For at dæmpe støj reduceres den estimerede kovarians mellem aktiverne med 20 %. De viste korrelationer er ujusterede.</p>
  <p>Invers volatilitet giver størst vægt til aktivet med lavest standardafvigelse. Lige vægt starter hver ny periode med 50 % i hvert aktiv. Ved et loft på 50 % bliver alle tre metoder derfor ens.</p>
  <h3>Risiko og gebyrer</h3><p>Vægtene ændrer sig med kurserne mellem rebalanceringer. Loftet gælder ved hver ny fordeling. Porteføljen er fuldt investeret uden gearing eller korte positioner. Begge kurver betaler samme sats på hele det handlede beløb, også ved start og afslutning. Ét basispunkt er 0,01 %.</p>
  <p>Tallene for risiko bruger timeafkast i det valgte vindue. CSV viser vægte ved starten af hvert interval og formue efter intervallet. Tider er i UTC, og afkast og vægte er angivet som decimaltal.</p>`)
  root.innerHTML=`<div class="lab-panel lab-config settings">
    ${field('pMethod','Fordeling',names,'minvar')}
    ${field('pWindow','Tilbageblik',{20:'20 timer',30:'30 timer',40:'40 timer'},30)}
    ${field('pStep','Rebalancering',{1:'Hver time',6:'Hver 6. time',12:'Hver 12. time',24:'Hvert døgn'},12)}
    ${field('pCap','Loft pr. aktiv',{50:'50 %',60:'60 %',75:'75 %',100:'100 %'},75)}
    ${field('pFee','Gebyr pr. handel',{0:'0 bp',2:'2 bp',5:'5 bp',10:'10 bp',25:'25 bp',50:'50 bp'},10)}
  </div>
  <div class="p-summary"><p id="pHint"></p><button id="pReset">Nulstil</button></div>
  <div id="pOutput"></div>`
  const defaults=fields(root)
  restore(root,readPrefs('portfolio'))
  $('#pReset').onclick=()=>{restore(root,defaults);refresh()}
  let result,mode='return'
  function draw(){
    if(result&&$('#pPlot'))drawLabChart($('#pPlot'),result.rows,mode,true,'Lige vægt')
  }
  function refresh(){
    resize?.disconnect()
    Object.assign(settings,{method:$('#pMethod').value,lookback:+$('#pWindow').value,rebalance:+$('#pStep').value,cap:+$('#pCap').value,fee:+$('#pFee').value})
    try{
      if(assets.includes(undefined))throw Error('Begge USD-serier skal have mindst 80 sammenhængende fælles timekurser.')
      result=runPortfolio(assets,settings)
    }catch(e){
      download.disabled=true
      $('#pOutput').innerHTML='<div class="lab-panel"><h2>Historikken er for kort</h2><p>Porteføljen kræver mindst 80 fælles timelukninger for BTC/USD og ETH/USD.</p><div class="lab-path"><a href="#marked/kildestatus/15">Tjek Coinbase</a><a href="#marked/kildestatus/92">Tjek Kraken</a><a href="#lab">Test en enkelt serie</a></div></div>'
      return
    }
    const {rows,stats:s,correlation,volatility,asOf}=result
    const w=rows.at(-1).targets, turns=rows.filter(r=>r.rebalance).reverse()
    const heading=names[settings.method]
    const saved=savePrefs('portfolio',fields(root))
    $('#pHint').textContent=(settings.cap===50?'Med et loft på 50 % giver alle metoder samme fordeling.':{
      minvar:'Vægtene vælges for at mindske porteføljens samlede udsving.',
      inverse:'Aktivet med de mindste udsving får størst vægt, op til loftet.',
      equal:'Ved hver rebalancering fordeles kapitalen ligeligt. Begge kurver viser derfor samme resultat.'
    }[settings.method])+(saved?' Valgene huskes i denne browser.':'')
    $('#pOutput').innerHTML=`<div class="res-grid">
    <section class="lab-panel p-weights">
    ${chartTitle('Seneste målfordeling',date(asOf)+' UTC')}
    <div class="donut" style="--btc:${w[0]*100}%" aria-hidden="true"><div><b>2</b><span>aktiver</span></div></div>
    ${row('<i class="res-dot"></i>BTC / USD',pct(w[0],false,1))}
    ${row('<i class="res-dot eth"></i>ETH / USD',pct(w[1],false,1))}
    <div class="p-risk"><h3>Risiko ved beslutningen</h3>
    ${row('Korrelation',num(correlation[0][1]))}
    ${row('Timevolatilitet · BTC',pct(volatility[0],false))}
    ${row('Timevolatilitet · ETH',pct(volatility[1],false))}</div>
    <div class="lab-path"><a href="#lab/15">Test BTC/USD</a><a href="#lab/92">Test ETH/USD</a></div>
    </section>
    <section class="lab-panel p-main">
    <div class="lab-top">${chartTitle(heading,date(rows[0].time)+' – '+date(rows.at(-1).time)+' UTC')}<span class="lab-badge">Simulering</span></div>
    <div class="res-stats" aria-live="polite">${stat('Nettoafkast',pct(s.total),tone(s.total))}${stat('Lige vægt',pct(s.buyHold))}${stat('Største fald',pct(s.maxDD,false))}${stat('Gebyrer',pct(s.cost,false))}</div>
    <div class="lab-difference${s.total-s.buyHold<-.00005?' below':''}" role="status">${difference(s.total,s.buyHold,'lige vægt')}</div>
    <div class="lab-top lab-plot-top"><div class="res-switch"><button data-pmode="return" aria-pressed="${mode==='return'}">Afkast</button><button data-pmode="dd" aria-pressed="${mode==='dd'}">Drawdown</button></div>
    <div class="lab-key"><span>Portefølje</span><span class="equal-key">Lige vægt</span></div></div>
    <div id="pPlot"></div>
    <p>${rows.length-1} timer · ${turns.length} fordelinger · ${num(s.turnover,1)} × omsætning inklusive start og slut.</p>
    </section></div>
    <section class="lab-panel res-bottom">${chartTitle('Historiske fordelinger','Målvægte ved hver rebalancering. Alle tidspunkter vises i UTC.')}
    <div class="res-table" role="region" aria-label="Historiske målinger" tabindex="0"><table><thead><tr><th>Beslutning</th><th>Rebalancering</th><th>Fordeling</th><th>BTC</th><th>ETH</th></tr></thead><tbody>${turns.map(r=>`<tr><td>${date(r.decisionTime)}</td><td>${date(r.entryTime)}</td><td><div class="weight-bar"><i style="width:${r.targets[0]*100}%"></i></div></td><td>${pct(r.targets[0],false,1)}</td><td>${pct(r.targets[1],false,1)}</td></tr>`).join('')}</tbody></table></div></section>
    <p class="res-foot">${assets.some(a=>a.status!=='ok')?'En af serierne er forsinket. Seneste fælles historik vises. ':''}BTC/USD · Coinbase og ETH/USD · Kraken. ${caveat}</p>`
    draw()
    resize=new ResizeObserver(draw);resize.observe($('#pPlot'))
    download.disabled=false
  }
  root.onchange=refresh
  root.onclick=e=>{
    if(!e.target.dataset.pmode)return
    mode=e.target.dataset.pmode
    for(const b of root.querySelectorAll('[data-pmode]'))b.setAttribute('aria-pressed',String(b.dataset.pmode===mode))
    draw()
  }
  download.onclick=()=>saveCSV('QuantLab-BTC-ETH-'+settings.method,
    ['slut_utc','beslutning_utc','start_utc','metode','vindue','interval','loft_pct','gebyr_bp','rebalancering','maal_BTC','maal_ETH','vaegt_BTC','vaegt_ETH','formue','lige_vaegt','drawdown','drawdown_lige','gebyr','gebyr_lige','omsaetning'],
    result.rows.map(r=>[iso(r.time),iso(r.decisionTime),iso(r.entryTime),settings.method,settings.lookback,settings.rebalance,settings.cap,settings.fee,+r.rebalance,...r.targets,...r.weights,r.equity,r.benchmark,r.drawdown,r.benchmarkDD,r.fee,r.benchmarkFee,r.turnover]))
  refresh()
}

const seriesPicker=ctx=>field('rAsset','Kursserie',Object.fromEntries(ctx.series.map(s=>[s.id,ctx.instruments.get(s.id)])),ctx.asset.value)
const trendName={up:'Optrend',flat:'Sidelæns',down:'Nedtrend'}
const trendColor={up:'#008974',flat:'#aab9ca',down:'#cf5565'}
const flag=r=>r.anomaly==='high'?'Højt afkast':r.anomaly==='low'?'Lavt afkast':r.z==null?'Ukendt':'Inden for ±2'
const indexControl=()=>`<div class="res-time"><button id="prevTime" aria-label="Forrige observation">‹</button><input type="range" id="rTime" min="0" aria-label="Historisk tidspunkt"><button id="nextTime" aria-label="Næste observation">›</button><button id="lastTime">Seneste</button></div>`
function slider(rows,update,start=rows.length-1){
  const input=$('#rTime')
  const choose=i=>{
    input.value=String(i)
    $('#prevTime').disabled=+input.value===0
    $('#lastTime').disabled=$('#nextTime').disabled=+input.value===rows.length-1
    update(+input.value)
  }
  input.max=String(rows.length-1)
  input.oninput=()=>choose(+input.value)
  $('#prevTime').onclick=()=>choose(+input.value-1)
  $('#nextTime').onclick=()=>choose(+input.value+1)
  $('#lastTime').onclick=()=>choose(rows.length-1)
  choose(start)
  return choose
}
function regimes(ctx){
  const {asset,series,formatTime,pct,tone,saveCSV,guide,download}=ctx
  root.innerHTML=`<div class="lab-panel settings lab-config r-settings">${seriesPicker(ctx)}<p>Hver måling sammenlignes med tidligere afkast i samme serie. Træk i tidslinjen, eller vælg et udsving i tabellen.</p></div>
    <div class="res-grid regime-layout">
    <section class="lab-panel"><div class="lab-top"><h2 id="rName"></h2><span class="lab-badge">Historik</span></div>
    <div class="regime-key"><span>Optrend</span><span>Sidelæns</span><span>Nedtrend</span><span>Afvigelse</span></div>
    <div id="rPlot"></div>${indexControl()}<div id="eventJump" hidden><button id="jumpPast">Forrige afvigelse</button><button id="jumpBig">Største afvigelse</button><button id="jumpFuture">Næste afvigelse</button></div></section>
    <section class="lab-panel" id="rReadout" aria-live="polite"></section></div>
    <section class="lab-panel res-bottom"><h2 id="outlierTitle"></h2><p>Afkast mindst to standardafvigelser fra gennemsnittet af de foregående 20 afkast.</p><div id="events" class="res-table" role="region" aria-label="Historiske målinger" tabindex="0"></div></section>
    <p class="res-foot" id="rNote"></p>`
  guide.onclick=info('Markedsregimer og afvigelser',`<p>Hver markering beskriver en afsluttet periode. En periode er en time for krypto eller afstanden mellem to offentliggjorte valutakurser.</p>
    <h3>Trend</h3><p>Vi summerer de sidste 20 logaritmiske afkast og dividerer med deres stikprøvestandardafvigelse ganget med √20. En score fra +1 angiver optrend og en score på −1 eller lavere angiver nedtrend. Resten vises som sidelæns. Ved konstant bevægelse bruges retningen alene.</p>
    <h3>Volatilitet</h3><p>Vi sammenligner standardafvigelsen af de seneste 20 simple afkast med de foregående 20. Et forhold på mindst 1,5 markeres som forhøjet. Første måling kræver 41 kurser.</p>
    <h3>Afvigelser</h3><p>Z-scoren viser, hvor langt periodens afkast ligger fra gennemsnittet af de 20 tidligere afkast, målt i standardafvigelser. Ved nul spredning vises ingen z-score. Markedsblik beregner en separat z-score på selve kursniveauet. Et udsving forklarer hverken årsag eller fremtidig retning.</p>`)
  function refresh(){
    resize?.disconnect()
    asset.value=$('#rAsset').value
    const r=series.find(x=>x.id===+asset.value),hourly=r.kind==='close'
    const rows=analyzeRegimes(r.points),events=rows.map((a,i)=>({...a,i})).filter(a=>a.anomaly).reverse()
    // Reuse the engine's first eligible interval instead of assuming a fixed start date.
    const firstTest=runLab(r.points).rows[1].time
    const date=t=>formatTime(t,hourly)+(hourly?' UTC':'')
    const name=ctx.instruments.get(r.id)
    $('#rName').textContent=name+' · '+(hourly?'timekurser':'dagskurser')
    $('#rNote').textContent=(r.status==='ok'?'':'Kilden er forsinket. ')+date(rows[0].time)+' – '+date(rows.at(-1).time)+'. Kurserne er vist med lige afstand. De første 40 observationer bruges til sammenligning.'
    $('#outlierTitle').textContent='Afvigelser · '+events.length+' af '+rows.length+' perioder'
    $('#events').innerHTML=events.length?`<table><thead><tr><th>Tidspunkt</th><th>Afkast</th><th>Z-score</th><th>Trend</th><th>Volatilitet</th></tr></thead><tbody>${events.map(a=>`<tr><td><button data-jump="${a.i}">${date(a.time)}</button></td><td class="${tone(a.change)}">${pct(a.change)}</td><td>${num(a.z)}</td><td>${trendName[a.trend]}</td><td>${pct(a.vol,false)}</td></tr>`).join('')}</tbody></table>`:'<p>Ingen afvigelser i perioden.</p>'
    const plot=$('#rPlot'),max=rows.length-1
    delete plot.highlight;let index=max
    function draw(){
      const width=plot.clientWidth,h=plot.clientHeight
      if(!width||!h)return
      const raw=rows.map(a=>a.price),lo=Math.min(...raw),hi=Math.max(...raw)
      const decimals=hi>1000?0:hi>100?2:4
      const start=decimals===4?61:56,end=width-10
      const x=i=>start+(end-start)*i/max,y=v=>16+(h-78)*(1-(v-lo)/(hi-lo||1))
      const step=x(1)-x(0)
      const n=width<500?2:4
      let svg=`<svg viewBox="0 0 ${width} ${h}" width="100%" height="100%" aria-hidden="true" font-size="11" fill="#657486">`
      for(let j=0;j<=4;j++){
        const v=lo+(hi-lo)*j/4
        if(j&&hi===lo)break
        svg+=`<path d="M${start} ${y(v)}H${end}" stroke="#e5ebef"/><text x="${start-9}" y="${y(v)+4}" text-anchor="end">${num(v,decimals)}</text>`
      }
      for(let j=0;j<=n;j++){
        const i=Math.round(max*j/n)
        svg+=`<text x="${x(i)}" y="${h-5}" text-anchor="${j===0?'start':j===n?'end':'middle'}">${new Date(rows[i].time).toLocaleDateString('da-DK',{day:'numeric',month:'short',timeZone:'UTC'})}</text>`
      }
      svg+=`<path d="${rows.map((a,i)=>(i?'L':'M')+x(i)+' '+y(a.price)).join('')}" fill="none" stroke="#173756" stroke-width="2" stroke-linejoin="round"/>`
      rows.forEach((a,i)=>{
        svg+=`<rect x="${x(i)-step/2}" y="${h-43}" width="${step+.3}" height="11" fill="${trendColor[a.trend]}"/>`
        if(a.anomaly)svg+=`<circle cx="${x(i)}" cy="${y(a.price)}" r="4.5" fill="#eea32d" stroke="white" stroke-width="1.4"/>`
      })
      plot.innerHTML=svg+`<g id="rCursor"><path d="M0 5V${h-29}" stroke="#597384" stroke-dasharray="3 3"/><circle r="5" stroke="white" stroke-width="2" fill="#0c8975"/></g></svg>`
      const cursor=$('#rCursor')
      plot.highlight=i=>{cursor.setAttribute('transform','translate('+x(i)+',0)');cursor.lastChild.setAttribute('cy',y(rows[i].price))}
      plot.highlight(index)
      plot.onclick=e=>choose(Math.round((e.clientX-plot.getBoundingClientRect().left-start)/step))
    }
    $('#eventJump').hidden=!events.length
    const largest=events.reduce((best,event)=>!best||Math.abs(event.z)>Math.abs(best.z)?event:best,null)
    const forward=[...events].reverse()
    const choose=slider(rows,i=>{
      index=i
      const a=rows[i]
      ctx.setPoint('regimer',a.time)
      plot.highlight?.(i)
      $('#jumpPast').disabled=!events.some(a=>a.i<i)
      $('#jumpFuture').disabled=!events.some(a=>a.i>i)
      $('#jumpBig').disabled=largest?.i===i
      for(const b of $('#events').querySelectorAll('button')){
        if(+b.dataset.jump===i)b.setAttribute('aria-current','true')
        else b.removeAttribute('aria-current')
      }
      $('#rTime').setAttribute('aria-valuetext',date(a.time))
      $('#rReadout').innerHTML=chartTitle(trendName[a.trend],date(a.time))+`<div class="r-price">${num(a.price,a.price>=100?2:4)} <span class="${tone(a.change)}">${pct(a.change)}</span></div>`+
        row('Trendscore',num(a.score))+row('Volatilitet · 20',pct(a.vol,false))+row('Forhold til forrige vindue',a.volRatio==null?'–':num(a.volRatio)+' ×')+
        row('Afkastets z-score',num(a.z))+`<div class="res-note">${a.highVol?'Forhøjet volatilitet. ':''}${a.anomaly?flag(a)+' i forhold til de seneste 20 perioder.':a.z==null?'For lidt variation til en z-score.':'Afkastet ligger inden for to standardafvigelser.'}</div>`+
        (a.time<firstTest?'<p class="res-foot">Denne observation ligger før den første testperiode.</p>':'')+
        `<div class="lab-path">${a.time<firstTest?'':`<a href="${ctx.labLink('forklaring')}">Forklar periodens position →</a><a href="${ctx.labLink('test')}">Se strategitesten</a>`}<a href="#marked/kildestatus/${r.id}">Kildestatus</a><a href="#viden/z-score">Om z-score</a></div>`
    },ctx.pointIndex(rows,ctx.selectedTime))
    ctx.selectedTime=undefined
    $('#jumpPast').onclick=()=>choose(events.find(a=>a.i<index).i)
    $('#jumpFuture').onclick=()=>choose(forward.find(a=>a.i>index).i)
    $('#jumpBig').onclick=()=>choose(largest.i)
    $('#events').onclick=e=>{if(e.target.dataset.jump){choose(+e.target.dataset.jump);$('.regime-layout').scrollIntoView({block:'nearest'})}}
    draw();resize=new ResizeObserver(draw);resize.observe(plot)
    download.onclick=()=>saveCSV('QuantLab-regimer-'+r.id,['kilde_id','tid_utc','kurs','afkast','z','afvigelse','trendscore','trend','volatilitet','volatilitetsforhold','forhoejet'],rows.map(a=>[r.id,iso(a.time),a.price,a.change,a.z,a.anomaly,a.score,trendName[a.trend],a.vol,a.volRatio,a.volRatio==null?'':+a.highVol]))
  }
  $('#rAsset').onchange=refresh
  refresh()
}

function explain(ctx){
  const {guide,download,saveCSV,formatTime,form,asset,pct,tone,series,strategies,model}=ctx
  const start=Object.hasOwn(strategies,model)?model:form.elements.strategy.value
  let selectedTime=ctx.selectedTime,previousId
  root.innerHTML=`<div class="lab-panel lab-config settings x-settings">
    ${seriesPicker(ctx)}${field('xModel','Strategi',strategies,start)}
    ${field('xLook','Tilbageblik',{10:'10 perioder',20:'20 perioder',30:'30 perioder'},form.elements.lookback.value)}
    ${field('xExposure','Maks. eksponering',{25:'25 %',50:'50 %',75:'75 %',100:'100 %'},parseFloat(form.elements.exposure.value))}
    <label>Volatilitetsmål<select id="xRisk">${form.elements.risk.innerHTML}</select></label></div>
    <div class="res-grid x-grid"><section class="lab-panel"><div class="lab-top"><h2>Bidrag til signalet</h2><span class="lab-badge" id="xSamples"></span></div>
    <p id="xTime"></p><div id="xBars"></div>${indexControl()}</section><section class="lab-panel" id="xSummary" aria-live="polite"></section></div>
    <p class="res-foot" id="xFoot"></p>`
  $('#xRisk').value=form.elements.risk.value
  guide.onclick=info('Sådan forklares beslutningen',`<p>Vælg en historisk beslutning med skyderen. Hvert bidrag viser, hvor meget et input trækker modellens signal op eller ned i procentpoint. Sammen med udgangspunktet giver bidragene præcis signalet før afrunding.</p>
    <h3>Ridge-regression</h3><p>Udgangspunktet er gennemsnitsafkastet i den daværende træningsperiode. Hvert bidrag er modellens koefficient ganget med inputtets standardiserede værdi. Modellen og standardiseringen tilpasses alene på eksempler, hvor udfaldet var kendt på beslutningstidspunktet. Samvarierende input kan dele forklaringen. Bidragene dokumenterer ingen årsagssammenhæng.</p>
    <h3>Trend og momentum</h3><p>Trendfilteret bruger kun afstanden til det glidende gennemsnit. Momentum bruger kun afkastet over det valgte tilbageblik. De øvrige input bidrager med nul til signalet.</p>
    <h3>Fra signal til position</h3><p>Et positivt signal giver eksponering op til den valgte grænse. Volatilitetsmålet kan reducere andelen yderligere. Et signal på eller under nul giver kontanter. Positionen ændres først én periode senere. CSV-filen indeholder alle beslutninger og bidrag som decimaltal.</p>`)
  function refresh(){
    asset.value=$('#rAsset').value
    const id=+asset.value,r=series.find(x=>x.id===id),hourly=r.kind==='close'
    const options={strategy:$('#xModel').value,lookback:+$('#xLook').value,exposure:+$('#xExposure').value,risk:+$('#xRisk').value,fee:+form.elements.fee.value}
    const ridge=options.strategy==='ridge'
    const {rows:all,featureNames}=runLab(r.points,options),rows=all.slice(1)
    const stamp=t=>formatTime(t,hourly)+(hourly?' UTC':'')
    if(previousId!==undefined&&previousId!==id)selectedTime=undefined
    previousId=id
    ctx.restore(form,{strategy:options.strategy,lookback:String(options.lookback),exposure:options.exposure+' %',risk:String(options.risk)})
    ctx.savePrefs('strategy',ctx.fields(form))
    const pp=v=>signedReturn(v,'points')
    slider(rows,i=>{
      const a=rows[i],{base,contributions:c,samples}=a.explanation
      selectedTime=a.time
      ctx.setPoint('forklaring',a.time)
      $('#xSamples').textContent=ridge?samples+' træningseksempler':'Fast regel'
      $('#xTime').textContent=ctx.instruments.get(id)+' · Beslutning '+stamp(a.decisionTime)
      $('#rTime').setAttribute('aria-valuetext',stamp(a.decisionTime))
      const max=Math.max(...c.map(Math.abs),1e-12)
      const impact=c.map((v,j)=>({v,j})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))
      const top=impact[0]
      $('#xBars').innerHTML=`<div class="x-head"><span>Input</span><span>Værdi</span><span>Bidrag i procentpoint</span></div>`+
        impact.map(({v,j})=>`<div class="x-row"><span>${featureNames[j]}</span><span>${pct(a.features[j],j!==4)}</span><div class="bar-track"><i style="width:${Math.abs(v)/max*50}%;${v<0?'right:50%;background:#c54657':'left:50%'}"></i></div><b class="${tone(v*10)}">${pp(v)}</b></div>`).join('')+
        `<div class="x-sum">${row('Udgangspunkt',signedReturn(base))}${row('Samlede bidrag',pp(c.reduce((sum,v)=>sum+v,0))+' procentpoint')}</div>`
      const detail=top.v===0?'Ingen input ændrede udgangspunktet.':featureNames[top.j]+' trak signalet mest '+(top.v>0?'op':'ned')+' med '+pp(Math.abs(top.v)).replace('+','')+' procentpoint.'
      const rule=a.signal<=0?'Signalet var ikke positivt, så hele beløbet forblev kontant.':a.position+1e-10<options.exposure/100?'Volatilitetsmålet begrænsede den investerede andel.':'Det positive signal gav den maksimalt tilladte eksponering.'
      $('#xSummary').innerHTML=chartTitle(strategies[options.strategy],ridge?'Modelskøn for periodens afkast før omkostninger':'Reglens signalværdi')+
        `<div class="x-value ${tone(a.signal*10)}">${signedReturn(a.signal)}</div><p>${detail}</p>`+
        row('Eksponering',pct(a.position,false,1))+row('Kontanter',pct(1-a.position,false,1))+`<div class="res-note">${rule}</div><p>Positionen gjaldt fra ${stamp(a.entryTime)} til ${stamp(a.time)}.</p>`+
        row('Kursændring i perioden',pct(a.price/all[i].price-1))+
        row('Strategi efter gebyrer',pct(a.equity/all[i].equity-1))+
        `<div class="lab-path"><a id="xBack" href="${ctx.labLink('test')}">Se strategitesten →</a><a href="${ctx.labLink('regimer')}">Se markedsregimet</a></div>`
    },ctx.pointIndex(rows,selectedTime))
    $('#xFoot').textContent=(r.status==='ok'?'':'Kilden er forsinket. ')+(ridge?'Hvert bidrag er en standardiseret inputværdi ganget med modellens koefficient. Forklaringen viser modellens beregning og kan ikke fastslå årsager. ':'Reglen bruger ét input til signalet. Volatilitet kan desuden begrænse positionen. ')+'Signalet og bidragene kan være meget små; videnskabelig nøjagtighed er ikke dokumenteret af antallet af viste cifre. Afrunding kan give små forskelle.'
    download.onclick=()=>saveCSV('QuantLab-forklaring-'+id+'-'+options.strategy,
      ['kilde_id','model','tilbageblik','maks_pct','volmaal_pct','beslutning_utc','start_utc','slut_utc','traeningseksempler','udgangspunkt',...featureNames,...featureNames.map(n=>'Bidrag '+n),'signal','eksponering'],
      rows.map(a=>[id,options.strategy,options.lookback,options.exposure,options.risk,iso(a.decisionTime),iso(a.entryTime),iso(a.time),a.explanation.samples,a.explanation.base,...a.features,...a.explanation.contributions,a.signal,a.position]))
  }
  $('.x-settings').onchange=refresh
  refresh()
}
