import {goods,tradeSource,yearAgo} from './geo-flows-data.mjs'
import {denmark,tradeRows,corridors,impact,defaults} from './geo-flows-model.mjs'
import {scenario,scenarioLink} from './radar-network.mjs'

const mint='#62efd2',amber='#ffbd68',ice='#89c6ff',coral='#ff9483'
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const num=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('da-DK',{maximumFractionDigits:d}):'…'
const amount=v=>v>=1e6?num(v/1e6,2)+' mia. kr.':v>=1e3?num(v/1e3,2)+' mio. kr.':num(v)+' tus. kr.'
const delta=(a,b)=>{
  if(!(b>0))return 'Ingen målbar basis'
  const v=(a-b)/b*100
  return v!==0&&Math.abs(v)<.05?'Under 0,05 % ændring':(v>0?'+':'')+num(v)+' %'
}
const date=s=>new Date(s).toLocaleDateString('da-DK',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const period=t=>new Date(t.replace('M','-')+'-01').toLocaleDateString('da-DK',{year:'numeric',month:'short',timeZone:'UTC'})
const source='<a href="https://portwatch.imf.org/" target="_blank" rel="noopener noreferrer">IMF PortWatch ↗</a>'
const opt=(k,v,selected)=>'<option value="'+esc(k)+'" '+(k===selected?'selected':'')+'>'+esc(v)+'</option>'
const btn=(k,v,active)=>'<button type="button" data-gf-tab="'+k+'" aria-pressed="'+(k===active)+'">'+v+'</button>'
const point=(p,color,size,label=p.name)=>({id:p.id,lat:p.lat,lon:p.lon,color,size,label})
const rowsOf=(api,key)=>(api.world?.[key]?.items||[]).filter(p=>
  Number.isFinite(p.value)&&p.value>=0&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Number.isFinite(Date.parse(p.date)))
const measure=p=>'<small>7 døgn til og med '+date(p.date)+(p.cached?' · gemt udtræk':'')+'</small>'
const go=(api,[lon,lat,zoom])=>api.fly({lat,lon,zoom})

function frame(root){
  const el=document.createElement('div')
  el.className='gf-panel'
  root.replaceChildren(el)
  return el
}
function pairFocus(api,p){
  // Center the globe between trading partners, including across the date line.
  const r=Math.PI/180
  const xyz=({lon,lat})=>[Math.cos(lat*r)*Math.cos(lon*r),Math.cos(lat*r)*Math.sin(lon*r),Math.sin(lat*r)]
  const a=xyz(denmark),b=xyz(p)
  const [x,y,z]=a.map((v,i)=>v+b[i]),span=Math.hypot(...a.map((v,i)=>v-b[i]))
  go(api,[Math.atan2(y,x)/r,Math.atan2(z,Math.hypot(x,y))/r,Math.max(1,Math.min(4,1.48/span))])
}

export function mountFlows(root,api){
  const el=frame(root)
  const data=tradeSource(api.world?.trade)
  let tab='trade',group='TOT',dir='1',prior=false,chosen='',list=[]
  const shared=api.params||{}
  if(['trade','ports','passages'].includes(shared.tab))tab=shared.tab
  if(goods.some(g=>g[0]===shared.group))group=shared.group
  if(shared.dir==='2')dir='2'
  prior=shared.prior===true
  chosen=shared.id||''
  function choose(id){
    const row=list.find(r=>r.id===id)
    if(!row)return
    chosen=id
    render()
  }
  function trade(){
    const {rows,total}=tradeRows(data,group,dir,prior)
    list=rows
    const row=rows.find(p=>p.id===chosen)||rows[0]
    const inbound=dir==='1',from=inbound?'Fra':'Til'
    const color=inbound?mint:amber
    const controls=`<div class="gf-grid">
      <select aria-label="Handelsretning" data-gf="dir">${opt('1','DK import',dir)}${opt('2','DK eksport',dir)}</select>
      <select aria-label="Handelsmåned" data-gf="month">${opt('new',period(data.period),prior?'old':'new')}${opt('old',period(yearAgo(data.period)),prior?'old':'new')}</select>
      <select aria-label="Varegruppe" data-gf="group">${goods.map(([k,v])=>opt(k,v,group)).join('')}</select>
    </div>`
    if(!row){api.plot({points:[],routes:[]});return controls+'<p>Ingen offentliggjorte positive beløb i dette udsnit.</p>'}
    chosen=row.id
    const label=period(prior?yearAgo(data.period):data.period)
    api.badge?.((inbound?row.id+' → DK':'DK → '+row.id)+' · '+amount(row.value)+' · '+label)
    const top=rows.slice(0,7)
    const shown=[...top.filter(p=>p!==row),row]
    const points=shown.map(p=>({...point(p,p===row?color:ice,p===row?7:4,p.name),selected:p===row}))
    points.push(point(denmark,'#ffffff',6))
    const dk=[denmark.lon,denmark.lat]
    const routes=shown.map(p=>({
      path:inbound?[[p.lon,p.lat],dk]:[dk,[p.lon,p.lat]],
      color:p===row?color:'#649bca',width:(p===row?2:0.6)+2*Math.sqrt(p.value/rows[0].value)
    }))
    api.plot({points,routes,onPick:p=>choose(p.id)})
    return controls+`
      <div class="gf-metric" aria-live="polite">
        <select data-gf="partner" aria-label="Handelspartner">${rows.map(p=>opt(p.id,from+' '+p.name,row.id)).join('')}</select>
        <strong style="color:${color}">${amount(row.value)}</strong>
        <small>${row.share<.005?'Under 0,01':num(row.share,2)} % af dansk ${inbound?'import':'eksport'} i varegruppen</small>
        ${prior?'':'<small>'+delta(row.value,row.previous)+' · ift. '+period(yearAgo(data.period))+'</small>'}
      </div>
      <div class="gf-note">Linjerne viser dansk varehandel på tværs af transportformer. Den valgte partner er fremhævet.</div>
      <div class="gf-pair"><b>Største partnere</b><button type="button" data-gf-view>Overblik</button></div>
      <div class="gf-rank">${top.map(p=>`<button type="button" data-gf-id="${p.id}" aria-pressed="${row===p}" style="--gf-bar:${100*p.value/rows[0].value}%"><span>${esc(p.name)}</span><b>${amount(p.value)}</b></button>`).join('')}</div>
      <details><summary>Grundlag · ${rows.length} partnere</summary>
      <p>Samlet ${inbound?'import':'eksport'} i varegruppen var ${amount(total)}. Procenten bruger den officielle total, også når en partner er ukendt. Kun handel med kendt placering og positivt beløb vises. Et nul kan dække over fortrolige tal.</p>
      <p>Buens bredde følger kvadratroden af værdien. Den valgte forbindelse er fremhævet. Månedstal i løbende kroner efter grænsepassageprincippet. Driftssteder og konkrete skibsruter kan ligge andre steder.</p></details>
      <small><a target="_blank" href="https://www.statistikbanken.dk/SITC2R4" rel="noopener noreferrer">Danmarks Statistik · SITC2R4 ↗</a> · ${data.cached?'gemt udtræk':'opdateret'} ${date(data.updated)}</small>
      <button class="gf-action" type="button" data-gf-sim="chokepoint1">Undersøg en lukket Suezkanal →</button>`
  }
  function places(){
    const ports=tab==='ports'
    list=rowsOf(api,tab).sort((a,b)=>b.value-a.value)
    const row=list.find(p=>p.id===chosen)||list.find(p=>p.id===(ports?'port1114':'chokepoint1'))||list[0]
    if(!row){api.plot({points:[],routes:[]});return '<p>Der mangler et gyldigt udtræk fra IMF PortWatch.</p>'}
    chosen=row.id
    api.badge?.(row.name+' · '+num(row.value,0)+(ports?' ton':' passager'))
    const points=list.map(p=>({...point(p,p===row?amber:mint,p===row?8:3+3*Math.sqrt(p.value/(list[0].value||1)),p.name),selected:p===row}))
    api.plot({points,routes:[],onPick:p=>choose(p.id)})
    const values=Array.isArray(row.points)&&row.points.length===14&&row.points.every(Number.isFinite)?row.points:[]
    const max=Math.max(...values,1)
    const chart=values.length?`<div role="img" aria-label="14 døgn, ældst først. ${values.map(x=>num(x,0)).join(' · ')}" class="gf-bars">${values.map((v,i)=>`<i style="height:${v/max*100}%;background:${i<7?ice:mint}" title="${num(v)}"></i>`).join('')}</div><div class="gf-pair"><small>Forrige 7 døgn</small><small>Seneste 7 døgn</small></div>`:''
    return `<select data-gf="partner" aria-label="${ports?'Havn':'Passage'}">${list.map(p=>opt(p.id,p.name,chosen)).join('')}</select>
    <div class="gf-metric" aria-live="polite">${measure(row)}
      <strong>${num(row.value,0)}</strong><small>${ports?'ton anslået import':'skibspassager'} · ${delta(row.value,row.previous)} ift. ugen før</small>
      ${chart}
    </div>
    <p>${ports?'Importen er et estimat ud fra skibsdata. Den kan omfatte gods fra mange forskellige lande.':'Tallet tæller passager i begge retninger. Samme skib kan indgå flere gange.'} Større markører viser større ugetal. Den valgte markør er orange.</p>
    <small>${source} · ${list.length} ${ports?'havne':'passager'}</small>
    ${!ports?'<button type="button" class="gf-action" data-gf-impact>Forklar udsving i trafikken →</button>':''}
    ${Object.hasOwn(corridors,row.id)?'<button type="button" class="gf-action" data-gf-sim="'+row.id+'">Simulér lukning →</button>':''}
    <a class="gf-action" href="${esc(scenarioLink(scenario(row,tab)))}">Undersøg økonomiske følgevirkninger →</a>`
  }
  function render(){
    const focus=document.activeElement
    const key=el.contains(focus)&&['gf','gfId','gfTab','gfView','gfLocate'].find(k=>k in focus.dataset)
    const old=key&&focus.dataset[key]
    el.innerHTML=`<div class="gf-tabs">${btn('trade','Handel',tab)}${btn('ports','Havne',tab)}${btn('passages','Passager',tab)}</div>${tab==='trade'?trade():places()}`
    el.querySelector('[data-gf="partner"]')?.after(locate)
    if(key)Array.from(el.querySelectorAll('button,select')).find(e=>e.dataset[key]===old)?.focus({preventScroll:true})
  }
  const locate=document.createElement('button')
  locate.type='button';locate.className='gf-action';locate.textContent='Vis på kortet'
  locate.dataset.gfLocate=''
  locate.onclick=()=>{
    const row=list.find(p=>p.id===chosen)
    if(!row)return
    if(tab==='trade')pairFocus(api,row)
    else api.fly({lat:row.lat,lon:row.lon,zoom:2.4})
  }
  el.onchange=e=>{
    const {value,dataset:{gf}}=e.target
    if(gf==='partner')return choose(value)
    if(gf==='dir')dir=value
    if(gf==='group'){group=value;chosen=''}
    if(gf==='month')prior=value==='old'
    render()
  }
  el.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {gfTab,gfId,gfSim,gfView}=b.dataset
    if(b.hasAttribute('data-gf-impact'))return api.open('impact',{id:chosen})
    if(gfSim)return api.open('scenario',{id:gfSim})
    if(gfId){
      choose(gfId)
      if(e.detail>0)el.querySelector('[data-gf=partner]').focus()
      return
    }
    if(gfTab){tab=gfTab;chosen='';render()}
    if(gfView!=null)go(api,tab==='trade'?[12,49,1.45]:[27,30,1])
  }
  render()
  return Object.assign(()=>el.remove(),{share:()=>({tab,group,dir,prior,id:chosen})})
}

export function mountScenario(root,api){
  const el=frame(root)
  const rows=rowsOf(api,'passages')
  let id=Object.hasOwn(corridors,api.params?.id)?api.params.id:'chokepoint1'
  let params={...defaults}
  const controls=[
    ['closed','Blokeret trafik',0,100,5,'%'],['days','Varighed',1,30,1,'døgn'],
    ['divert','Andel på omvej',0,100,5,'%'],['knots','Fart',8,25,1,'knob']
  ]
  for(const [key,,min,max,step] of controls){
    const value=api.params?.[key]
    if(Number.isInteger(value)&&value>=min&&value<=max&&(value-min)%step===0)params[key]=value
  }
  function update(){
    const c=corridors[id]
    const row=rows.find(p=>p.id===id)
    const v=impact(id,row?.value,params)
    const diverted=params.closed*params.divert/10000
    api.badge?.('Scenarie · '+c.name+' · '+params.closed+' % blokeret')
    const marks=[[c.from,c.normal[0],mint],[c.to,c.normal.at(-1),mint],[c.name,c.blocked,coral],[c.via,c.viaPoint,amber]]
    api.plot({
      points:marks.map(([label,[lon,lat],color],i)=>({id:'stop'+i,label,lon,lat,color,selected:i===2,size:i===2?6+params.closed/30:5})),
      routes:[{path:c.normal,color:ice,width:2,dashed:true},{path:c.detour,color:diverted?amber:'#8999ab',width:1+4*diverted}],
      onPick:p=>api.fly({lon:p.lon,lat:p.lat,zoom:id==='chokepoint10'?54:4})
    })
    for(const [k,,,,,u] of controls)el.querySelector('[data-gf-val="'+k+'"]').textContent=params[k]+' '+u
    const duration=v.hours>24?num(v.hours/24)+' døgn':num(v.hours)+' timer'
    el.querySelector('.gf-results').innerHTML=`
      <div class="gf-pair"><span>Ekstra pr. omsejling</span><strong>+${duration}</strong></div>
      ${row?`<div class="gf-pair"><span>Berørte passager</span><b>${num(v.affected)}</b></div>
        <div class="gf-pair"><span>Omsejler / venter</span><b>${num(v.rerouted)} / ${num(v.waiting)}</b></div>
        <div class="gf-pair"><span>Ekstra skibsdøgn i alt</span><b>${num(v.vesselDays)}</b></div>`:'<small>Passagetal mangler. Kun rutetider kan beregnes.</small>'}
      <small><i class="gf-line"></i> Via ${c.name} · ${num(v.short,0)} sømil</small>
      <small><i class="gf-line gf-alt" style="color:${diverted?amber:'#8999ab'}"></i> Via ${c.via} · ${num(v.long,0)} sømil</small>`
    const link=el.querySelector('.gf-chain')
    if(row)link.href=scenarioLink(scenario(row,'passages',['',String(-params.closed),'freight']))
  }
  function center(){go(api,corridors[id].center)}
  function render(){
    const c=corridors[id]
    const row=rows.find(p=>p.id===id)
    el.innerHTML=`<select aria-label="Flaskehals" data-gf="passage">${Object.entries(corridors).map(([k,p])=>opt(k,p.name,id)).join('')}</select>
    <div class="gf-pair"><b>${c.from} → ${c.to}</b><button type="button" data-gf-center>Vis ruter</button></div>
    <small>Regneeksempel · selve lukningen er tænkt</small>
    <div class="gf-results" aria-live="polite"></div>
    <div class="gf-slider">${controls.map(([k,label,min,max,step,u])=>`
      <label><span>${label} <b data-gf-val="${k}"></b></span>
      <input type="range" aria-label="${label} (${u})" min="${min}" max="${max}" step="${step}" value="${params[k]}" data-gf-param="${k}"></label>`).join('')}</div>
    <div class="gf-pair"><button type="button" data-gf-reset>Nulstil</button><button type="button" data-gf-open>Handelsstrømme →</button></div>
    ${row?`<p>Grundlag · ${num(row.value,0)} passager på ${measure(row)} · ${source}</p>`:''}
    <details><summary>Sådan beregnes konsekvensen</summary>
    <p>Berørte passager = seneste ugetal ÷ 7 × antal døgn × blokeret andel. Det er en fremskrivning af begge retninger med jævnt fordelt trafik. Derfor kan resultatet have decimaler.</p>
    <p>Den valgte andel sejler udenom. De øvrige venter i snit halvdelen af lukketiden. Vi summerer ventetiden og omsejlingernes ekstra tid i skibsdøgn.</p>
    <p>Omvejens ekstra sømil divideret med fart i knob giver ekstra timer. Hver rute er et eksempel med storcirkelafstande mellem faste punkter. Vi bruger samme omvej for alle omdirigerede passager og ser bort fra vejr, dybgang, kø og faktisk kapacitet.</p>
    <p>Klik på en markør for at zoome ind. Den ubrudte linje bliver tykkere med den andel, der tager omvejen.</p></details>
    ${row?'<a class="gf-chain gf-action">Undersøg prisvirkninger →</a><small>Kun faldet i passager overføres til den økonomiske model. Dens følsomheder er antagelser.</small>':''}`
    update()
  }
  el.onchange=e=>{
    if(e.target.dataset.gf!=='passage')return
    id=e.target.value;render();el.querySelector('select').focus({preventScroll:true})
  }
  el.oninput=e=>{
    if(!e.target.dataset.gfParam)return
    params[e.target.dataset.gfParam]=e.target.valueAsNumber
    update()
  }
  el.onclick=e=>{
    if(e.target.hasAttribute('data-gf-center'))center()
    if(e.target.hasAttribute('data-gf-reset')){params={...defaults};render();el.querySelector('[data-gf-reset]').focus({preventScroll:true})}
    if(e.target.hasAttribute('data-gf-open'))api.open('flows')
  }
  render()
  return Object.assign(()=>el.remove(),{share:()=>({id,...params})})
}
