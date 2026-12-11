import {runLab} from './lab-engine.mjs'
import {drawLabChart} from './lab-chart.mjs'

import {openResearch,closeResearch} from './research.mjs?v=5'
const $ = selector => document.querySelector(selector)
const instruments = new Map([
  [15,'BTC/USD · Coinbase'],[92,'ETH/USD · Kraken'],[93,'SOL/USDT · Binance'],
  [28,'USD/NOK · Norges Bank'],[53,'EUR/SEK · Riksbanken'],[33,'USD/JPY · Bank of Japan'],
  [50,'EUR/USD · ECB'],[27,'USD/DKK · Nationalbanken']
])
const strategies = {trend:'Trendfilter',momentum:'Momentum',ridge:'Ridge-regression'}
const form=$('#labForm'), asset=$('#labAsset'), strategy=$('#labStrategy'), plot=$('#labPlot')
const state=$('#labState'), panel=$('#labPanel'), download=$('#labExport')
const pct=(n,sign=true,d=2)=>new Intl.NumberFormat('da-DK',{style:'percent',minimumFractionDigits:d,maximumFractionDigits:d,signDisplay:sign?'exceptZero':'auto'}).format(n)
const tone=n=>Math.abs(n)<0.00005?'':n<0?'loss':'gain'
const formatTime=(t,h)=>new Date(t).toLocaleDateString('da-DK',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})+(h?' '+new Date(t).toISOString().slice(11,16):'')
let series=[], request=0, mode='return', current, readAt=0
const research=$('#research')
const descriptions={
  test:'Test en strategi på historiske kurser, og sammenlign med køb og behold.',
  portefolje:'Fordel risikoen mellem bitcoin og ether, og sammenlign med lige vægt.',
  regimer:'Følg skift i trend og volatilitet, og undersøg usædvanlige afkast.',
  forklaring:'Se, hvordan hvert input påvirkede en historisk beslutning.'
}

// Persist only settings, never market data or calculated returns.
function readPrefs(key){
  try{return JSON.parse(localStorage.getItem('quantLab/'+key))||{}}catch{return {}}
}
function savePrefs(key,values){
  try{localStorage.setItem('quantLab/'+key,JSON.stringify(values));return true}catch{return false}
}
function restore(container,values){
  for(const s of container.querySelectorAll('select')){
    const value=values[s.name||s.id]
    if([...s.options].some(o=>o.value===value))s.value=value
  }
}
function fields(container){
  return Object.fromEntries([...container.querySelectorAll('select')].map(s=>[s.name||s.id,s.value]))
}
function difference(value,benchmark,label){
  const n=Math.round(10000*(value-benchmark))/100
  return n===0?'Samme afkast som '+label+' efter afrunding.':Math.abs(n).toLocaleString('da-DK',{minimumFractionDigits:2})+' procentpoint '+(n>0?'over ':'under ')+label+' efter gebyrer.'
}
const prefs=readPrefs('strategy')
restore(form,prefs)
const compare=$('.lab-compare table')
const scroll=document.createElement('div')
scroll.className='lab-table-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Sammenligning af strategier')
compare.before(scroll);scroll.append(compare)
$('#labStats').insertAdjacentHTML('afterend','<div class="lab-difference" id="labDiff" role="status"></div>')
form.querySelector('p').remove()
form.insertAdjacentHTML('beforeend','<div class="lab-save"><button type="button" id="pinLab">Gem til sammenligning</button><span id="labSaved"></span></div>')
$('.lab-compare').insertAdjacentHTML('beforeend','<div id="labPinned" hidden><div class="lab-top"><b>Gemt opsætning</b><button id="unpinLab">Fjern</button></div><p></p><button id="loadLab">Brug opsætningen</button></div>')
let pinned=readPrefs('pinned')
const pinFields=['strategy','lookback','fee','exposure','risk']
function validPin(){
  return pinFields.every(k=>[...form.elements[k].options].some(o=>o.value===pinned[k]))
}
function comparePin(r,s){
  const box=$('#labPinned')
  box.hidden=!validPin()
  const same=!box.hidden&&pinFields.every(k=>form.elements[k].value===pinned[k])
  $('#pinLab').textContent=box.hidden?'Gem til sammenligning':same?'Opsætning gemt':'Erstat gemt opsætning'
  $('#pinLab').disabled=same
  if(box.hidden)return
  const options={strategy:pinned.strategy}
  for(const k of pinFields.slice(1))options[k]=parseFloat(pinned[k])
  const base=runLab(r.points,options).stats
  box.querySelector('p').textContent=strategies[options.strategy]+' · '+options.lookback+' perioder · '+options.fee+' bp · maks. '+options.exposure+' % · volatilitetsmål '+(options.risk?options.risk.toLocaleString('da-DK')+' %':'fra')+'.'
  $('#loadLab').disabled=same
  $('#labCompare').insertAdjacentHTML('beforeend','<tr class="lab-reference"><th>Gemt · '+strategies[options.strategy]+'</th><td>'+pct(base.total)+'</td><td>'+pct(base.maxDD,false)+'</td><td>'+pct(base.exposure,false,1)+'</td><td>'+pct(base.cost,false)+'</td></tr>')
  if(!same)box.querySelector('p').textContent+=' Din aktuelle test gav '+difference(s.total,base.total,'den gemte opsætning').replace('Samme','samme')
  box.querySelector('p').textContent+=' Begge beregnes på den valgte kursserie og periode.'
}
$('#pinLab').onclick=()=>{
  pinned=Object.fromEntries(pinFields.map(k=>[k,form.elements[k].value]))
  const saved=savePrefs('pinned',pinned)
  calculate();toast(saved?'Opsætning gemt til sammenligning':'Gemt, indtil du lukker siden')
}
$('#unpinLab').onclick=()=>{pinned={};savePrefs('pinned',pinned);calculate();$('#pinLab').focus({preventScroll:true})}
$('#loadLab').onclick=()=>{restore(form,pinned);calculate();strategy.focus({preventScroll:true});$('.lab-grid').scrollIntoView({block:'start'})}

// Use the latest continuous stretch of closed hourly bars. Never fill missing prices.
function validPoints(r) {
  const p=r.points
  if(!instruments.has(r.id)||!Array.isArray(p)||p.length<80)return []
  let start=p.length-1
  while(start>=0) {
    const [t,v]=p[start]
    if(!Number.isFinite(t)||!Number.isFinite(v)||v<=0)break
    if(start<p.length-1){
      const gap=p[start+1][0]-t
      if(r.kind==='close'?gap!==3600000:gap<=0||gap>7*86400000)break
    }
    start--
  }
  return p.slice(start+1)
}
window.labEligible=r=>validPoints(r).length>=80
function status(message,retry=false){
  state.hidden=false;panel.hidden=true;download.disabled=true
  state.textContent=message
  if(retry){
    const b=document.createElement('button')
    b.className='outlined';b.textContent='Prøv igen'
    b.onclick=()=>window.switchLab(true,location.hash.split('/')[1])
    state.append(b)
  }
}
window.switchLab=async(on,id)=>{
  const key=++request
  closeResearch()
  if(!on)return
  const [,section,pair,model]=location.hash.split('/')
  const view=Object.hasOwn(descriptions,section)?section:'test'
  const wanted=Number((view==='test'?id:pair)||asset.value||prefs.asset)
  $('.lab-hero p').textContent=descriptions[view]
  for(const link of document.querySelectorAll('[data-section]')){
    if(link.dataset.section===view)link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  current=null
  research.hidden=true
  status('Henter gemte kurser…')
  try{
    if(!series.length||Date.now()-readAt>60000){
      const response=await fetch('./status.json',{cache:'no-store',signal:AbortSignal.timeout(20000)})
      if(!response.ok)throw Error()
      const {feeds}=await response.json()
      if(key!==request)return
      series=feeds.filter(window.labEligible).map(r=>({...r,points:validPoints(r)}))
        .sort((a,b)=>Number(a.status!=='ok')-Number(b.status!=='ok')||[...instruments.keys()].indexOf(a.id)-[...instruments.keys()].indexOf(b.id))
      readAt=Date.now()
    }
    if(!series.length)return status('Ingen kursserier har de nødvendige 80 observationer endnu.',true)
    asset.replaceChildren(...series.map(r=>new Option(instruments.get(r.id),String(r.id))))
    if(series.some(r=>r.id===wanted))asset.value=String(wanted)
    state.hidden=true
    if(view!=='test'){
      research.hidden=false
      return openResearch({readPrefs,savePrefs,restore,fields,difference,view,series,instruments,strategies,asset,model,form,pct,tone,formatTime,saveCSV,download,guide:$('#labGuide')})
    }
    if(section==='strategi'&&['momentum','trend','ridge'].includes(pair))strategy.value=pair
    $('#labGuide').onclick=guideStrategy
    download.onclick=exportStrategy
    panel.hidden=false
    calculate()
  }catch{if(key===request){research.hidden=true;status('Analysen kunne ikke indlæses.',true)}}
}
function chart(){
  if(!current||panel.hidden||$('#lab').hidden)return
  $('#labLegend').textContent=strategies[current.options.strategy]
  $('#labBenchmark').hidden=mode==='position'
  drawLabChart(plot,current.result.rows,mode,current.hourly)
}
new ResizeObserver(chart).observe(plot)
function switchMode(value){
  mode=value
  for(const b of $('#labModes').children)b.setAttribute('aria-pressed',String(b.dataset.plot===mode))
  chart()
}
$('#labModes').onclick=e=>{if(e.target.dataset.plot)switchMode(e.target.dataset.plot)}
function calculate(){
  const r=series.find(r=>r.id===Number(asset.value))
  if(!r)return
  const options={strategy:strategy.value}
  for(const k of ['lookback','fee','exposure','risk'])options[k]=parseFloat(form.elements[k].value)
  const hourly=r.kind==='close', name=instruments.get(r.id), count=r.points.length
  const results={}
  try{
    for(const k of Object.keys(strategies))results[k]=runLab(r.points,{...options,strategy:k})
  }catch{current=null;return status('Serien kunne ikke beregnes. Kontrollér kurserne i Markedsblik.',true)}
  const result=results[options.strategy], {rows,stats:s,featureNames}=result, last=rows.at(-1)
  current={result,options,hourly,name,id:r.id}
  download.disabled=false
  $('#labName').textContent=name.split(' · ')[0]+' · '+strategies[options.strategy]
  $('#labPeriod').textContent=formatTime(rows[0].time,hourly)+' – '+formatTime(last.time,hourly)+(hourly?' UTC':'')+' · '+(rows.length-1)+(hourly?' timer':' kursintervaller')
  $('#labStats').innerHTML=[['Nettoafkast',s.total],['Køb og behold',s.buyHold],['Største fald',s.maxDD],['Gns. investeret',s.exposure]].map(([label,value],i)=>
    '<div><span>'+label+'</span><strong class="'+(i===0?tone(value):'')+'">'+pct(value,i<2,i===3?1:2)+'</strong></div>').join('')
  $('#labCaption').textContent=({trend:'Strategien er investeret, når kursen er over gennemsnittet for de seneste '+options.lookback+' perioder.',momentum:'Strategien er investeret, når afkastet over de seneste '+options.lookback+' perioder er positivt.',ridge:'Modellen genberegnes ved hvert trin og investerer kun ved et positivt forventet afkast.'})[options.strategy]+' Positionen ændres én periode efter signalet.'
  $('#labCompare').innerHTML=Object.entries(results).map(([k,{stats:a}])=>
    '<tr class="'+(k===options.strategy?'chosen':'')+'"><th><button data-model="'+k+'" aria-pressed="'+(k===options.strategy)+'">'+strategies[k]+'</button></th><td class="'+tone(a.total)+'">'+pct(a.total)+'</td><td>'+pct(a.maxDD,false)+'</td><td>'+pct(a.exposure,false,1)+'</td><td>'+pct(a.cost,false)+'</td></tr>').join('')
  $('#labDiff').textContent=difference(s.total,s.buyHold,'køb og behold')
  $('#labSaved').textContent=savePrefs('strategy',fields(form))?'Ændringer beregnes straks og huskes i denne browser.':'Ændringer beregnes straks.'
  comparePin(r,s)
  $('#labAsOf').textContent='Sidste beslutning · '+formatTime(last.decisionTime,hourly)+(hourly?' UTC':'')
  $('#labFeatures').innerHTML=featureNames.map((title,i)=>'<div><span>'+title+'</span><b>'+pct(last.features[i],i!==4)+'</b></div>').join('')
  $('#labCosts').textContent=strategies[options.strategy]+' · '+s.trades+' simulerede handler · '+pct(s.cost,false)+' af startkapitalen i gebyrer.'
  const reason={trend:'Afstand til gennemsnittet',momentum:'Momentum',ridge:'Forventet afkast'}[options.strategy]
  $('#labDecision').textContent=reason+' '+pct(last.signal,true,3)+' · '+pct(last.position,false,1)+' investeret i sidste periode.'
  $('#explainDecision').href='#lab/forklaring/'+r.id+'/'+options.strategy
  const source=name.split(' · ')[1]
  $('#labCaveat').textContent=(r.status==='ok'?'':'Kilden er midlertidigt utilgængelig eller forsinket. Sidste gemte historik vises. ')+
    source+' · '+count+(hourly?' afsluttede timekurser. ':' daglige referencekurser uden renter. ')+
    'De første 60 observationer bruges som historik før testen. Det korte datavindue gør resultaterne følsomme over for valg af periode og strategi.'
  chart()
}
form.onchange=e=>{
  if(e.target===asset)history.replaceState(null,'','#lab/'+asset.value)
  calculate()
}
form.onreset=()=>queueMicrotask(()=>{history.replaceState(null,'','#lab');switchMode('return');calculate()})
$('#labCompare').onclick=e=>{
  const button=e.target.closest('[data-model]')
  if(!button)return
  strategy.value=button.dataset.model;calculate()
  $('#labCompare [aria-pressed=true]').focus({preventScroll:true})
  $('.lab-result').scrollIntoView({block:'start'})
}
function guideStrategy(){show(`<h2 id="modalTitle">Sådan fungerer testen</h2>
<p>Alle strategier starter med samme kapital og testperiode. Positionen kan ligge mellem 0 og 100 %. Kontanter giver ingen rente. Der sendes ingen ordrer.</p>
<h3>Et trin ad gangen</h3><p>Efter de første 60 observationer starter porteføljen ved kurs nummer 61. Hver beslutning bruger kun de kurser, som var kendt én periode før positionen ændres. Der måles afkast fra den efterfølgende kurs til den næste.</p>
<h3>Tre strategier</h3><p>Trendfilteret sammenligner kursen med det simple glidende gennemsnit (SMA). Momentum måler prisændringen over det valgte tilbageblik. Begge investerer kun ved et positivt signal.</p>
<p>Ridge-regression bruger fem input. Tre er afkast over 1, 5 og det valgte antal perioder. De øvrige er afstand til SMA og standardafvigelsen af periodernes afkast. Modellen standardiserer input på træningsdata og tilpasses på ny med alle hidtil kendte udfald ved hvert trin. Ridge-straffen er fastsat til 1.</p>
<h3>Risiko og omkostninger</h3><p>Volatilitetsmålet begrænser den investerede andel til målet divideret med den historiske volatilitet pr. periode. Maksimal eksponering gælder altid. Største fald er det værste procentvise tab fra en tidligere top i porteføljen.</p>
<p>Et basispunkt (bp) svarer til 0,01 %. Gebyrer beregnes af hvert ændret beløb og af den afsluttende afvikling. Køb og behold investerer hele kapitalen fra start og betaler samme sats ved køb og salg. Gebyrkolonnen er betalte gebyrer som andel af startkapitalen.</p>
<h3>Gemt opsætning</h3><p>Gem én opsætning som reference, og justér f.eks. omkostningen. Tabellen viser begge resultater for samme serie og periode. Kun indstillingerne gemmes i denne browser. Nulstil gendanner standardvalgene og bevarer referencen.</p>
<h3>Datagrundlag</h3><p>Der kræves mindst 80 positive kurser. Kryptokurser er afsluttede timer uden huller. Valutakurser er bankernes referencekurser med varierende afstand i kalenderen. Grafen viser lige stor afstand mellem målingerne. Beregningen ser bort fra renter, skat og særskilte kursspænd. Et kort historisk udsnit kan ikke dokumentere en varig fordel.</p>
<p>CSV-filen viser tidsstempler i UTC. Afkast og vægte er decimaltal, og begge formueindeks starter ved 1. Eksponeringen gælder intervallet frem til rækkens tidspunkt.</p>`)
}
function exportStrategy(){
  if(!current)return
  const {result,options:o,id,name}=current
  const iso=t=>t==null?'':new Date(t).toISOString()
  const columns=['serie','kilde_id','strategi','tilbageblik','gebyr_bp','maks_pct','volmaal_pct','tid_utc','signal_utc','start_utc','kurs','formue','koeb_behold','drawdown','benchmark_drawdown','eksponering','gebyr','omsaetning','handler','signal',...result.featureNames]
  const records=result.rows.map(r=>[name,id,o.strategy,o.lookback,o.fee,o.exposure,o.risk,iso(r.time),iso(r.decisionTime),iso(r.entryTime),r.price,r.equity,r.benchmark,r.drawdown,r.benchmarkDD,r.position,r.fee,r.turnover,r.trades,r.signal,...(r.features.length?r.features:Array(5).fill(''))])
  saveCSV('QuantLab-'+name.split(' ')[0].replace('/','-')+'-'+o.strategy+'-'+iso(result.rows.at(-1).time).slice(0,10),columns,records)
}
function saveCSV(filename,columns,records){
  const csv=[columns,...records].map(row=>row.map(v=>typeof v==='number'?String(v).replace('.',','):v).join(';')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
  a.download=filename+'.csv'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
window.switchLab(!$('#lab').hidden,location.hash.split('/')[1])
