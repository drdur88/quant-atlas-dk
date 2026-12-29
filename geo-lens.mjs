import {legacyNewsNotice,reviewedLegacyNews,newsRegime} from './legacy-news-rights.mjs'
import {categories,checkTimeline,dateKey,newsSignals,topic,DAY} from './geo-history.mjs'
import {exchanges,session} from './world-exchanges.mjs'
import {regionFor,ranked} from './radar-data.mjs'
import {explainFeed,ALERT_SCORE} from './radar-models.mjs'
import {elapsed,snapshotWarning} from './radar-quality.mjs'

const fmt=(n,d=1)=>Number.isFinite(n)?n.toLocaleString('da-DK',{maximumFractionDigits:d}):'…'
const signed=(n,d=1)=>(n>0?'+':'')+fmt(n,d)
const date=t=>new Date(t).toLocaleDateString('da-DK',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const stamp=t=>date(t)+' · '+new Date(t).toISOString().slice(11,16)+' UTC'
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const highlight='#ffab89',mint='#73f4d0',blue='#89d7ff'
const layers={markets:'Børser',...categories,scores:'Afvigelser',news:'Geopolitik'}
const source={passages:'IMF PortWatch · 7 dage',ports:'IMF PortWatch · 7 dage',oil:'EIA',gas:'EIA',euGas:'KYOS',banks:'Centralbankernes meddelelser',markets:'Planlagte børstider',scores:'QuantAtlas · højeste score ved stedet',news:'Udvalgte nyhedsoverskrifter · 24 timer'}
function option(value,label){return '<option value="'+escape(value)+'">'+escape(label)+'</option>'}
const values=entries=>entries.map(([key,label])=>option(key,label)).join('')
const focus=a=>({lon:a.lon,lat:a.lat,zoom:a.zoom||2.1})
const compact=n=>n>=1e6?fmt(n/1e6,2)+' mio.':fmt(n,2)
const metric=(n,unit)=>typeof n==='number'?fmt(n,3)+' '+unit:n
export function seriesBounds(series){
  return {max:Math.max(...series),min:Math.min(...series)}
}
function spark(series){
  const {min,max}=seriesBounds(series)
  if(series.length<2||!Number.isFinite(max-min))return ''
  const heights=series.map(x=>max===min?55:9+90*(x-min)/(max-min))
  return '<div class="gs-bars" aria-hidden="true">'+heights.map((h,i)=>'<i style="height:'+h+'%" title="'+fmt(series[i],3)+'"></i>').join('')+'</div><small>'+series.length+' udtræk · min. '+fmt(min,3)+' · maks. '+fmt(max,3)+'</small>'
}
export function timePoints(doc,frame,layer){
  if(layer==='markets')return exchanges.map(e=>{
    const s=session(e,frame.at),title=({open:'Åben',break:'Pause',closed:'Lukket'})[s.state]
    return {name:e.city,id:e.id,lat:e.lat,lon:e.lon,detail:e.name+(s.estimated?' · anslået':'')+' · '+s.hours+' lokal tid',value:title,unit:'',date:dateKey(frame.at),color:s.state==='open'?mint:s.state==='break'?'#ffcd79':'#bccfe4'}
  })
  if(layer==='scores')return frame.scores.map(([id,name,lon,lat,value,detail,when])=>({id,name,lon,lat,value,detail,date:dateKey(when),unit:'point',color:value>=ALERT_SCORE?highlight:blue}))
  if(layer==='news')return newsSignals(doc.frames,frame.at).filter(n=>n.geoComparable).map(n=>({...n,value:n.total?n.count:'Data mangler',detail:n.total?fmt(n.share)+' % af '+n.total+' overskrifter i udtrækket':'Ingen overskrifter',unit:'omtaler',date:dateKey(frame.at),color:n.flag?highlight:blue}))
  return frame.rows.flatMap(([id,when,value,cached])=>{
    const [kind,name,lon,lat,unit]=doc.places[id]
    return kind===layer?[{id,name,lon,lat,value,unit,date:when,cached,detail:cached?'Tidligere gemt måling':'',color:cached?'#e7c68c':blue}]:[]
  })
}

export function mountTime(root,api){
  const doc=checkTimeline(api.history),frames=doc.frames
  const initial=({skibsruter:'passages',forsyning:'ports',energi:'oil',centralbanker:'banks',afvigelser:'scores',geopolitik:'news'})[location.hash.split('/')[1]]
  let layer=Object.hasOwn(layers,api.params.layer)?api.params.layer:initial||'passages',index=frames.length-1,chosen=api.params.id,timer
  const sharedIndex=frames.findIndex(f=>f.at===api.params.at)
  let replacement=api.params.at!==undefined&&sharedIndex<0&&Number.isFinite(api.params.at)&&Math.abs(api.params.at)<=8640000000000000?'Det delte udtræk ('+new Date(api.params.at).toISOString()+') findes ikke længere. Viser senest gemte udtræk i stedet.':''
  root.classList.add('gs-stack')
  root.innerHTML='<label>Kortlag<select id="gsLayer" class="gs-control">'+values(Object.entries(layers))+'</select></label>'+
    '<div class="gs-panel"><label>Registreret i QuantAtlas<output id="gsDate" class="gs-title"></output><input type="range" min="0" max="'+index+'" value="'+index+'" step="1" id="gsDay" aria-label="Historisk udtræk"></label>'+
    '<div class="gs-buttons"><button class="gs-action" id="gsBack" aria-label="Forrige udtræk">←</button><button class="gs-action" id="gsPlay">Afspil</button><button class="gs-action" id="gsNext" aria-label="Næste udtræk">→</button></div><small id="gsSpan"></small></div>'+
    '<p id="gsReplacement" class="gs-note" role="status" hidden></p><label>Sted<select class="gs-control" id="gsPlace"></select></label><button class="gs-action" id="gsLocate">Vis sted på kortet</button><div id="gsReading" class="gs-panel"></div><div id="gsJump"></div>'+
    '<p class="gs-note">Hvert trin viser dagens seneste gemte udtræk i UTC. Målinger kan være ældre. Baggrundskort, sollys og satellitdato styres separat.</p>'
  const $=s=>root.querySelector('#gs'+s)
  $('Layer').value=layer
  function stop(){clearInterval(timer);timer=null;$('Play').textContent='Afspil'}
  function render(){
    const frame=frames[index],points=timePoints(doc,frame,layer)
    const point=points.find(a=>a.id===chosen)||points[0]
    chosen=point?.id
    const pick=id=>{stop();chosen=id;render()}
    $('Day').value=index
    $('Day').setAttribute('aria-valuetext',stamp(frame.at))
    $('Date').textContent=stamp(frame.at)
    $('Replacement').textContent=replacement;$('Replacement').hidden=!replacement
    $('Back').disabled=index===0
    $('Next').disabled=index===frames.length-1
    $('Span').textContent='Udsnit '+(index+1)+' af '+frames.length+' · '+date(frames[0].at)+' til '+date(frames.at(-1).at)
    $('Place').innerHTML=values(points.map(p=>[p.id,p.name]))
    $('Place').disabled=!point
    $('Place').value=chosen||''
    const series=[]
    for(let i=0;i<=index&&point;i++){
      const past=frames[i]
      if(layer==='news'&&(past.news.geoComparable===false||newsRegime(past.news)!==newsRegime(frame.news)))continue
      const v=layer==='news'?past.news.groups[point.id]?.[0]:layer==='scores'?past.scores.find(r=>r[0]===point.id)?.[4]:past.rows.find(r=>r[0]===point.id)?.[2]
      if(Number.isFinite(v))series.push(v)
    }
    const change=series.length>1?series.at(-1)-series.at(-2):null
    $('Reading').innerHTML=point?'<small>'+escape(source[layer])+'</small><h3>'+escape(point.name)+'</h3><div class="'+(typeof point.value==='number'?'gs-number':'gs-title')+'">'+escape(metric(point.value,point.unit))+'</div><small>'+date(point.date)+(point.detail?' · '+escape(point.detail):'')+'</small>'+
      (change!==null?'<small>'+signed(change,3)+' '+escape(point.unit==='%'?'procentpoint':point.unit)+' fra forrige tilgængelige udtræk</small>':'')+spark(series):(layer==='news'&&frame.news.geoComparable===false?legacyNewsNotice:'Ingen gemte punkter i dette udtræk.')
    $('Jump').innerHTML=(layer==='news'?'<button class="gs-action" data-radar>Forklar omtalen</button>':layer==='passages'&&['chokepoint1','chokepoint2','chokepoint4','chokepoint10'].includes(point?.id.split('/')[1])?'<button class="gs-action" data-scenario>Simulér lukning med seneste data</button>':'')
    if(layer==='passages'&&point)$('Jump').insertAdjacentHTML('afterbegin','<button class="gs-action" data-impact>Se trafik og markedspriser →</button>')
    const plot=points.map(p=>({...p,selected:p===point,label:p.name+(typeof p.value==='number'?' · '+compact(p.value):layer==='markets'?' · '+p.value:''),size:p===point?7:4}))
    api.badge(layers[layer]+' · '+date(frame.at))
    api.plot({points:plot,onPick:p=>pick(p.id)})
    $('Locate').hidden=!point
    $('Locate').onclick=()=>{if(point)api.fly(focus(point))}
  }
  function step(pos){replacement='';index=Math.max(0,Math.min(frames.length-1,pos));render()}
  $('Layer').onchange=e=>{stop();chosen=null;layer=e.target.value;render()}
  $('Place').onchange=e=>{stop();chosen=e.target.value;render()}
  $('Day').oninput=e=>{stop();step(+e.target.value)}
  $('Back').onclick=()=>{stop();step(index-1)}
  $('Next').onclick=()=>{stop();step(index+1)}
  $('Play').onclick=()=>{
    if(timer)return stop()
    if(index>=frames.length-1)step(0)
    $('Play').textContent='Pause'
    timer=setInterval(()=>{step(index+1);if(index>=frames.length-1)stop()},1250)
  }
  $('Jump').onclick=e=>{
    if(e.target.hasAttribute('data-impact'))api.open('impact',{id:chosen.split('/')[1],date:doc.frames[index].rows.find(r=>r[0]===chosen)?.[1]})
    if(e.target.hasAttribute('data-radar'))api.open('radar',{region:chosen,at:frames[index].at})
    if(e.target.hasAttribute('data-scenario'))api.open('scenario',{id:chosen.split('/')[1]})
  }
  const hide=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',hide)
  if(sharedIndex>=0)index=sharedIndex
  render()
  const clear=()=>{stop();document.removeEventListener('visibilitychange',hide)}
  clear.share=()=>({at:frames[index].at,layer,id:chosen})
  return clear
}

function feature(label,value,max){
  const width=Math.min(50,Math.abs(value)*50/max)
  return '<div class="gs-feature"><span>'+escape(label)+'</span><b>'+signed(value,2)+'</b><i><em class="'+(value<0?'down':'')+'" style="left:'+(value<0?50-width:50)+'%;width:'+width+'%"></em></i></div>'
}
export function mountRadar(root,api){
  const {frames}=checkTimeline(api.history)
  let region=api.params.region||api.params.id
  root.classList.add('gs-stack')
  root.innerHTML='<p class="gs-note">Historiske udtræk fra det tidligere kildesæt er bevaret. Nye EIA-udtræk er ikke sammenlignelige; den aktuelle geopolitiske vurdering er på pause. Dette betyder ikke, at der ingen hændelser er.</p><label>Omtale af konflikt og sanktioner<select id="gsNewsDate" class="gs-control">'+values(frames.slice().reverse().map(f=>[f.at,stamp(f.at)]))+'</select></label><div id="gsNewsList" class="gs-list"></div><div id="gsEvidence" class="gs-panel"></div>'+
    '<details><summary>Hvordan finder vi afvigelser?</summary><p>Et nøgleordsfilter tæller omtale i de seneste 24 timer blandt højst 130 overskrifter. Et medie kan dække samme historie flere gange. Regionen er den første genkendte region i overskriften.</p><p>80 % af scoren kommer fra andelen af alle overskrifter og 20 % fra antallet af medier. Begge måles i afstand fra deres egen median divideret med 1,4826 × MAD. Mindste skala er ét medie og det største af ét procentpoint og én overskrifts andel. Mindst syv af de seneste 30 brugbare udtræk inden for 31 dage med samme kilderegime kræves. Historiske optællinger er bevaret; nye EIA-udtræk er ikke sammenlignelige. Hvert skal have mindst 30 overskrifter og en nyhedskilde opdateret inden for seks timer.</p><p>En markering kræver mindst tre omtaler, to medier og en score på mindst 2,5. Den viser medieopmærksomhed. Den siger intet om sandsynligheden for konflikt.</p></details><div id="gsStories" class="gs-stack"></div>'
  const dateSelect=root.querySelector('#gsNewsDate')
  if(frames.some(f=>f.at===api.params.at))dateSelect.value=String(api.params.at)
  function show(fly){
    const at=+dateSelect.value,rows=newsSignals(frames,at)
    const n=rows.find(p=>p.id===region)||rows[0]
    region=n.id
    if(!n.geoComparable){
      api.badge('Georadar · sat på pause · '+date(at))
      api.plot({points:[],onPick:()=>{}})
      root.querySelector('#gsNewsList').innerHTML='<p>Geopolitisk omtale er sat på pause i dette udtræk.</p>'
      root.querySelector('#gsEvidence').textContent=legacyNewsNotice
      root.querySelector('#gsStories').innerHTML='<a href="#marked/nyheder">Åbn nyhedsoversigten →</a>'
      return
    }
    api.badge('Historisk georadar · '+rows.filter(r=>r.flag).length+' markeret · '+date(at))
    const pick=p=>{region=p.id;show(true)}
    api.plot({points:rows.map(r=>({...r,label:r.name+' · '+r.count,size:4+Math.min(10,Math.sqrt(r.count)*2),detail:r.sources+(r.sources===1?' medie':' medier'),selected:r===n,color:r.flag?highlight:blue})),onPick:pick})
    if(fly)api.fly({...focus(n),zoom:1.15})
    root.querySelector('#gsNewsList').innerHTML=rows.map((r,i)=>'<button data-region="'+i+'" aria-pressed="'+(r===n)+'"><span>'+escape(r.name)+'</span><b class="'+(r.flag?'gs-warn':'')+'">'+(r.flag?'↑ Udsving · ':'')+r.count+(r.count===1?' omtale':' omtaler')+'</b></button>').join('')
    root.querySelector('#gsNewsList').onclick=e=>{const b=e.target.closest('button');if(b)pick(rows[+b.dataset.region])}
    const size=Math.max(1,Math.abs(n.a||0),Math.abs(n.b||0))
    root.querySelector('#gsEvidence').innerHTML='<small>'+escape(n.name)+' · '+n.sources+(n.sources===1?' medie':' medier')+'</small><span class="gs-number">'+n.count+' af '+n.total+'</span>'+
      (n.score===null?'<p>For få sammenlignelige udtræk eller for gammel nyhedskilde til at vurdere afvigelsen.</p>':
      '<p>'+fmt(n.share)+' % af overskrifterne mod typisk '+fmt(n.volume.typical)+' % i '+n.days+' tidligere udtræk.</p>'+feature('Andel af overskrifter',n.a,size)+feature('Antal medier',n.b,size)+'<strong class="'+(n.flag?'gs-warn':'')+'">'+(n.flag?'Usædvanlig omtale':'Ingen markering')+' · '+signed(n.score,2)+'</strong>')+
      '<small>Omtale måler hverken alvor eller risiko.</small>'
    const headlines=reviewedLegacyNews(api.world?.news)
    const matches=at===frames.at(-1).at&&headlines?.success===frames.at(-1).news.success?(headlines.items||[]).filter(s=>s.time<=at&&s.time>at-DAY&&s.region===region&&topic.test(s.title)&&/^https:\/\//.test(s.url)):[]
    root.querySelector('#gsStories').innerHTML=(matches.length?'<h3>Bag omtalen</h3>'+matches.slice(0,5).map(s=>'<a href="'+escape(s.url)+'" target="_blank" rel="noopener noreferrer"><small>'+escape(s.source)+' · '+stamp(s.time)+'</small>'+escape(s.title)+' ↗</a>').join(''):'<small>Der er ingen tilhørende artikler i det aktuelle udtræk. Historikken gemmer kun optællinger.</small>')+'<a href="#marked/nyheder">Åbn nyhedsoversigten →</a>'
  }
  dateSelect.onchange=()=>show(false)
  show(false)
  return Object.assign(()=>{},{share:()=>({at:+dateSelect.value,region})})
}

export function mountXai(root,api){
  const status=api.status,rows=ranked(status).filter(r=>r.quality.ready)
  if(!rows.length){root.textContent='Ingen serier har tilstrækkelig historik og datakvalitet til en forklaring.';return}
  root.classList.add('gs-stack')
  const flags=rows.filter(r=>r.flag)
  root.innerHTML='<p class="gs-note">'+flags.length+' af '+rows.length+' vurderede serier er markeret. Serier kan have forskellige målefrekvenser. Kortpunkter er geografiske pejlemærker, ikke tegn på hvor en afvigelse opstår. Kun serier med kendt sted vises.</p><label>Vælg en måling<select class="gs-control" id="gsExplain">'+values(rows.map(r=>[r.id,(r.flag?'↑ ':'')+fmt(r.score,0)+' · '+r.label]))+'</select></label><div id="gsExplanation" class="gs-stack"></div>'
  const select=root.querySelector('#gsExplain')
  const results=new Map()
  function explain(id){
    const r=rows.find(a=>a.id===Number(id))||rows[0]
    select.value=String(r.id)
    if(!results.has(r.id))results.set(r.id,explainFeed(status.feeds.find(f=>f.id===r.id)))
    const x=results.get(r.id),spot=regionFor(r.id),points=new Map()
    locate.hidden=!spot
    for(const row of [r,...rows]){
      const geo=regionFor(row.id)
      if(!geo||points.has(geo[0]))continue
      points.set(geo[0],{id:row.id,label:geo[1]+' · '+fmt(row.score,0),lon:geo[2],lat:geo[3],detail:row.label,selected:r===row,color:row.flag?highlight:blue,size:4+row.score/16})
    }
    api.badge('AI · '+points.size+' steder · '+date(status.now))
    api.plot({points:[...points.values()],onPick:p=>explain(p.id)})
    const scale=Math.max(1,...x.contributions.map(c=>Math.abs(c.value)))
    const alt=x.counterfactual
    root.querySelector('#gsExplanation').innerHTML='<div class="gs-panel"><small>Observation: '+(r.quality.period==='intraday'?stamp(x.time):date(x.time)+' UTC')+' · '+escape(r.quality.frequency)+' · '+escape(elapsed(r.quality.age))+' ved udtræk</small><small>Dataudtræk: '+stamp(status.now)+' '+escape(snapshotWarning(status.now))+'</small><small>'+(spot?'Pejlemærke: '+escape(spot[1]):'Ingen entydig placering')+'</small><h3>'+escape(x.label)+'</h3><span class="gs-number">'+fmt(x.score,1)+' / 100</span><small>'+(x.flag?'Markeret':'Ikke markeret')+' · grænse '+ALERT_SCORE+' før afrunding. Modelindeks, ikke sandsynlighed eller prognose.</small><p>'+fmt(x.previous,5)+' → '+fmt(x.value,5)+' '+escape(x.unit)+'</p><small>'+signed(x.change,5)+' '+escape(x.changeUnit)+' mod en typisk ændring på '+signed(x.median,5)+'.</small></div>'+
      '<h3>Hvad trækker scoren op og ned?</h3><small>Udgangspunkt '+fmt(x.base,2)+' point. Hver søjle viser et Shapley-bidrag i point. Udgangspunkt + bidrag = score før afrunding; det forklarer modellen relativt til historiske medianinput, ikke årsager i verden.</small>'+x.contributions.map(c=>feature(c.name,c.value,scale)).join('')+
      (alt?'<div class="gs-panel"><h3>Hvis sidste tal var anderledes</h3><p>Med '+fmt(alt.value,6)+' '+escape(x.unit)+' ville scoren være '+fmt(alt.score,1)+' point.</p><small>Kun sidste måling ændres, og de tre input beregnes igen. Op til 32 trin testes mod medianændringen; det er ikke nødvendigvis den mindste mulige ændring eller en prognose.</small></div>':'')+
      '<details><summary>Model og forbehold</summary><p>'+escape(x.description)+'</p>'+x.models.map(m=>'<div class="gs-row"><span>'+escape(m.name)+'</span><b>'+fmt(m.score)+'</b></div>').join('')+'</details><a href="#radar/afvigelser/'+r.id+'">Åbn hele analysen →</a><a href="#marked/kildestatus/'+r.id+'">Se kildestatus →</a>'
  }
  const locate=document.createElement('button')
  locate.type='button';locate.className='gs-action';locate.textContent='Vis pejlemærke på kortet'
  locate.onclick=()=>{
    const spot=regionFor(Number(select.value))
    if(spot)api.fly({lon:spot[2],lat:spot[3],zoom:1.35})
  }
  select.parentElement.after(locate)
  select.onchange=()=>explain(select.value)
  explain(api.params.id)
  return Object.assign(()=>{},{share:()=>({id:select.value})})
}
