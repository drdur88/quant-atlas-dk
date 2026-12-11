// A small directed acyclic model. All slopes are editable examples, never estimates.
// Values travel in percentage changes (%) or percentage points (pp.), as marked.
const groups = {
  passages: ['Skibsruter','Passager',[-.20,-.35,-.28],-40],
  ports: ['Havne','Import',[-.06,-.40,-.05],-20],
  oil: ['Olielagre','Olielager',[-.32,0,0],-10],
  gas: ['Gaslagre i USA','Gaslager',[0,0,-.38],-10],
  euGas: ['Gaslagre i Europa','Fyldningsgrad',[0,0,-.42],-10]
}
// In topological order. Each node describes a separate change from a baseline.
const nodes = {
  source: ['Udgangspunkt',0,10,50],
  oil: ['WTI-olie',11,30,16],
  freight: ['Søfragt',0,30,50],
  gas: ['Naturgas',0,30,84],
  logistics: ['Transport',0,50,31],
  power: ['El · DK1',23,50,77],
  cpi: ['Priser · DK',13,70,31],
  margin: ['Driftsmargin',4,70,77,'pp.'],
  rate: ['€STR',6,90,31,'pp.'],
  equity: ['Aktier',10,90,77]
}
const ids=Object.keys(nodes)
const edges=[
  ['source','oil',0,.5],['source','freight',0,.7],['source','gas',0,.5],
  ['oil','logistics',.20,.7],['freight','logistics',.40,.7],
  ['gas','power',.35,1],
  ['logistics','cpi',.08,.3],['power','cpi',.04,.3],
  ['logistics','margin',-.07,.2],['power','margin',-.04,.2],
  ['cpi','rate',.20,.6],['margin','equity',.75,1.4],['rate','equity',-1.5,2]
]
const notes={
  source:'Skub til udgangspunktet ovenfor. Vælg et af de tre næste led for at ændre, hvor meget der føres videre.',
  oil:'Antag en ændring i prisen på WTI-råolie. Antallet af passager siger i sig selv intet om mængden af olie om bord.',
  freight:'Angiv, hvor følsom den tænkte pris på søfragt er over for ændringen i det valgte udgangspunkt.',
  gas:'Angiv en tænkt prisændring for naturgas. Henry Hub er en amerikansk referencepris, ikke en lokal måling af LNG-trafik.',
  logistics:'Kombinér de to bidrag til ændringen i en importørs transportomkostninger. Kontrollér selv, om brændstof allerede indgår i fragtprisen.',
  power:'Angiv et muligt gennemslag i elprisen i Vestdanmark. Regnestykket medtager hverken vind, net eller den faktiske produktionsfordeling.',
  cpi:'Beregn en tænkt ændring i det danske prisniveau. Den svarer ikke direkte til en årlig inflationstakt.',
  margin:'Hvad sker der med en virksomheds driftsmargin, hvis omkostningerne ændrer sig? Vælg et eksempel og angiv selv følsomheden.',
  rate:'Afprøv et muligt rentesvar i euroområdet. Modellen forbinder to områder via en fri antagelse. Den afspejler ingen centralbanks beslutningsregel.',
  equity:'Kombinér margin og rente i et hypotetisk aktiescenarie. Den amerikanske markedsserie nedenfor er kun en historisk reference.'
}
const companies=[
  {label:'Importør · Danmark',short:'Importør · DK',slopes:[-.07,-.04]},
  {label:'Apple · USA',short:'Apple · USA',slopes:[-.03,-.01]},
  {label:'Industrivirksomhed · Tyskland',short:'Industri · DE',slopes:[-.04,-.10]}
]
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=(n,d=2)=>Number.isFinite(n)?Number(n.toFixed(d)).toLocaleString('da-DK',{maximumFractionDigits:d}):'–'
const signed=(n,d=2)=>(Number(n.toFixed(d))>0?'+':'')+fmt(n,d)
const unit=id=>nodes[id][4]||'%'
const delta=(id,n)=>signed(n,unit(id)==='pp.'?3:2)+' '+unit(id)
const stamp=t=>Number.isFinite(new Date(t).getTime())&&t!=null?new Date(t).toLocaleDateString('da-DK',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'}):'Ukendt dato'
const bounded=(n,lo,hi,initial)=>typeof n==='number'&&Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):initial
const num=s=>typeof s==='string'&&/^-?\d+(?:\.\d+)?$/.test(s)?Number(s):NaN

export function scenario(point,group,parts=[]){
  const [, ,slopes,initial]=groups[group]
  const max=group==='euGas'&&point?.value>0?Math.max(0,Math.min(100,Math.floor(100*(100/point.value-1)+1e-8))):100
  const overrides=String(parts[3]||'').split(',')
  const company=Math.round(bounded(num(parts[4]),0,companies.length-1,0))
  const weights=edges.map(([from,to,base,limit],i)=>{
    const preset=to==='margin'?companies[company].slopes[from==='logistics'?0:1]:slopes[i]??base
    return Number(bounded(num(overrides[i]),-limit,limit,preset).toFixed(2))
  })
  return {
    id:point.id,group,max,weights,
    shock:Math.round(bounded(num(parts[1]),-100,max,initial)),
    active:ids.includes(parts[2])?parts[2]:group==='gas'||group==='euGas'?'gas':group==='ports'?'freight':'oil',
    company
  }
}

export function simulate(state) {
  const values=Object.fromEntries(ids.map(k=>[k,0]))
  values.source=state.shock
  const contributions=edges.map(([from,to],i)=>{
    const amount=values[from]*state.weights[i]
    values[to]+=amount
    return {from,to,amount,i}
  })
  return {values,contributions}
}

export function scenarioLink(state){
  return ['#radar','netvaerk',encodeURIComponent(state.id),state.shock,state.active,state.weights.join(','),state.company].join('/')
}

function rowsOf(world){
  return Object.keys(groups).flatMap(group=>(world?.[group]?.items||[])
    .filter(p=>p?.id&&p.name).map(p=>({...p,group})))
}

function observation(row){
  const measured=Number.isFinite(row.value)
  const period=['ports','passages'].includes(row.group)?'7 dage til og med ':''
  const source=['ports','passages'].includes(row.group)?'IMF PortWatch':row.group==='euGas'?'KYOS':'EIA'
  let diff=''
  if(measured&&Number.isFinite(row.previous)){
    if(row.unit==='%')diff=signed(row.value-row.previous)+' pp.'
    else if(row.previous>0)diff=signed(100*(row.value/row.previous-1),1)+' %'
  }
  const link=/^https?:\/\//i.test(row.url)?'<a href="'+esc(row.url)+'" target="_blank" rel="noopener noreferrer">'+source+' ↗</a>':source
  return '<b>'+(measured?fmt(row.value,3)+' '+esc(row.unit):'Intet målepunkt')+'</b>'+
    (diff?' · '+diff+' på en uge':'')+'<br>'+period+stamp(row.date)+' · '+link+(row.cached?' · Tidligere gemt':'')
}

function reference(id,state,ctx) {
  const feedId=nodes[id][1]
  const gas=id==='gas'
  const feed=gas?ctx.energy?.groups?.energySpot?.items?.find(x=>x.id==='HH'):ctx.status?.feeds?.find(x=>x.id===feedId)
  if(id==='margin'&&state.company!==1)return ''
  if(!feedId&&!gas)return ''
  const point=feed?.points?.findLast?.(p=>Number.isFinite(p?.[0])&&Number.isFinite(p?.[1]))
  const item=point?esc(feed.label||feed.name)+' · <b>'+fmt(point[1],3)+' '+esc(feed.unit)+'</b> · '+stamp(point[0])+
    (feed.cached||feed.status&&feed.status!=='ok'?' · Tidligere gemt':''):'Ingen observation i dette udtræk.'
  const more=gas?'<a href="#energi/priser/HH/90">Se gaspriser →</a>':
    '<a href="#katalog/kilde/'+feedId+'">Kilde</a><a href="#radar/afvigelser/'+feedId+'">Afvigelser</a>'+
    '<a href="#radar/replay/'+feedId+'">Historik</a><a href="#radar/relationer/'+feedId+'">Sammenhænge</a><a href="#radar/test/'+feedId+'">Test hypoteser →</a>'
  return '<div class="nx-reference"><span class="nx-kicker">'+(id==='margin'?'Regnskabstal · anden måling':'Målt reference')+'</span><p>'+item+'</p><div>'+more+'</div></div>'
}

function graphNodes(){
  return ids.map(id=>{
    const [label,,x,y]=nodes[id]
    return '<button type="button" class="nx-node" data-nx-node="'+id+'" style="--nx-x:'+x+'%;--nx-y:'+y+'%" aria-controls="nxDetail">'+
      '<span>'+label+'</span><b>–</b></button>'
  }).join('')
}

function controls(row,state){
  const id=state.active
  const terms=edges.flatMap(([from,to,,limit],i)=>{
    if(to!==id)return []
    const title=from==='source'?groups[row.group][1]:nodes[from][0]
    return ['<div class="nx-editor"><label for="nxSlope'+i+'">'+title+' → '+nodes[id][0]+'</label>'+
      '<output for="nxSlope'+i+'"></output><input type="range" id="nxSlope'+i+'" data-nx-slope="'+i+'" min="-'+limit+'" max="'+limit+'" step="0.01" value="'+state.weights[i]+'">'+
      '<small data-nx-expr="'+i+'"></small></div>']
  })
  if(!terms.length)return '<p>Brug skyderen øverst til at ændre udgangspunktet. Alle andre tal følger med.</p><button type="button" data-nx-act="start">Til skyderen ↑</button>'
  return '<div class="nx-kicker">Dine antagelser</div>'+terms.join('')+'<small>Faktoren angiver ændringen i næste led pr. enhed i det foregående. Sæt den til 0 for at afbryde forbindelsen.</small>'
}

// SVG follows actual button positions so text, hit areas and arrows share one layout.
function connect(chart,active,weights) {
  const canvas=chart.querySelector('svg')
  const base=chart.getBoundingClientRect()
  if(!base.width||!base.height)return
  const vertical=base.width<760
  const positions=Object.fromEntries([...chart.querySelectorAll('[data-nx-node]')].map(b=>{
    const rect=b.getBoundingClientRect()
    return [b.dataset.nxNode,{x:rect.left-base.left+rect.width/2,y:rect.top-base.top+rect.height/2,w:rect.width,h:rect.height}]
  }))
  const related=new Set([active])
  for(const [a,b] of [...edges].reverse())if(related.has(b))related.add(a)
  const downstream=new Set([active])
  for(const [a,b] of edges)if(downstream.has(a))downstream.add(b)
  // Split incoming and outgoing arrows at the node boundary, including the
  // two paths that cross between logistics, electricity, prices and margin.
  function port(index,side){
    const same=edges.flatMap((e,i)=>e[side]===edges[index][side]&&e[0]!=='rate'?[i]:[])
    return (same.indexOf(index)-(same.length-1)/2)*15
  }
  const defs=['mute','hot','off'].map(kind=>'<marker id="nx-'+kind+'" viewBox="0 0 8 8" refX="8" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--nx-'+kind+')"/></marker>').join('')
  const paths=edges.map(([from,to],i)=>{
    const a=positions[from],b=positions[to]
    const kind=weights[i]===0?'off':related.has(to)||downstream.has(from)?'hot':'mute'
    let d
    if(from==='rate'&&to==='equity'){
      d=vertical?'M'+(a.x+a.w/2)+' '+a.y+' H'+(b.x-b.w/2-2):'M'+a.x+' '+(a.y+a.h/2)+' V'+(b.y-b.h/2-2)
    }else if(vertical){
      const start=a.y+a.h/2,end=b.y-b.h/2-2,m=(start+end)/2
      const x=a.x+port(i,0),y=b.x+port(i,1)
      d='M'+x+' '+start+' C'+x+' '+m+' '+y+' '+m+' '+y+' '+end
    }else{
      const start=a.x+a.w/2,end=b.x-b.w/2-2,m=(start+end)/2
      const x=a.y+port(i,0),y=b.y+port(i,1)
      d='M'+start+' '+x+' C'+m+' '+x+' '+m+' '+y+' '+end+' '+y
    }
    return '<path d="'+d+'" stroke="var(--nx-'+kind+')" stroke-width="'+(kind==='hot'?2:1.5)+'" marker-end="url(#nx-'+kind+')" class="nx-'+kind+'"/>'
  }).join('')
  canvas.innerHTML='<defs>'+defs+'</defs>'+paths
}

export function mount(root,ctx) {
  const rows=rowsOf(ctx.world)
  if(!rows.length){
    root.innerHTML='<div class="nx-panel">Ingen målinger fra kortet. <a href="#marked">Se kildestatus i Markedsblik →</a></div>'
    return
  }
  const parts=ctx.parts||[]
  const found=rows.find(p=>p.id===parts[0])
  let row=found||rows.find(p=>p.id==='chokepoint6')||rows[0]
  let state=scenario(row,row.group,found?parts:[])
  const options=Object.entries(groups).map(([group,[label]])=>{
    const list=rows.filter(p=>p.group===group)
    return list.length?'<optgroup label="'+label+'">'+list.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</optgroup>':''
  }).join('')
  root.innerHTML=`<section class="nx-view" aria-label="Afhængigheder og scenarier">
    ${parts[0]&&!found?'<p role="status">Dette punkt mangler i udtrækket. Viser '+esc(row.name)+' med standardantagelser i stedet.</p>':''}
    <div class="nx-panel nx-top">
      <div>
        <div class="nx-line"><label class="nx-kicker" for="nxPoint">Målt på globussen</label>
        <button type="button" data-nx-act="map">Vis på globussen ↗</button></div>
        <select id="nxPoint">${options}</select>
        <p data-nx-observed></p>
      </div>
      <div class="nx-shock">
        <div class="nx-line"><label for="nxShock">Hvad hvis <span data-nx-kind></span> ændrer sig?</label>
        <output for="nxShock"></output></div>
        <input id="nxShock" type="range" min="-100" step="1">
        <div class="nx-line"><small>−100 %</small><span data-nx-base></span><small data-nx-max></small></div>
        <div class="nx-line nx-presets">
          <button type="button" data-shock="-40">−40 %</button><button type="button" data-shock="-10">−10 %</button>
          <button type="button" data-shock="0">0 %</button><button type="button" data-shock="10">+10 %</button>
          <button type="button" data-nx-act="reset">Nulstil</button>
        </div>
      </div>
    </div>
    <div class="nx-graph">
      <div class="nx-line nx-legend">
        <h3>Mulige følgevirkninger</h3><span>Scenarie · egne antagelser</span>
      </div>
      <div class="nx-chart"><svg aria-hidden="true" width="100%" height="100%" fill="none"></svg>${graphNodes()}</div>
      <div class="nx-line nx-help">
        <span>Vælg et led for at se regnestykket og ændre faktorerne.</span>
        <span>pp. = procentpoint · Stiplede pile er slået fra</span>
      </div>
    </div>
    <div class="nx-panel nx-detail" id="nxDetail">
      <div data-nx-caption></div>
      <div data-nx-controls></div>
    </div>
    <div class="nx-footer">
      <details>
        <summary>Sådan beregnes scenariet</summary>
        <p>Alle pile er hypoteser. Startværdierne er regneeksempler valgt til denne øvelse. De er hverken estimeret på data eller bevis for årsagssammenhænge.</p>
        <p>Kun niveauet for startpunktet bygger på den viste måling. Et fald på 10 % i en fyldningsgrad på 60 % giver f.eks. 54 %. Netværket bruger den relative ændring på −10 %. Resultaterne kan derfor være ens for steder med samme antagelser.</p>
        <p>For hvert led ganges ændringen med den valgte faktor. Bidragene lægges sammen uden tidsforskydning eller tilbagekobling. Regnestykket bruger uafrundede tal. Markedsserierne er baggrund for videre undersøgelser og kan have andre observationstidspunkter.</p>
        <p>Et delt link husker dine indstillinger. Når der kommer en ny måling, bruger linket det nye udgangspunkt. Gem i journalen for at fastholde de viste tal.</p>
      </details>
      <div class="nx-actions">
        <button type="button" data-nx-act="share">Kopiér link</button>
        <button type="button" data-nx-act="portfolio">Test på min portefølje</button>
        <button type="button" data-nx-act="record">Til journal →</button>
      </div>
      <input hidden readonly aria-label="Kopiér scenarielink" data-nx-link><small role="status" data-nx-notice></small>
    </div>
  </section>`
  const view=root.querySelector('.nx-view')
  const $=s=>view.querySelector(s)
  const chart=$('.nx-chart'),selector=$('#nxPoint'),shock=$('#nxShock')
  const kind={passages:'skibstrafikken',ports:'importen',gas:'lageret',oil:'lageret',euGas:'fyldningsgraden'}
  const nodesUI=[...chart.querySelectorAll('.nx-node')]
  // Keep the browser's Back target in sync with completed edits, not each
  // intermediate input event during a drag.
  function remember(){
    if(location.hash.split('/')[1]==='netvaerk')
      history.replaceState(history.state,'',scenarioLink(state))
  }
  function renderSource(){
    selector.value=row.id
    selector.title=row.name
    $('[data-nx-observed]').innerHTML=observation(row)
    $('[data-nx-kind]').textContent=kind[row.group]
    shock.max=state.max
    shock.value=state.shock
    $('[data-nx-max]').textContent=signed(state.max)+' %'
    $('[data-shock="10"]').disabled=state.max<10
    $('[data-nx-node="source"] span').textContent=groups[row.group][1]
    renderSelection()
  }
  function renderSelection(){
    const id=state.active
    const label=id==='source'?row.name:nodes[id][0]
    const picker=id==='margin'?'<label for="nxCompany">Eksempel på virksomhed</label><select id="nxCompany">'+
      companies.map((c,i)=>'<option value="'+i+'"'+(state.company===i?' selected':'')+'>'+c.label+'</option>').join('')+
      '</select><small>Ved skift får begge faktorer nye eksempelværdier. De bygger ikke på virksomhedsdata.</small>':''
    $('[data-nx-caption]').innerHTML='<div class="nx-line"><h3>'+esc(label)+'</h3><b data-nx-total></b></div><p>'+notes[id]+'</p>'+
      picker+'<div data-nx-ref>'+reference(id,state,ctx)+'</div>'
    $('[data-nx-controls]').innerHTML=controls(row,state)
    for(const b of nodesUI)b.setAttribute('aria-pressed',String(b.dataset.nxNode===id))
    update()
  }
  function update(){
    const {values,contributions}=simulate(state)
    const pct=signed(state.shock)+' %'
    $('output[for=nxShock]').textContent=pct
    shock.setAttribute('aria-valuetext',pct)
    for(const button of view.querySelectorAll('[data-shock]'))button.setAttribute('aria-pressed',String(+button.dataset.shock===state.shock))
    const level=row.value*(1+state.shock/100)
    const n=row.group==='passages'?'ca. '+fmt(level,0):fmt(level)
    $('[data-nx-base]').textContent=Number.isFinite(row.value)?'Scenarie · '+n+' '+row.unit:'Niveau ukendt'
    const companyNode=$('[data-nx-node=margin]')
    companyNode.querySelector('span').textContent=companies[state.company].short
    companyNode.title='Driftsmargin · '+companies[state.company].label
    companyNode.setAttribute('aria-label',companyNode.title+' '+delta('margin',values.margin))
    for(const b of nodesUI){
      const id=b.dataset.nxNode
      b.querySelector('b').textContent=delta(id,values[id])
      b.dataset.nxSign=values[id]<0?'minus':values[id]>0?'plus':'zero'
    }
    $('[data-nx-total]').textContent=delta(state.active,values[state.active])
    for(const c of contributions.filter(t=>t.to===state.active)){
      const slope=fmt(state.weights[c.i])
      $('output[for=nxSlope'+c.i+']').textContent=slope
      $('#nxSlope'+c.i).setAttribute('aria-valuetext',slope)
      $('[data-nx-expr="'+c.i+'"]').textContent=delta(c.from,values[c.from])+' × '+slope+' = '+delta(c.to,c.amount)
    }
    $('[data-nx-link]').hidden=true
    $('[data-nx-notice]').textContent=''
    connect(chart,state.active,state.weights)
  }
  selector.onchange=()=>{
    row=rows.find(p=>p.id===selector.value)
    state=scenario(row,row.group)
    renderSource()
  }
  shock.oninput=()=>{state.shock=+shock.value;update()}
  view.addEventListener('input',e=>{
    if(e.target.dataset.nxSlope==null)return
    state.weights[+e.target.dataset.nxSlope]=+e.target.value
    update()
  })
  view.addEventListener('change',e=>{
    if(e.target.id!=='nxCompany')return remember()
    state.company=+e.target.value
    edges.forEach(([from,to],i)=>{
      if(to!=='margin')return
      state.weights[i]=companies[state.company].slopes[from==='logistics'?0:1]
      $('#nxSlope'+i).value=state.weights[i]
    })
    $('[data-nx-ref]').innerHTML=reference('margin',state,ctx)
    update()
    remember()
  })
  view.addEventListener('click',async e=>{
    const button=e.target.closest('button')
    if(!button)return
    const {nxAct:action,shock:preset,nxNode:id}=button.dataset
    if(id){
      state.active=id
      renderSelection()
      if($('#nxDetail').getBoundingClientRect().top>innerHeight-115){
        $('#nxDetail').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      }
    }
    if(preset!=null){state.shock=+preset;shock.value=preset;update()}
    if(action==='reset'){state=scenario(row,row.group);renderSource()}
    if(id||preset!=null||action==='reset')remember()
    if(action==='start')shock.focus()
    if(action==='map')ctx.map(row.id)
    if(action==='portfolio')location.hash=scenarioLink(state).replace('#radar/netvaerk/','#radar/portefoelje/scenarie/')
    if(action==='share'){
      const url=new URL(scenarioLink(state),location.href).href
      try{
        await navigator.clipboard.writeText(url)
        $('[data-nx-notice]').textContent='Linket er kopieret.'
      }catch{
        const field=$('[data-nx-link]')
        field.hidden=false;field.value=url;field.select()
        $('[data-nx-notice]').textContent='Kopiér det markerede link.'
      }
    }
    if(action==='record'){
      const {values}=simulate(state)
      const title='Scenarie · '+row.name+' '+delta('source',state.shock)
      const body='Målt '+stamp(row.date)+' · '+fmt(row.value,3)+' '+row.unit+'\n'+
        'Hypotetiske ændringer med egne antagelser for '+companies[state.company].label+'.\n'+
        ids.slice(1).map(k=>nodes[k][0]+' '+delta(k,values[k])).join(' · ')
      ctx.record({title,body,feedId:state.active==='margin'&&state.company!==1?undefined:nodes[state.active][1]||undefined,href:scenarioLink(state)})
    }
  })
  const observer=new ResizeObserver(()=>{
    if(!view.isConnected)return observer.disconnect()
    connect(chart,state.active,state.weights)
  })
  renderSource()
  observer.observe(chart)
  return ()=>observer.disconnect()
}
