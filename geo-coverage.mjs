import {sites,archive,coveragePair,coverageFreshness,AIS_CHANGE_NOTICE,AIS_REGIME_BEFORE,coverageRegime} from './coverage-model.mjs?v=749'
import {shippingMap} from './globe-vessels.mjs?v=749'
import {coverageRows,coverageSummary,saveCsv} from './free-data-export.mjs?v=751'

const stamp=at=>new Date(at).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'})
const number=n=>n.toLocaleString('da-DK')
const mint='#64f7d0',gold='#ffd080',grey='#b4c6d6'
const credits=`<small><a target="_blank" rel="noopener" href="https://openwaters.io/ais/">Open Waters AIS</a> · Data: <a href="https://www.aishub.net/" target="_blank" rel="noopener">AISHub contributors</a> (kilderegime før 1. januar 2027)</small>
  <details><summary>Kilder og brug</summary>
  <p>Indeholder data fra <a href="https://openwaters.io/ais/faq/license/">Open Waters AIS volunteer database</a> og <a href="https://www.adsb.lol/">adsb.lol</a> under <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>. <a href="./history/coverage.json">Hent optællingerne</a>.</p>
  <p>Mulige bidrag til skibskortet fra <a href="https://www.digitraffic.fi/">Fintraffic / digitraffic.fi</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), <a href="https://www.barentswatch.no/en/articles/api-terms-and-conditions/">BarentsWatch</a> og <a href="https://www.kystverket.no/">Kystverket</a> (<a href="https://data.norge.no/nlod/en/2.0">NLOD 2.0</a>).</p></details>`
const notice='<small class="gs-note" data-cov="source-change"><a href="'+AIS_CHANGE_NOTICE+'" target="_blank" rel="noopener">Kildeskift 1. januar 2027 (Open Waters, 17. december 2026):</a> AISHub og aisstream.io udgår. Andre kilder fortsætter. Der kan komme færre positioner; faktisk ændring er ikke verificeret. Arkivgrænse: 00 UTC, ikke bekræftet skiftetid.</small>'
function reading(sample,previous,name,kind,frameAt,previousAt){
  const r=coveragePair(kind,sample,previous,frameAt,previousAt)
  const regime=r.regime?'<small>'+ (r.regime.id===AIS_REGIME_BEFORE?'Kilderegime før 1. januar 2027.':'Anmeldt kilderegime fra 1. januar 2027; faktisk kildeindhold ikke verificeret.')+'</small>':''
  const transition=r.comparison==='ikke_sammenlignelig_kildeskift'?'<small>Ingen ændring beregnet på tværs af kildeskiftet.</small>':''

  if(r.state==='unavailable')return '<div><span>'+name+'</span><b>Ingen måling</b><small>Ingen valideret stikprøve; trafikniveau ukendt.</small>'+regime+transition+'</div>'
  const explanation=r.count===0?'0 friske positioner modtaget · trafikniveau ukendt.':'Medianalder '+r.age+' sek. ved stikprøven'
  return '<div><span>'+name+'</span><strong>'+number(r.count)+'</strong><small>'+explanation+'</small>'+
    regime+transition+(r.delta===null?'':'<small>'+(r.delta>0?'+':'')+number(r.delta)+' modtagne positioner siden sidst</small>')+'</div>'
}
export function mountCoverage(root,api){
  const saved=archive(api.history),frames=saved.frames
  let index=frames.findIndex(f=>f.at===api.params.at)
  const missingAt=api.params.at!==undefined&&index<0
  if(index<0)index=frames.length-1
  let replacement=missingAt&&Number.isFinite(api.params.at)&&Math.abs(api.params.at)<=8640000000000000?'Den delte stikprøve ('+new Date(api.params.at).toISOString()+') findes ikke længere. Viser senest gemte stikprøve i stedet.':''
  let site=sites.find(p=>p.id===api.params.id)||sites[0],live=api.params.now==='1'||index<0
  let timer,controller,play,remaining=20
  root.classList.add('gs-stack')
  root.innerHTML=`<div class="cov-tabs"><button data-cov="samples">16 områder</button><button data-cov="now">Skibe nu</button></div>
    <div class="gs-stack" data-cov="body"></div>${credits}`
  const el=k=>root.querySelector('[data-cov="'+k+'"]'),body=el('body')
  function halt(){
    clearTimeout(timer);clearInterval(play);play=null
    controller?.abort();controller=null
    if(el('play'))el('play').textContent='Afspil'
  }
  function focus(){api.fly({lat:site.lat,lon:site.lon,zoom:1.8})}
  function select(id){
    site=sites.find(p=>p.id===id)||site
    update()
  }
  function update(){
    const frame=frames[index],prev=frames[index-1],row=frame.rows[site.id],last=prev?.rows[site.id]
    el('when').textContent=stamp(frame.at)+' · dansk tid'
    const freshness=coverageFreshness(saved)
    el('freshness').textContent=freshness.latest?'Seneste gemte stikprøve: '+stamp(freshness.latest)+' · '+freshness.ageMinutes+' min. gammel. '+(freshness.overdue?'Ingen nyere gemt stikprøve i over 6 timer; aktuel trafikdækning ukendt.':'Normalt ca. 3 timer mellem udgivelser.'): 'Tidspunkt for seneste stikprøve ukendt.'
    el('replacement').textContent=replacement;el('replacement').hidden=!replacement
    el('area').value=site.id
    el('time').value=index
    el('time').setAttribute('aria-valuetext',stamp(frame.at))
    el('measures').innerHTML=reading(row[0],last?.[0],'Skibe','ship',frame.at,prev?.at)+reading(row[1],last?.[1],'Fly i luften','plane',frame.at,prev?.at)
    el('impact').hidden=!site.passage
    el('check').textContent=row.some(r=>!r?.[0])?'Uden friske positioner er trafikniveauet ukendt.':'Optælling af modtagne positioner. Dækningen kan variere.'
    if(prev)el('check').textContent+=' Viste ændringer er i forhold til '+stamp(prev.at)+'.'
    const cooldowns=Object.entries(saved.retryUntil||{}).filter(([,at])=>at>Date.now())
    if(cooldowns.length)el('check').textContent+=' Kildebegrænsning: '+cooldowns.map(([kind,at])=>(kind==='ship'?'Skibe':'Fly')+' tidligst nyt forsøg '+stamp(at)).join(' · ')+'.'
    const totals=coverageSummary(api.history,site.id)
    el('archiveSummary').textContent=totals.map(t=>(t.kind==='ship'?'Skibe':'Fly')+': '+t.positions+' med positioner, '+t.zero+' uden friske positioner, '+t.unavailable+' uden valideret måling').join(' · ')+(new Set(frames.map(f=>coverageRegime('ship',f.rows[site.id][0],f.at)?.id)).size>1?' · Arkivet spænder over det anmeldte skibskildeskift.':'')
    el('archiveCount').textContent=frames.length+' stikprøver for '+site.name+'.'
    const points=sites.map(p=>{
      const ok=frame.rows[p.id].filter(r=>r?.[0]).length
      return {...p,label:p.name,detail:ok+' af 2 kilder med positioner',selected:site===p,size:site===p?7:4.5,color:[grey,gold,mint][ok]}
    })
    api.plot({points,onPick:p=>select(p.id)})
    api.badge('Stikprøve · '+stamp(frame.at))
  }
  function samples(){
    body.innerHTML=`<label>Radius 100 km omkring<select class="gs-control" data-cov="area">${sites.map(s=>'<option value="'+s.id+'">'+s.name+'</option>').join('')}</select></label>
      <p class="gs-note" data-cov="replacement" role="status" hidden></p>
      <button class="gs-action" type="button" data-cov="locate">Vis område på kortet</button>
      <details data-cov="archive"><summary>Hent stikprøver og se arkivdækning</summary>
      <p data-cov="archiveCount"></p><p data-cov="archiveSummary"></p>
      <button class="gs-action" type="button" data-cov="exportArea">Hent valgt område (CSV)</button>
      <button class="gs-action" type="button" data-cov="exportAll">Hent alle områder (CSV)</button>
      <small>Optællinger, UTC-tider, positionernes alder, aldersgrænse, kilde og licens. CSV markerer det anmeldte skibskildeskift; skibsændringer beregnes ikke på tværs af grænsen. Referencetiden er lokal hentetid for skibe og udbyderens svartid for fly, ikke et individuelt fartøjs positionstid. Nul friske positioner er ikke dokumentation for ingen trafik; manglende valideret måling er tom i CSV.</small></details>
      ${notice}
      <div class="gs-panel"><small data-cov="when"></small><small data-cov="freshness" role="status"></small><div data-cov="measures" class="cov-counts" aria-live="polite"></div><small data-cov="check"></small></div>
      <div class="cov-replay" ${frames.length<2?'hidden':''}><input data-cov="time" type="range" min="0" max="${frames.length-1}" aria-label="Gemte stikprøver"><button data-cov="play">Afspil</button></div>
      <button class="gs-action" data-cov="go">Åbn skibe og fly her →</button>
      <button class="gs-action" data-cov="impact">Undersøg skibspassager →</button>
      <div class="cov-legend"><span>2 kilder med positioner</span><span>1 kilde med positioner</span><span>0 kilder med positioner</span></div>
      <details><summary>Hvad tæller med?</summary>
      <p>Hver stikprøve tæller forskellige skibe med positioner fra de seneste fem minutter og fly med højdemåling og position fra det seneste minut. Alderen gælder ved målingen. En tom måling kan betyde manglende modtagere. Farven viser, om kilderne har positioner, ikke hvor stor en del af al trafik vi ser.</p>
      <p>Data hentes ved udgivelse cirka hver tredje time. Kun optællinger, medianalder og tid gemmes. Den lokale trafikvisning bruger en anden flykilde og egne filtre.</p></details>`
    el('area').onchange=e=>select(e.target.value)
    el('locate').onclick=focus
    el('time').oninput=e=>{halt();replacement='';index=Number(e.target.value);update()}
    el('play').onclick=()=>{
      if(play){halt();return}
      if(index===frames.length-1)index=0
      replacement='';update()
      el('play').textContent='Pause'
      play=setInterval(()=>{index++;update();if(index>=frames.length-1)halt()},1350)
    }
    el('go').onclick=()=>api.open('traffic',{lat:site.lat,lon:site.lon,kind:'both',hub:'centre'})
    el('impact').onclick=()=>api.open('impact',{id:'chokepoint'+site.passage})
    el('exportArea').onclick=()=>saveCsv('QuantAtlas-daekning-'+site.id+'.csv',coverageRows(api.history,site.id))
    el('exportAll').onclick=()=>saveCsv('QuantAtlas-daekning-alle.csv',coverageRows(api.history,'all'))
    update()
  }
  async function load(){
    halt()
    const active=controller=new AbortController()
    const signal=AbortSignal.any([active.signal,AbortSignal.timeout(14500)])
    el('refresh').disabled=true
    el('info').textContent='Henter skibspositioner…'
    const {available,ships}=await shippingMap(signal)
    if(controller!==active)return
    el('refresh').disabled=false
    const points=ships.map(({lon,lat,age},i)=>({id:'m'+i,lon,lat,size:2.4,color:age>180?'#86b6de':mint,
      label:'Skib · '+Math.round(age)+' sek.',kind:'ship'}))
    api.plot({points,onPick:({lon,lat})=>api.open('traffic',{lat,lon,kind:'ship',hub:'centre'})})
    const time=new Date().toLocaleTimeString('da-DK',{timeZone:'Europe/Copenhagen'})
    api.badge(available?'AIS · udpluk kl. '+time:'AIS · ingen forbindelse')
    el('quantity').textContent=!available?'Ingen validerede kortfelter':number(points.length)+' viste positioner'
    el('info').textContent=available?available+' af 4 kortfelter · hentet kl. '+time+' dansk tid.':'Kortet kunne ikke hentes. Prøv igen, eller brug de gemte stikprøver.'
    if(available&&--remaining>0){
      el('refresh').textContent='Sæt på pause'
      timer=setTimeout(load,30000)
    }else{
      timer=null
      el('refresh').textContent='Hent igen'
    }
  }
  function world(){
    api.plot({points:[]})
    body.innerHTML=`<div class="gs-panel"><strong class="gs-title" data-cov="quantity">Globalt skibskort</strong><small data-cov="info" role="status"></small>
      <div class="cov-legend"><span>Op til 3 min.</span><span class="older">3 til 5 min.</span></div></div>
      ${notice}
      <button class="gs-action" type="button" data-cov="world">Vis hele verden</button>
      <button class="gs-action" data-cov="go">Vis skibe ved kortets midte →</button>
      <button class="gs-action" data-cov="refresh">Hent igen</button>
      <small>Tryk på et punkt for den lokale visning. I tætte områder vælger kilden ét skib pr. gruppe af pixels. Antallet er kun viste punkter. Alder ved kortets tilblivelse.</small>
      <small>Opdaterer hvert 30. sekund i op til 10 minutter. Uden for modtagernes rækkevidde mangler positioner.</small>`
    el('world').onclick=()=>api.fly({lon:15,lat:30,zoom:1})
    el('go').onclick=()=>{const {lat,lon}=api.view();api.open('traffic',{lat,lon,kind:'ship',hub:'centre'})}
    el('refresh').onclick=()=>{
      if(timer){halt();timer=null;el('refresh').textContent='Hent igen'}
      else{remaining=20;load()}
    }
    remaining=20;load()
  }
  function mode(now){
    halt();live=now
    el('samples').setAttribute('aria-pressed',String(!now))
    el('now').setAttribute('aria-pressed',String(now))
    if(now)world()
    else samples()
  }
  el('samples').disabled=frames.length===0
  el('samples').onclick=()=>{if(live)mode(false)}
  el('now').onclick=()=>{if(!live)mode(true)}
  const visibility=()=>{
    if(!document.hidden)return
    halt()
    if(live){timer=null;el('refresh').disabled=false;el('refresh').textContent='Hent igen';el('info').textContent='Opdatering sat på pause.'}
  }
  document.addEventListener('visibilitychange',visibility)
  mode(live)
  function cleanup(){halt();document.removeEventListener('visibilitychange',visibility)}
  cleanup.share=()=>live?{now:'1'}:{at:frames[index].at,id:site.id}
  return cleanup
}
