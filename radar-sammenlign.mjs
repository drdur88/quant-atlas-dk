import {date, download, esc, num, signed} from './radar-common.mjs'
import {qualityOf} from './radar-quality.mjs'

const groups=[
  ['Krypto · time','hour',[15,92,93,94]],
  ['Valuta og VIX · dag','day',[27,28,33,50,53,14]],
  ['Råvarer · dag','day',['WTI','Brent','HH','TTF','RB','HO']],
  ['Elpris · kvarter','quarter',['DK1','DK2']],
  ['Guld og økonomi · måned','month',[74,13,71,78,30]]
]
const labels={27:'USD/DKK',28:'USD/NOK',33:'USD/JPY',50:'EUR/USD',53:'EUR/SEK',14:'VIX',
  74:'Guld',13:'Forbrugerpriser i Danmark',71:'Majs',78:'Geopolitisk risiko',30:'Ledende indikator i USA',
  DK1:'DK1 · Vestdanmark',DK2:'DK2 · Østdanmark',HO:'ULSD',TTF:'TTF-gas',RB:'RBOB-benzin'}
const alias=id=>id==='11'?'WTI':id==='23'?'DK1':id
export const supportsComparison=id=>groups.some(([,,ids])=>ids.some(key=>String(key)===alias(String(id))))
const stamp=(t,period)=>date(t,period==='hour'||period==='quarter')
const limits=(value,lo,hi)=>Math.max(lo,Math.min(hi,value))
const nearestIndex=(rows,t)=>rows.reduce((best,row,i)=>Math.abs(row[0]-t)<Math.abs(rows[best][0]-t)?i:best,0)
const relative=(v,start)=>100*(v/start-1)
const safe=(t,v,now)=>Number.isSafeInteger(t)&&t>0&&t<=now&&t<=8.64e15&&Number.isFinite(v)

// Match equal stored time keys, not necessarily equal fixing or release times.
// Daily/monthly data frequently store dates rather than exact observation times.
// Exclude future delivery and previously cached energy groups with errors.
export function seriesFor(status,energy){
  const sources=new Map()
  for(const feed of status?.feeds||[]){
    if(!qualityOf(feed,status).ready)continue
    sources.set(alias(String(feed.id)),{...feed,href:'#katalog/kilde/'+feed.id,now:status.now})
  }
  for(const group of Object.values(energy?.groups||{})){
    if(group.attempted>group.success)continue
    for(const item of group.items||[]){
      if(item.cached)continue
      const power=['DK1','DK2'].includes(item.id)
      sources.set(item.id,{...item,label:item.name+' · '+item.source,now:energy.now,
        href:'#energi/'+(power?'el/':'priser/')+item.id})
    }
  }
  const all=[]
  for(const [group,period,ids] of groups){
    for(const key of ids){
      const id=String(key),f=sources.get(id)
      if(!Array.isArray(f?.points))continue
      const points=new Map(f.points.filter(p=>Array.isArray(p)&&safe(p[0],p[1],f.now)))
      if(points.size<3)continue
      // Do not market a changed cadence as quarter-hourly/hourly just because its
      // source ID is listed in a group. Three keys only establish two gaps.
      const times=[...points.keys()].sort((a,b)=>a-b),gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
      const median=gaps[Math.floor(gaps.length/2)]
      if(period==='hour'&&median!==3600000||period==='quarter'&&median!==900000||
        period==='day'&&(median<86400000||median>2*86400000)||
        period==='month'&&(median<26*86400000||median>35*86400000))continue
      all.push({id,group,period,points,unit:f.unit,href:f.href,label:f.label,name:labels[id]||f.label.split(' · ')[0]})
    }
  }
  return all
}

// Preserve the existing comma-delimited export. Header cells are text; CSV
// quoting alone does not stop spreadsheet formula-like leading characters.
export function comparisonCsv(pair,rows){
  const columns=pair.map(s=>{
    let text=s.name+' ('+s.unit+')'
    if(/^[\s\uFEFF]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text
    return '"'+text.replaceAll('"','""')+'"'
  })
  const key=pair[0].period==='day'||pair[0].period==='month'?'registreret_dato_ikke_samtidig_kurs':'registreret_interval_ikke_udgivelsestid'
  return ['UTC,'+columns.join(',')+',tidsnoegle_type',...rows.map(([t,a,b])=>[new Date(t).toISOString(),a,b,key].join(','))].join('\r\n')
}

export function pairedRows(a,b){
  if(a.period!==b.period||a.id===b.id)return []
  const rows=[]
  for(const [t,x] of a.points){
    const y=b.points.get(t)
    if(Number.isSafeInteger(t)&&Number.isFinite(x)&&Number.isFinite(y))rows.push([t,x,y])
  }
  return rows.sort((a,b)=>a[0]-b[0])
}

// Pearson correlation of adjacent changes, never of price levels.
// The raw view uses first differences so zero and negative prices are valid.
export function correlation(rows,percent){
  if(rows.length<11||percent&&rows.some(([,a,b])=>a<=0||b<=0))return null
  const changes=i=>rows.slice(1).map((r,j)=>percent?relative(r[i],rows[j][i]):r[i]-rows[j][i])
  const mean=v=>v.reduce((sum,n)=>sum+n,0)/v.length
  const x=changes(1),y=changes(2),u=mean(x),v=mean(y)
  let xx=0,yy=0,xy=0
  for(let i=0;i<x.length;i++){
    xx+=(x[i]-u)**2
    yy+=(y[i]-v)**2
    xy+=(x[i]-u)*(y[i]-v)
  }
  const r=xy/Math.sqrt(xx*yy)
  return Number.isFinite(r)?limits(r,-1,1):null
}

function options(list){
  return groups.map(([name])=>{
    const members=list.filter(s=>s.group===name)
    return members.length?`<optgroup label="${name}">${members.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</optgroup>`:''
  }).join('')
}

const coord=v=>+v.toFixed(2)
function path(points){
  return 'M'+points.map(([x,y])=>coord(x)+','+coord(y)).join('L')
}
function axis(v,span){
  return num(v,limits(2-Math.floor(Math.log10(span)),0,6))
}
function plot(node,rows,pair,percent){
  const width=node.clientWidth,small=width<500
  const start=rows[0][0],end=rows.at(-1)[0],height=small?322:360
  const left=small?55:76,right=width-9
  const x=t=>left+(right-left)*(t-start)/(end-start)
  const a=rows.map(r=>percent?relative(r[1],rows[0][1]):r[1])
  const b=rows.map(r=>percent?relative(r[2],rows[0][2]):r[2])
  const lines=[]
  function panel(top,bottom,label,curves){
    const vals=curves.flatMap(c=>c.values)
    if(percent)vals.push(0)
    const lo=Math.min(...vals),hi=Math.max(...vals),pad=(hi-lo)*.085||Math.abs(lo)*.01||1
    const span=hi-lo+2*pad
    const y=v=>bottom-(v-lo+pad)/span*(bottom-top)
    const grid=[hi,(hi+lo)/2,lo].map((val,i)=>{
      if(hi===lo&&i!==1)return ''
      return `<path class="sc-grid" d="M${left} ${y(val)}H${right}"/><text x="${left-7}" y="${y(val)+4}" text-anchor="end">${axis(val,span)}</text>`
    }).join('')
    const line=curves.map(({values,key})=>{
      const points=rows.map(([t],i)=>[x(t),y(values[i])])
      lines.push(points)
      return `<path class="sc-curve sc-${key}" d="${path(points)}"/><circle class="sc-${key}" data-dot="${lines.length-1}" r="4.3"/>`
    }).join('')
    return `<text class="sc-title" x="0" y="${top-10}">${esc(label)}</text>${grid}
      ${percent?`<path class="sc-base" d="M${left} ${y(0)}H${right}"/>`:''}${line}`
  }
  const split=Math.round(height*(percent ? .57 : .45))
  const upper=panel(23,split,percent?'Fra periodens start (%)':'A · '+pair[0].unit,percent?
    [{values:a,key:'a'},{values:b,key:'b'}]:[{values:a,key:'a'}])
  const lower=panel(split+44,height-30,percent?'A minus B (procentpoint)':'B · '+pair[1].unit,percent?
    [{values:a.map((v,i)=>v-b[i]),key:'diff'}]:[{values:b,key:'b'}])
  const steps=width>=860?4:width>=660?3:width>=480?2:1
  let marks='',lastTick=110
  for(let i=1;i<steps;i++){
    const time=rows[nearestIndex(rows,start+(end-start)*i/steps)][0],tick=x(time)
    if(tick>186&&width-tick>186&&tick-lastTick>135){
      marks+=`<text x="${tick}" y="${height-5}" text-anchor="middle">${stamp(time,pair[0].period)}</text>`
      lastTick=tick
    }
  }
  node.innerHTML=`<svg width="100%" height="${height}" aria-hidden="true">
    ${upper}${lower}<path class="sc-cross" d="M0 19V${split+4} M0 ${split+40}V${height-25}"/>
    ${marks}
    <text x="0" y="${height-5}">${stamp(start,pair[0].period)}</text>
    <text x="${width}" y="${height-5}" text-anchor="end">${stamp(end,pair[0].period)}</text>
  </svg>`
  const cursor=node.querySelector('.sc-cross'),dots=node.querySelectorAll('[data-dot]')
  return {
    move(i){
      cursor.setAttribute('transform','translate('+x(rows[i][0])+' 0)')
      dots.forEach((dot,j)=>{
        dot.setAttribute('cx',lines[j][i][0])
        dot.setAttribute('cy',lines[j][i][1])
      })
    },
    nearest(clientX){
      const t=start+(clientX-node.getBoundingClientRect().left-left)/(right-left)*(end-start)
      return nearestIndex(rows,t)
    }
  }
}

export function mount(root,{status,energy,parts=[],level='explorer'}){
  const candidates=seriesFor(status,energy)
  const peers=a=>candidates.filter(b=>pairedRows(a,b).length>=3)
  const list=candidates.filter(a=>peers(a).length)
  if(!list.length){
    root.innerHTML='<div class="rd-empty" role="status"><h2>Ingen fælles observationer</h2><p>To serier skal have mindst tre fælles tidspunkter. Prøv at hente data igen.</p></div>'
    return
  }
  const detail=level!=='explorer'
  root.innerHTML=`<section class="sc-view">
    <div class="rd-intro"><div><h2>Sammenlign markeder</h2>
      <p>Vælg en serie. Liste B viser serier med samme typiske frekvens og fælles registrerede tidsnøgler.</p></div>
      ${detail?'<button class="rd-btn" data-csv>Hent udsnit som CSV</button>':''}</div>
    <div class="rd-block sc-card">
      <div class="sc-pair">${['A','B'].map((key,i)=>`<div class="sc-pick">
        <label><span>${key}</span><select aria-label="Serie ${key}">${i?'':options(list)}</select></label>
        <div class="sc-quote"><strong></strong><small></small></div></div>`).join('')}</div>
      <div class="sc-toolbar"><div role="group" aria-label="Visning">
        <button data-scale="rel">Ændring i %</button><button data-scale="raw">Egne enheder</button></div>
        <div role="group" aria-label="Zoom">
        <button data-zoom="out" aria-label="Zoom ud">−</button><button data-zoom="in" aria-label="Zoom ind">+</button>
        <button data-zoom="all">Hele perioden</button></div></div>
      <p class="sc-notice" role="status" hidden></p>
      <div class="sc-time"><strong></strong><span></span></div>
      <div class="sc-plot" role="slider" aria-label="Tidspunkt for begge grafer" aria-describedby="scHelp" aria-valuemin="1" tabindex="0"></div>
      <p class="sc-help" id="scHelp">Træk på grafen eller brug piletasterne. Zoom ind omkring markøren.</p>
    </div>
    <div class="sc-notes"></div>
  </section>`
  const $=s=>root.querySelector(s)
  const [first,second]=root.querySelectorAll('.sc-pick select'),quotes=root.querySelectorAll('.sc-quote')
  const chart=$('.sc-plot'),notice=$('.sc-notice'),scales=root.querySelectorAll('[data-scale]')
  const zoomIn=$('[data-zoom="in"]'),zoomOut=$('[data-zoom="out"]'),reset=$('[data-zoom="all"]')
  let rows,pair,visible,low,high,pos,graph,percent,preferPercent=parts[2]!=='raw'
  function move(i){
    pos=limits(i,low,high)
    const row=rows[pos],when=stamp(row[0],pair[0].period)
    $('.sc-time strong').textContent=when+(pair[0].period==='day'||pair[0].period==='month'?'':' DK')
    const values=pair.map((s,k)=>{
      const v=row[k+1],start=rows[low][k+1]
      const precision=['27','28','33','50','53','HO','RB'].includes(s.id)?4:2
      const raw=num(v,precision)+' '+s.unit,delta=percent?signed(relative(v,start))+' %':signed(v-start,precision)+' '+s.unit
      quotes[k].firstElementChild.textContent=raw
      quotes[k].lastElementChild.textContent=delta
      return s.name+' '+raw+', ændring '+delta
    })
    $('.sc-time span').textContent=percent?'A minus B  '+signed(relative(row[1],rows[low][1])-relative(row[2],rows[low][2]))+' procentpoint':'Ændring siden start i egne enheder'
    chart.setAttribute('aria-valuenow',pos-low+1)
    chart.setAttribute('aria-valuetext',[when,...values].join('. '))
    graph.move(pos-low)
  }
  function draw(){
    graph=plot(chart,visible,pair,percent)
    move(pos)
  }
  function render(update=true,warning=''){
    visible=rows.slice(low,high+1)
    const canScale=visible.every(([,a,b])=>a>0&&b>0)
    percent=preferPercent&&canScale
    scales[0].disabled=!canScale
    scales.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.scale==='rel')===percent)))
    notice.textContent=[warning,canScale?'':'Udsnittet har nul eller negative værdier. Brug egne enheder her.'].filter(Boolean).join(' ')
    notice.hidden=!notice.textContent
    zoomOut.disabled=reset.disabled=visible.length===rows.length
    zoomIn.disabled=visible.length<=3
    chart.setAttribute('aria-valuemax',visible.length)
    draw()
    const help=percent?'Begge linjer starter ved 0 %. Nederst vises forskellen i relative ændringer, ikke et investeringsafkast eller en prisforskel i fælles valuta.':'Graferne har hver sin skala. De små tal viser ændringen fra udsnittets start.'
    const r=correlation(visible,percent),changes=percent?'procentvise ændringer':'ændringer i egne enheder'
    const stats=r==null?'Kræver mindst 10 ændringer og variation i begge serier.':num(r,3)+' for '+(visible.length-1)+' par af '+changes+'.'
    $('.sc-notes').innerHTML=`<p><b>${visible.length} fælles tidsnøgler af ${rows.length}</b> · ${help}</p><p><b>Tid:</b> ${pair[0].period==='day'||pair[0].period==='month'?'Samme registrerede dato/periode er ikke nødvendigvis samme klokkeslæt. Fixing, markedslukning og offentliggørelse kan ligge på forskellige tidspunkter.':'Tidsnøgler kan betegne intervalstart eller afsluttet interval; de dokumenterer ikke samtidig offentliggørelse.'} Afstanden mellem fælles nøgler kan variere.</p>
      ${detail?`<p><b>Korrelation</b> · ${stats} Samvariation forklarer ikke årsagen eller viser samtidige handelsmuligheder.</p>`:''}
      ${level==='quant'?`<p><b>Metode</b> · Kun identiske registrerede tidsnøgler indgår, uden udfyldning af huller.
        Pearson r beregnes på ${percent?'100 × (xₜ / xₜ₋₁ − 1)':'xₜ − xₜ₋₁'} i begge serier.
        ${percent?'Kurverne viser 100 × (xₜ / x₀ − 1) med ny startværdi ved zoom.':''}</p>`:''}
      <div class="sc-sources">${pair.map((s,i)=>`<a href="${s.href}">${i?'B':'A'} · ${esc(s.label)} ↗</a>`).join('')}</div>`
    if(update&&location.hash.startsWith('#radar/sammenlign')){
      const windowPart=visible.length===rows.length?'':'/'+rows[low][0]+'/'+rows[high][0]
      history.replaceState(history.state,'','#radar/sammenlign/'+pair[0].id+'/'+pair[1].id+'/'+(preferPercent?'rel':'raw')+windowPart)
    }
  }
  function select(initial=false){
    const a=list.find(s=>s.id===first.value)||list[0],valid=peers(a)
    const wanted=initial?alias(parts[1]):a.id===second.value?pair[0].id:second.value
    const b=valid.find(s=>s.id===wanted)||valid.find(s=>s.group===a.group)||valid[0]
    pair=[a,b]
    first.value=a.id
    first.title=a.label
    second.innerHTML=options(valid)
    second.value=b.id
    second.title=b.label
    rows=pairedRows(a,b)
    low=0
    high=rows.length-1
    let warning=''
    if(initial&&((parts[0]&&a.id!==alias(parts[0]))||(wanted&&wanted!==b.id))){
      warning='Den valgte sammenligning er utilgængelig. Du ser et andet par med fælles data.'
    }else if(initial&&parts[3]){
      const l=rows.findIndex(r=>r[0]===Number(parts[3])),h=rows.findIndex(r=>r[0]===Number(parts[4]))
      if(l>=0&&h-l>=2){low=l;high=h}
      else warning='Det valgte udsnit er udløbet. Du ser hele den fælles periode.'
    }
    pos=high
    render(!initial,warning)
  }
  first.value=alias(parts[0])||list[0].id
  first.onchange=second.onchange=()=>select()
  scales.forEach(b=>b.onclick=()=>{preferPercent=b.dataset.scale==='rel';render()})
  function zoom(factor){
    const span=limits(Math.floor((high-low)*factor),2,rows.length-1)
    const mid=pos-Math.floor(span/2)
    low=factor<1?limits(mid,low,high-span):limits(mid,0,rows.length-1-span)
    high=low+span
    render()
  }
  zoomIn.onclick=()=>zoom(.5)
  zoomOut.onclick=()=>zoom(2)
  reset.onclick=()=>{low=0;high=pos=rows.length-1;render()}
  chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);move(low+graph.nearest(e.clientX))}
  chart.onpointermove=e=>move(low+graph.nearest(e.clientX))
  chart.onkeydown=e=>{
    const next={Home:low,End:high,ArrowLeft:pos-1,ArrowRight:pos+1,ArrowDown:pos-1,ArrowUp:pos+1,PageUp:pos+10,PageDown:pos-10}[e.key]
    if(Number.isFinite(next)){e.preventDefault();move(next)}
  }
  if(detail)$('[data-csv]').onclick=()=>{
    download('QuantAtlas-'+pair[0].id+'-'+pair[1].id+'.csv',comparisonCsv(pair,visible),'text/csv')
  }
  select(true)
  const observer=new ResizeObserver(draw)
  observer.observe(chart)
  return ()=>observer.disconnect()
}
