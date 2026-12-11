import {download, esc} from './radar-common.mjs'
import {snapshotAt, diffPoints, openHistory} from './history-store.mjs'
export {snapshotAt, diffPoints}

// Export the same prefix the user has seen, never later observations.
export function replayCSV(feed,now,index) {
  const rows = feed.points.slice(0,index+1).map(([time,v]) => [
    feed.id,new Date(now).toISOString(),
    feed.success==null?'':new Date(feed.success).toISOString(),
    new Date(time).toISOString(),String(v).replace('.',',')
  ].join(';'))
  return '\ufeffserie_id;udtraek_utc;kilde_hentet_utc;observation_utc;vaerdi\r\n'+rows.join('\r\n')+'\r\n'
}

const format = new Intl.NumberFormat('da-DK',{maximumFractionDigits:6})
const num = v => v && Math.abs(v)<.000001 ? v.toExponential(3).replace('.',',') : format.format(v)
const signed = v => (v>0?'+':'')+num(v)
const date = new Intl.DateTimeFormat('da-DK',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const monthName = new Intl.DateTimeFormat('da-DK',{year:'numeric',month:'long',timeZone:'UTC'})
const clock = new Intl.DateTimeFormat('da-DK',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'})
const stamped = new Intl.DateTimeFormat('da-DK',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'UTC'})
const reading = t => date.format(t)+(t%86400000?' · '+clock.format(t):'')
const glyph = {
  back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',end:'M6 5l7 7-7 7M18 5v14',
  play:'M7 4v16l12-8-12-8z',pause:'M8 5v14m8-14v14'
}
const icon = name => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[name]}"/></svg>`

let serial = 0
// The y-domain only uses observations already played. Spacing is by observation.
function chart(el,points,index,gradient) {
  const values = points.slice(0,index+1).map(p=>p[1])
  const lo = Math.min(...values), hi = Math.max(...values)
  const pad = (hi-lo)*.09 || Math.abs(hi)*.02 || 1
  const w = Math.max(el.clientWidth,220), h=190
  const compact = n => new Intl.NumberFormat('da-DK',{maximumSignificantDigits:5,notation:Math.abs(n)>=100000?'compact':'standard'}).format(n)
  const labels = (hi===lo?[hi]:[hi,(hi+lo)/2,lo]).map(v=>({v,txt:compact(v)}))
  const left = Math.min(w*.38,Math.max(...labels.map(x=>x.txt.length))*6.7+15)
  const x = i => left+(w-left-10)*i/Math.max(1,points.length-1)
  const y = v => 8+(hi+pad-v)/(hi-lo+2*pad)*(h-18)
  const line = values.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join('')
  el.dataset.left = left
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
   <defs><linearGradient id="${gradient}" x2="0" y2="1"><stop stop-color="#4ee8c7" stop-opacity=".23"/><stop offset="1" stop-color="#4ee8c7" stop-opacity="0"/></linearGradient></defs>
   ${labels.map(({v,txt})=>`<path d="M${left} ${y(v)}H${w-10}" stroke="#38516a" stroke-dasharray="3 4"/><text x="${left-9}" y="${y(v)+4}" text-anchor="end" fill="#b9cedf" font-size="11">${txt}</text>`).join('')}
   <path d="${line}V${h}H${left}Z" fill="url(#${gradient})"/>
   <path d="${line}" fill="none" stroke="#61eccd" stroke-width="2.2" stroke-linejoin="round"/>
   <path d="M${x(index)} 0V${h}" stroke="#8be7d6" stroke-dasharray="3 4"/>
   <circle cx="${x(index)}" cy="${y(values.at(-1))}" r="5" stroke="#122d42" stroke-width="2" fill="#baffee"/>
  </svg>`
}

function revisions(feed,prior,first,latestOnly) {
  if (latestOnly) return 'Viser det indlæste udtræk. Arkivet er ikke tilgængeligt.'
  if (first) return 'Første gemte udtræk i arkivet. Ændringer kan sammenlignes fra næste udtræk.'
  if (!prior || feed.unit!==prior.unit || feed.label!==prior.label || feed.kind!==prior.kind || feed.seriesType!==prior.seriesType)
    return 'Ny serie eller ændret definition siden forrige udtræk.'
  const {added,revised,removed} = diffPoints(prior.points,feed.points)
  const changes = revised.slice().reverse().map(([t,v,old]) =>
    `<li><span>${reading(t)}</span> <b>${num(old)} → ${num(v)}</b></li>`).join('')
  return `<div class="rr-counts"><div><b>${added.length}</b> Nye</div><div><b>${revised.length}</b> Rettede</div><div><b>${removed.length}</b> Udgået</div></div>
    ${changes?`<details><summary>Se rettede observationer</summary><ul>${changes}</ul></details>`:''}
    ${removed.length?'<p>Udgåede værdier kan være faldet uden for kildens tidsvindue.</p>':''}`
}

export function mount(root,ctx) {
  const gradient = 'rrFill'+(++serial), controller = new AbortController()
  let disposed=false, timer, observer, archive, current, previous, feeds, feed, index, warning=''
  let history, month
  let id = Number(ctx.parts?.[0] || 11)
  const cutoff = Number(ctx.parts?.[1] || Infinity), requested = Number(ctx.parts?.[2])
  const $ = sel => root.querySelector('.rr-'+sel)
  root.innerHTML = '<div class="rr-loading" role="status">Henter markedsarkivet…</div>'
  function stop(){
    clearInterval(timer)
    timer = null
    if (!disposed && $('play')) $('play').innerHTML = icon('play')+'Afspil'
  }
  function dispose() {
    disposed=true
    stop()
    observer?.disconnect()
    controller.abort()
  }
  function fill(time=cutoff,at=requested){
    const snapshots = archive?.runs || []
    const months=history?.months||[]
    const last=history?.last??snapshots.at(-1)?.at
    const count=months.reduce((n,m)=>n+m.count,0)
    root.innerHTML = `<section class="rr" aria-label="Afspil markedshistorik">
      <div class="rr-filters${month?' rr-durable':''}">
        <label>Markedsserie<select class="rr-series"></select></label>
        ${month?`<label>Arkivmåned · UTC<select class="rr-month" ${months.length===1?'disabled':''}>
          ${months.slice().reverse().map(m=>`<option value="${m.key}" ${m===month?'selected':''}>${monthName.format(m.first)}</option>`).join('')}
        </select></label>`:''}
        <label>Arkiveret udtræk · UTC<select class="rr-vintage" ${snapshots.length>1?'':'disabled'}>
        ${snapshots.length?snapshots.slice().reverse().map(({at})=>`<option value="${at}">${stamped.format(at)}${at===last?' · Seneste':''}</option>`).join(''):'<option>Indlæste data</option>'}
        </select></label>
      </div>
      ${month?`<p class="rr-coverage">${format.format(count)} udtræk gemt siden ${date.format(history.first)}. ${count===1?'Nye udtræk bliver gemt automatisk.':'Vælg et udtræk for at se, hvad der var registreret på det tidspunkt.'}</p>`:''}
      <p class="rr-warning" role="status" hidden></p>
      <div class="rr-main"></div>
    </section>`
    if(month)$('month').onchange=async e=>{
      stop()
      const next=months.find(m=>m.key===e.target.value)
      $('month').disabled=true
      $('main').inert=$('vintage').inert=$('series').inert=true
      $('warning').textContent='Henter arkivmåned…'
      $('warning').hidden=false
      try{
        const data=await history.loadMonth(next.key)
        if(disposed)return
        archive=data
        month=next
        warning=''
        fill(next.last,NaN)
        $('month').focus({preventScroll:true})
      }catch{
        if(disposed)return
        $('main').inert=$('vintage').inert=$('series').inert=false
        $('month').disabled=false
        $('month').value=month.key
        $('warning').textContent='Kunne ikke hente den valgte måned. Prøv igen.'
      }
    }
    $('series').onchange = e => { id=+e.target.value; warning=''; choose() }
    $('vintage').onchange = e => { warning=''; selectTime(+e.target.value) }
    selectTime(time,at)
  }
  function selectTime(time,at) {
    stop()
    observer?.disconnect()
    const previousTime = archive?.runs.findLast(run=>run.at<=time)?.at
    if (archive && previousTime==null) {
      // Do not leak or silently substitute later values for a pre-archive query.
      $('vintage').value=''
      $('vintage').disabled=false
      $('series').replaceChildren()
      $('series').disabled=true
      $('warning').hidden=true
      $('main').innerHTML='<p class="rr-notice">Tidspunktet ligger før det tilgængelige arkiv. Vælg et nyere udtræk.</p>'
      return
    }
    current = archive ? snapshotAt(archive,previousTime) : ctx.status
    previous = archive ? snapshotAt(archive,previousTime-1) : null
    if (archive) $('vintage').value=String(current.now)
    feeds = (current?.feeds || []).filter(f=>f.points?.length)
    $('series').innerHTML = feeds.map(f=>`<option value="${Number(f.id)}">${esc(f.label)}</option>`).join('')
    $('series').disabled=!feeds.length
    if(!feeds.length){
      $('main').innerHTML='<p class="rr-notice">Udtrækket indeholder ingen observationer.</p>'
      return
    }
    if (!feeds.some(f=>f.id===id)) {
      if (ctx.parts?.[0] || feed) warning='Den valgte serie har ingen observationer i dette udtræk. Viser en anden serie.'
      id=feeds[0].id
    }
    choose(at)
  }
  function choose(at){
    stop()
    observer?.disconnect()
    feed = feeds.find(f=>f.id===id)
    const {points,unit,label} = feed
    const prior = previous?.feeds.find(f=>f.id===id)
    $('series').value=String(id)
    index=Number.isFinite(at)?points.findLastIndex(p=>p[0]<=at):points.length-1
    const notices = [warning]
    if (feed.status!=='ok') notices.push('Kilden er markeret i datakataloget. Viser sidst tilgængelige værdier.')
    if (archive && ctx.status?.now>(history?.last??archive.runs.at(-1).at))
      notices.push('Der findes nyere data i kataloget end i arkivet.')
    $('warning').textContent=notices.filter(Boolean).join(' ')
    $('warning').hidden=!$('warning').textContent
    if (index<0) {
      $('main').innerHTML='<p class="rr-notice">Der findes ingen tidligere observation. <button class="rr-first">Gå til første observation</button></p>'
      $('first').onclick=()=>choose(points[0][0])
      return
    }
    const dates = points.map(p=>reading(p[0]))
    const single=points.length===1?'disabled':''
    $('main').innerHTML = `<div class="rr-stage">
      <div class="rr-when"><span class="rr-obs"></span><span class="rr-counter"></span></div>
      <h3>${esc(label)}</h3>
      <div class="rr-headline"><b class="rr-value"></b><span>${esc(unit)}</span><span class="rr-change"></span></div>
      <div class="rr-chart" title="Vælg en observation i grafen"></div>
      <div class="rr-endpoints"><span>${dates[0]}</span><span>${points.length>1?dates.at(-1):''}</span></div>
      <input class="rr-slider" type="range" min="0" max="${points.length-1}" step="1" value="${index}" aria-label="Observation på tidslinjen" ${single}>
      <div class="rr-player">
        <button class="rr-play" ${single}>${icon('play')}Afspil</button>
        <button class="rr-back" aria-label="Forrige observation" title="Forrige observation">${icon('back')}</button>
        <button class="rr-next" aria-label="Næste observation" title="Næste observation">${icon('forward')}</button>
        <button class="rr-end" aria-label="Seneste observation" title="Seneste observation">${icon('end')}</button>
        <select class="rr-speed" aria-label="Afspilningshastighed" ${single}><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
      </div>
      <p>Ét trin pr. observation. Tider i UTC. Ændringen gælder siden forrige observation.</p>
    </div>
    <aside class="rr-side">
      <h3>Hvad var registreret?</h3>
      <dl>
        <div><dt>Dataudtræk</dt><dd>${stamped.format(current.now)}</dd></div>
        <div><dt>Senest hentet fra kilden</dt><dd>${feed.success==null?'Ukendt':stamped.format(feed.success)}</dd></div>
      </dl>
      <p>Afspilleren viser observationer fra dette udtræk. En værdi kan være offentliggjort eller rettet efter observationsdatoen.</p>
      <h4>Siden forrige udtræk</h4>
      <div class="rr-diff">${revisions(feed,prior,!previous,!archive)}</div>
      <div class="rr-actions"><button class="rr-note">Skriv i journal</button><button class="rr-copy">Kopiér link</button><button class="rr-csv" title="Hent observationer frem til skyderen" aria-label="Hent CSV frem til valgt observation">CSV ↓</button></div>
      <div class="rr-links"><a href="#radar/afvigelser/${id}">Radar i dag ↗</a><a href="#radar/test/${id}">Test på aktuelle data ↗</a></div>
      <div role="status" class="rr-feedback"></div>
    </aside>`
    // At a month boundary only the comparison needs the previous checkpoint.
    // A missing file there must not hide a valid current snapshot.
    if(month&&current.now===month.first&&month.previous!==null){
      const diff=$('diff'), selected=feed
      diff.textContent='Henter forrige udtræk…'
      history.at(month.previous).then(before=>{
        if(!disposed&&diff.isConnected)
          diff.innerHTML=revisions(selected,before.feeds.find(f=>f.id===selected.id))
      }).catch(()=>{if(!disposed&&diff.isConnected)diff.textContent='Det forrige udtræk kunne ikke hentes.'})
    }
    $('copy').hidden=!archive
    $('note').hidden=typeof ctx.record!=='function'
    function paint() {
      const [t,value] = points[index]
      const prev=points[index-1]?.[1]
      const difference = value-prev
      $('obs').textContent=dates[index]+' UTC'
      $('counter').textContent=(index+1)+' / '+points.length
      $('value').textContent=num(value)
      $('change').textContent=index ? signed(difference)+' '+(unit==='%'?'procentpoint':unit) : 'Første observation'
      $('change').dataset.direction=difference>0?'up':difference<0?'down':''
      $('slider').value=String(index)
      $('slider').setAttribute('aria-valuetext',dates[index]+' · '+num(value)+' '+unit)
      $('back').disabled=!index
      $('next').disabled=$('end').disabled=index>=points.length-1
      $('feedback').textContent=''
      chart($('chart'),points,index,gradient)
    }
    function jump(i){
      stop()
      index=Math.max(0,Math.min(points.length-1,i))
      paint()
    }
    function play(){
      if (index===points.length-1) jump(0)
      $('play').innerHTML=icon('pause')+'Pause'
      timer=setInterval(()=>{
        if (document.hidden || disposed || !root.isConnected) { stop();return }
        index++
        paint()
        if (index===points.length-1) stop()
      },560/Number($('speed').value))
    }
    $('chart').onclick=e=>{
      const rect=e.currentTarget.getBoundingClientRect()
      const left=+e.currentTarget.dataset.left
      jump(Math.round((e.clientX-rect.x-left)/(rect.width-left-10)*(points.length-1)))
    }
    $('slider').oninput=e=>jump(+e.target.value)
    $('back').onclick=()=>jump(index-1)
    $('next').onclick=()=>jump(index+1)
    $('end').onclick=()=>jump(points.length-1)
    $('play').onclick=()=>timer?stop():play()
    $('speed').onchange=()=>{if(timer){stop();play()}}
    const permalink=()=>archive?'#radar/replay/'+id+'/'+current.now+'/'+points[index][0]:'#radar/replay/'+id
    $('csv').onclick=()=>{
      stop()
      download('QuantAtlas-'+id+'-'+current.now+'-'+points[index][0]+'.csv',replayCSV(feed,current.now,index),'text/csv;charset=utf-8')
      $('feedback').textContent='CSV indeholder observationerne frem til den valgte dato.'
    }
    $('note').onclick=()=>{
      stop()
      ctx.record({title:label+' · '+dates[index],feedId:id,href:permalink(),body:`${num(points[index][1])} ${unit} ved observationen ${dates[index]} UTC. Dataudtræk fra ${stamped.format(current.now)} UTC.`})
    }
    $('copy').onclick=async()=>{
      stop()
      const url = new URL(location.href)
      url.hash = permalink()
      const feedback=$('feedback')
      try { await navigator.clipboard.writeText(url.href); feedback.textContent='Link kopieret. Det virker, så længe udtrækket ligger i arkivet.' }
      catch { feedback.textContent=url.href }
    }
    paint()
    observer=new ResizeObserver(()=>{if(!disposed && $('chart'))chart($('chart'),points,index,gradient)})
    observer.observe($('chart'))
  }
  ;(async()=>{
    try {
      const h=ctx.history||await openHistory({signal:controller.signal})
      // The rolling copy can be newer briefly during a deployment.
      if(!(ctx.archive?.runs.at(-1)?.at>h.last&&cutoff>h.last)){
        const target=h.months.findLast(m=>m.first<=cutoff)||h.months[0]
        archive=await h.loadMonth(target.key)
        history=h
        month=target
      }
    }catch{if(disposed)return}
    if(disposed)return
    if(archive){fill();return}
    try {
      const data=ctx.archive || await fetch('./archive.json',{signal:controller.signal,cache:'no-cache'}).then(r=>{
        if (!r.ok) throw new Error('Arkivet er ikke tilgængeligt')
        return r.json()
      })
      if (disposed) return
      if (data.runs.length && snapshotAt(data,Infinity)){
        archive=data
        warning='Viser det korte arkiv. Hele historikken er midlertidigt utilgængelig.'
      }
    } catch { if(disposed) return }
    if(!archive && cutoff!==Infinity){
      root.innerHTML='<p class="rr-notice">Arkivet kunne ikke åbnes. Det valgte udtræk kan derfor ikke vises. <a href="#radar/replay">Åbn seneste data</a></p>'
      return
    }
    fill()
  })()
  return dispose
}
