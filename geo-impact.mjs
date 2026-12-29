import {day,duration,firstIndex,limit,markets,change,dayKey,parseDate,validate,explain,marketComparison} from './geo-impact-model.mjs'
import {impactWeekRows,saveCsv} from './free-data-export.mjs?v=751'

const fmt=(n,d=1)=>Number.isFinite(n)?n.toLocaleString('da-DK',{maximumFractionDigits:d}):'—'
const signed=(n,d=1)=>!Number.isFinite(n)?'—':(n>0?'+':'')+fmt(n,d)
const pct=n=>Number.isFinite(n)?signed(n)+' %':'Ukendt'
const date=new Intl.DateTimeFormat('da-DK',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const short=new Intl.DateTimeFormat('da-DK',{timeZone:'UTC',day:'numeric',month:'short'})
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const tone=r=>r.reason?'#96aaba':!r.flag?'#81c5fb':r.score<0?'#ffa174':'#6ff6ce'

function driverBars(report){
  if(!report.drivers.length)return '<p>Kategorierne er ufuldstændige. Der vises kun totaler.</p>'
  const max=Math.max(1,...report.drivers.map(d=>Math.abs(d.diff)))
  return '<p>Bidrag i antal passager i forhold til ugegennemsnittet.</p>'+report.drivers.map(d=>
    '<div class="gi-driver"><span>'+d.name+'</span><b>'+signed(d.diff)+'</b>'+
    '<i><em class="'+(d.diff<0?'gi-less':'')+'" style="width:'+50*Math.abs(d.diff)/max+'%"></em></i></div>'
  ).join('')+'<p>Før afrunding summerer bidragene til '+signed(report.delta)+' passager. Skibstype siger ikke, hvilken last skibet havde.</p>'
}

function bars(report,at){
  const max=Math.max(1,...report.past.map(p=>p.total||0))
  const labels=report.past.map((w,i)=>short.format(at-(12-i)*7*day)+' · '+(w.total===null?'ukendt':fmt(w.total)))
  return '<div class="gi-bars" role="img" aria-label="Passager efter ugeslut. '+labels.join('. ' )+'">'+
    report.past.map((w,i)=>'<i title="'+labels[i]+'" class="'+(w.total===null?'gi-empty':'')+'" style="height:'+
      (w.total===null?100:w.total/max*100)+'%"></i>').join('')+'</div>'+
    '<small class="gi-axis"><span>'+short.format(at-84*day)+'</span><span>Ugetal</span><span>'+short.format(at)+'</span></small>'
}

export function mountImpact(root,api){
  const data=validate(api.history),params=api.params||{}
  const places=(api.world?.passages?.items||[]).filter(p=>
    Object.hasOwn(data.series,p.id)&&typeof p.name==='string'&&Number.isFinite(p.lon)&&Number.isFinite(p.lat))
  if(!places.length)throw Error('Ingen gyldige koordinater')
  const last=parseDate(data.end),start=last-(duration-1)*day
  const lag=Math.max(0,Math.floor((Date.now()-last)/day))
  let chosen=places.find(p=>p.id===params.id)||places.find(p=>p.id==='chokepoint1')||places[0]
  let market=Object.hasOwn(markets,params.market)?Number(params.market):11
  let index=duration-1,timer
  const requested=parseDate(params.date)
  if(requested!==null&&requested>=start+firstIndex*day&&requested<=last)index=(requested-start)/day
  const expired=params.date&&requested!==start+index*day
  const el=document.createElement('div')
  el.className='gs-stack gi'
  root.replaceChildren(el)
  const find=s=>el.querySelector(s)
  el.innerHTML=`
    ${expired?'<small class="gs-warn">Datoen er uden for arkivet. Seneste uge er valgt.</small>':''}
    <select class="gs-control" aria-label="Vælg skibspassage" data-gi="site">${places.map(p=>'<option value="'+p.id+'">'+escape(p.name)+'</option>').join('')}</select>
    <button class="gs-action" type="button" data-gi="locate">Vis passage på kortet</button>
    <div class="gi-time">
      <div class="gi-row"><span>7 døgn til og med</span><b data-gi="date"></b></div>
      <input type="range" min="${firstIndex}" max="${duration-1}" step="1" aria-label="Ugens sidste dag" data-gi="day">
      <div class="gi-controls">
        <button type="button" class="gs-action" aria-label="En uge tilbage" data-gi="back">−7 d.</button>
        <button type="button" class="gs-action" data-gi="play">Afspil</button>
        <button type="button" class="gs-action" aria-label="En uge frem" data-gi="next">+7 d.</button>
        <button type="button" class="gs-action" data-gi="last">Nyeste</button>
      </div>
    </div>
    <div class="gs-panel gi-summary" data-gi="summary" aria-live="polite"></div>
    <details data-gi="explanation"><summary>Forklar afvigelsen</summary><div data-gi="drivers"></div><button class="gs-action" type="button" data-gi="export">Hent ugegrundlag (CSV)</button><small>Den valgte uge og de 12 referenceuger med datadækning, passager, eventuelle kategorier og z-score. Markedspriser er ikke med i dette udtræk.</small></details>
    <div class="gs-panel">
      <h3>Trafik og marked</h3>
      <select class="gs-control" data-gi="market" aria-label="Markedsserie">${Object.entries(markets).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')}</select>
      <div data-gi="prices"></div>
      <small>Samvariation viser ingen årsag. Få uger kan give store udsving.</small>
    </div>
    <div data-gi="alerts"></div>
    <button class="gs-action" type="button" data-gi="scenario">Simulér en lukning →</button>
    <details><summary>Datakvalitet og metode</summary>
      <div data-gi="quality"></div>
      <p>En uge tæller passager i begge retninger. Samme skib kan indgå flere gange. Dage uden offentliggjort tal behandles som ukendte. De offentliggjorte totaler kan være påvirket af AIS-dækningen.</p>
      <p>Scoren er forskellen fra de 12 forudgående, adskilte ugers gennemsnit divideret med deres stikprøvestandardafvigelse. Grænsen er ±2,5. Sæson og gentagne tests på tværs af ruter kan udløse markeringer.</p>
      <p>Vi beregner Pearsons r for op til 12 ugentlige procentændringer i både passager og markedsserie. Ugens sidste kurs må højst være tre dage gammel. Mindst otte komplette par og variation i begge serier kræves. Historiske tal kan være revideret.</p>
    </details>
    <small><a target="_blank" rel="noopener noreferrer" href="https://portwatch.imf.org/">IMF PortWatch ↗</a> · seneste ugeslut ${date.format(last)}<br>Markedsdata fra <a href="#katalog">datakataloget</a></small>`
  const field=k=>find('[data-gi="'+k+'"]')
  const track=field('day'),play=field('play')
  function render(){
    const at=start+index*day
    const list=places.map(site=>({site,r:explain(data.series[site.id],index)}))
    const {r}=list.find(item=>item.site===chosen)
    const flags=list.filter(item=>item.r.flag).sort((a,b)=>Math.abs(b.r.score)-Math.abs(a.r.score))
    const m=marketComparison(r,data.prices[market],index)
    field('site').value=chosen.id
    field('market').value=String(market)
    field('date').textContent=date.format(at)
    track.value=String(index)
    track.setAttribute('aria-valuetext',date.format(at))
    field('back').disabled=index<=firstIndex
    field('next').disabled=field('last').disabled=index>=duration-1
    field('scenario').hidden=!['chokepoint1','chokepoint2','chokepoint4','chokepoint10'].includes(chosen.id)
    const tag=r.reason?'Ikke vurderet':r.flag?(r.score<0?'Usædvanligt lavt':'Usædvanligt højt'):'Inden for grænsen'
    const status=r.score===null?tag:tag+' · z '+signed(r.score,2)
    field('summary').innerHTML=`
      <div class="gi-row"><span class="gs-number">${fmt(r.current)}</span><span>passager på 7 døgn</span></div>
      <div class="gi-row"><span>Ugen før · ${fmt(r.previous)}</span><b>${pct(change(r.current,r.previous))}</b></div>
      <div class="gi-row"><span>12 ugers snit · ${fmt(r.typical)}</span><b>${pct(change(r.current,r.typical))}</b></div>
      ${bars(r,at)}
      <b style="color:${tone(r)}">${status}</b>
      ${r.reason?'<small>'+r.reason+'</small>':''}
      ${r.flag?'<small>Kontrollér også AIS-dækning og sæson.</small>':''}
      ${lag>14?'<small class="gs-warn">Seneste udtræk slutter for '+lag+' dage siden.</small>':''}`
    field('drivers').innerHTML=`
      ${r.score!==null?'<p>'+signed(r.delta)+' passager i forhold til gennemsnittet. Én standardafvigelse er '+fmt(r.sigma,2)+' passager. Grænsen ligger ved ca. ±'+fmt(limit*r.sigma,2)+' passager fra snittet.</p>':''}
      ${r.correction!==null?'<p>Ved '+fmt(r.current+r.correction)+' passager i ugen ('+signed(r.correction)+') ville scoren være lige inden for grænsen.</p>':''}
      ${driverBars(r)}`
    field('prices').innerHTML=`
      <div class="gi-row"><span>Passager · ugeændring</span><b>${pct(m.x)}</b></div>
      <div class="gi-row"><span>Marked · ugeændring</span><b>${pct(m.y)}</b></div>
      <small>${m.a&&m.b?short.format(start+m.b.i*day)+' · '+fmt(m.b.price,4)+' → '+short.format(start+m.a.i*day)+' · '+fmt(m.a.price,4):'Der mangler priser for perioden.'}</small>
      <div class="gi-row"><span>Korrelation · ${m.pairs} par</span><b>${m.r===null?'Ukendt':'r = '+fmt(m.r,2)}</b></div>`
    field('alerts').innerHTML=`
      <h3>${flags.length} markeringer på globussen</h3>
      <div class="gs-list">${flags.map(({site,r})=>'<button type="button" data-gi-pick="'+site.id+'" aria-pressed="'+(site===chosen)+'"><span>'+escape(site.name)+'</span><b style="color:'+tone(r)+'">z '+signed(r.score,2)+'</b></button>').join('')}</div>
      <small>Orange er lavt, mint er højt. Blå er inden for grænsen. Grå kan ikke vurderes.</small>`
    field('quality').innerHTML='<p>'+r.count+' af 91 dage med tal. '+r.complete+' af 12 referenceuger er komplette. Der kan vælges mellem '+(duration-firstIndex)+' slutdatoer.</p>'
    api.badge?.(chosen.name+' · '+short.format(at)+' · '+status)
    api.plot({points:list.map(({site,r})=>({id:site.id,lat:site.lat,lon:site.lon,label:site.name,
      selected:site===chosen,size:site===chosen?8:r.flag?6:3.5,color:tone(r)})),onPick:p=>pick(p.id)})
  }
  function focus(){api.fly({lat:chosen.lat,lon:chosen.lon,zoom:1.75})}
  function pick(id){
    const place=places.find(p=>p.id===id)
    if(!place)return
    stop();chosen=place;render()
  }
  function stop(){
    clearInterval(timer);timer=null
    play.textContent='Afspil'
    field('summary').setAttribute('aria-live','polite')
  }
  function seek(i){
    stop();index=Math.max(firstIndex,Math.min(i,duration-1));render()
  }
  field('site').onchange=e=>pick(e.target.value)
  field('locate').onclick=focus
  field('market').onchange=e=>{market=Number(e.target.value);render()}
  track.oninput=()=>seek(+track.value)
  field('back').onclick=()=>seek(index-7)
  field('next').onclick=()=>seek(index+7)
  field('last').onclick=()=>seek(duration-1)
  field('scenario').onclick=()=>api.open('scenario',{id:chosen.id})
  field('export').onclick=()=>saveCsv('QuantAtlas-ugegrundlag-'+chosen.id+'-'+dayKey(start+index*day)+'.csv',impactWeekRows(data,chosen,index))
  field('alerts').onclick=e=>{
    const button=e.target.closest('[data-gi-pick]')
    if(button){pick(button.dataset.giPick);field('site').focus()}
  }
  play.onclick=()=>{
    if(timer)return stop()
    if(index>=duration-1)seek(firstIndex)
    play.textContent='Pause'
    field('summary').setAttribute('aria-live','off')
    timer=setInterval(()=>{
      if(document.hidden)return stop()
      index=Math.min(duration-1,index+7);render()
      if(index===duration-1)stop()
    },1100)
  }
  render()
  const cleanup=()=>{stop();el.remove()}
  cleanup.share=()=>({id:chosen.id,market,date:dayKey(start+index*day)})
  return cleanup
}
