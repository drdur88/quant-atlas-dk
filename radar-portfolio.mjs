import {date,download,esc,num,signed} from './radar-common.mjs'
import {scenario,scenarioLink,simulate} from './radar-network.mjs'

// A holding has an explicitly entered monetary value, never a guessed security price.
const key='qa-radar-portfolio-v1'
const factors={
  oil:['WTI-olie','%','#radar/replay/11'],
  gas:['Naturgas','%','#energi/priser/HH/90'],
  freight:['Søfragt','%','#marked/skibsruter'],
  power:['El · DK1','%','#energi/el'],
  equity:['Aktier','%','#radar/replay/10'],
  rate:['€STR','pp.','#radar/replay/6']
}
const keys=Object.keys(factors)
const venues=new Map(Object.entries({
  Danmark:'XCSE',USA:'XNYS',Sverige:'XSTO',Finland:'XHEL',Norge:'XOSL',
  Storbritannien:'XLON',Tyskland:'XETR',Frankrig:'XPAR',Schweiz:'XSWX',
  Canada:'XTSE',Mexico:'XMEX',Brasilien:'BVMF',Sydafrika:'XJSE',Saudiarabien:'XSAU',
  Indien:'XBOM',Singapore:'XSES',Kina:'XSHG',Hongkong:'XHKG',Japan:'XTKS',
  Sydkorea:'XKRX',Australien:'XASX','New Zealand':'XNZE'
}))
const parts={USD:[27],EUR:[27,50],NOK:[27,-28],SEK:[27,50,-53],JPY:[27,-33]}
const currencies=['DKK',...Object.keys(parts),'GBP','CHF','CAD','AUD','HKD','CNY','INR']
const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
const fail=message=>{throw new Error(message)}
const sum=items=>items.reduce((a,b)=>a+b,0)
const string=(s,length)=>typeof s==='string'&&s.trim().length>0&&s.length<=length&&!/[\u0000-\u001f]/.test(s)
const fields=(obj,allowed)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>allowed.includes(k))

export function normalizeHolding(raw){
  if(!fields(raw,['id','name','amount','currency','sector','country','manualFx','exposure','updatedAt'])||
    typeof raw.id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(raw.id)||
    !string(raw.name,75)||!string(raw.country,45)||!string(raw.sector,45)||
    !valid(raw.amount,.01,1e12)||!currencies.includes(raw.currency)||
    !Number.isSafeInteger(raw.updatedAt)||!valid(raw.updatedAt,1,8640000000000000))
    fail('Kontrollér navn, sektor, land, valuta og positiv værdi.')
  if(raw.manualFx!=null&&(raw.currency==='DKK'||!valid(raw.manualFx,1e-8,1e6)))
    fail('Din egen valutakurs skal være positiv og gælde en udenlandsk valuta.')
  if(!fields(raw.exposure,keys)||Object.values(raw.exposure).some(v=>!valid(v,-100,100)))
    fail('Angiv hver følsomhed som et tal mellem −100 og 100.')
  const exposure=Object.fromEntries(keys.map(k=>[k,raw.exposure[k]??0]))
  return {...raw,name:raw.name.trim(),country:raw.country.trim(),sector:raw.sector.trim(),manualFx:raw.manualFx??null,exposure}
}

export function parsePortfolio(data){
  if(data?.version!==1||!Array.isArray(data.positions)||data.positions.length>1000)
    fail('Vælg en gyldig QuantAtlas-portefølje med højst 1.000 positioner.')
  const positions=data.positions.map(normalizeHolding)
  if(new Set(positions.map(v=>v.id)).size!==positions.length)fail('Flere positioner har samme id.')
  return positions
}
function unpack(raw){return raw===null?[]:parsePortfolio(JSON.parse(raw))}
function pack(positions){return JSON.stringify({version:1,positions})}

// Signed IDs specify multiplication or division. Use only a date that
// exists in all legs of each cross rate. Never carry a missing quote forward.
export function currencyRates(status){
  const cutoff=Math.min(Date.now(),status?.now??Date.now())
  const rates={DKK:{rate:1,ids:[]}}
  const pool=new Map()
  for(const f of status?.feeds||[]){
    if(f.status!=='ok'||!Array.isArray(f.points))continue
    pool.set(f.id,new Map(f.points.filter(([t,x])=>Number.isSafeInteger(t)&&t<=cutoff&&cutoff-t<=7*86400000&&Number.isFinite(x)&&x>0)))
  }
  for(const [currency,legs] of Object.entries(parts)){
    const ids=legs.map(Math.abs)
    const t=Math.max(...[...(pool.get(ids[0])?.keys()||[])].filter(n=>ids.every(id=>pool.get(id)?.has(n))))
    if(!Number.isFinite(t))continue
    const rate=legs.reduce((value,id)=>value*pool.get(Math.abs(id)).get(t)**Math.sign(id),1)
    if(valid(rate,1e-8,1e6))rates[currency]={rate,time:t,ids}
  }
  return rates
}

export function stressTest(positions,rates,changes={},variation=0){
  if(!valid(variation,0,100)||!fields(changes,[...keys,...currencies.slice(1)])||
    Object.entries(changes).some(([k,v])=>!valid(v,keys.includes(k)?-1000:-100,1000)))
    fail('Kontrollér ændringerne og spændet for følsomhederne.')
  const rows=positions.map(item=>{
    const rate=item.manualFx??rates[item.currency]?.rate
    if(!valid(rate,1e-8,1e6))return {item,value:null}
    const value=item.amount*rate
    const fx=1+(changes[item.currency]??0)/100
    const impacts=keys.map(k=>(changes[k]??0)*(item.exposure[k]??0))
    const local=sum(impacts)
    const spread=sum(impacts.map(Math.abs))*variation/100
    const converted=effect=>value*fx*Math.max(0,1+effect/100)
    const after=converted(local)
    return {item,rate,value,after,change:after-value,low:converted(local-spread),high:converted(local+spread),impacts,fx}
  })
  const missing=rows.filter(r=>r.value===null).length
  const totalOf=k=>missing?null:sum(rows.map(r=>r[k]))
  const total=totalOf('value'),after=totalOf('after')
  return {rows,missing,total,after,change:missing?null:after-total,low:totalOf('low'),high:totalOf('high')}
}

export function portfolioSummary(status){
  let positions
  try{positions=unpack(localStorage.getItem(key))}catch{return {count:0,total:null,missing:0,countries:0,currencies:0,sectors:0}}
  const {total,missing}=stressTest(positions,currencyRates(status))
  const unique=k=>new Set(positions.map(p=>p[k].toLocaleLowerCase('da'))).size
  return {count:positions.length,total,missing,countries:unique('country'),currencies:unique('currency'),sectors:unique('sector')}
}

export function fromNetwork(world,parts=[]){
  if(parts[0]!=='scenarie')return null
  for(const group of ['passages','ports','oil','gas','euGas']){
    const point=world?.[group]?.items?.find(p=>p.id===parts[1])
    if(!point)continue
    const state=scenario(point,group,parts.slice(1))
    const {values}=simulate(state)
    const changes=Object.fromEntries(keys.map(k=>[k,+values[k].toFixed(6)]))
    return {changes,name:point.name,id:point.id,shock:state.shock,href:scenarioLink(state)}
  }
  return null
}

const amount=v=>num(v,2)+' kr.'
const diff=v=>signed(v,2)+' kr.'
const currencyLabel=item=>num(item.amount,2)+' '+item.currency
const formatDate=t=>date(t,true)
const options=a=>a.map(v=>'<option>'+esc(v)+'</option>').join('')
const swatches=['#118775','#29619a','#d2842e','#7764af','#1199a1','#b75469','#64778d']
function exposureList(result,field){
  if(!result.total)return '<p>Alle valutakurser skal være tilgængelige for at vise vægte.</p>'
  const groups=new Map()
  for(const {item,value} of result.rows){
    const name=item[field],key=name.toLocaleLowerCase('da')
    const entry=groups.get(key)||{name,value:0}
    entry.value+=value
    groups.set(key,entry)
  }
  const sorted=[...groups.values()].sort((a,b)=>b.value-a.value)
  const place=name=>[...venues].find(([k])=>k.toLocaleLowerCase('da')===name.toLocaleLowerCase('da'))?.[1]
  const color=i=>swatches[Math.min(swatches.length-1,i)]
  return `<div class="pf-band" aria-hidden="true">${sorted.map((r,i)=>'<i style="width:'+r.value/result.total*100+'%;background:'+color(i)+'"></i>').join('')}</div>
  <div class="pf-groups">${sorted.map((r,i)=>{
    const exchange=field==='country'&&place(r.name)
    const title=exchange?'<button type="button" class="pf-link" data-venue-id="'+exchange+'" title="Åbn en børs i '+esc(r.name)+'">'+esc(r.name)+' ↗</button>':esc(r.name)
    return `<div><i style="background:${color(i)}"></i><span>${title}</span><small>${amount(r.value)}</small><b>${num(100*r.value/result.total,1)} %</b></div>`
  }).join('')}</div>`
}

function editor(){
  return `<form id="pfEntry" class="rd-block" hidden>
    <div class="rd-head"><h3 data-editor-title>Ny position</h3><button type="button" data-cancel>Annullér</button></div>
    <div class="pf-fields">
      <label class="pf-wide">Navn eller ticker<input name="asset" id="pfName" maxlength="75" required placeholder="Selskab, fond eller kontanter"></label>
      <label>Samlet værdi<input type="number" step="any" min="0.01" max="1000000000000" name="amount" required placeholder="Hele positionen"></label>
      <label>Valuta<select name="currency">${options(currencies)}</select></label>
      <label>Land eller område<input list="pfCountries" maxlength="45" name="country" required placeholder="Fx Danmark eller Global"></label>
      <label>Sektor<input list="pfSectors" maxlength="45" name="sector" required placeholder="Fx Energi"></label>
      <datalist id="pfCountries">${options([...venues.keys(),'Global','Europa'].sort())}</datalist>
      <datalist id="pfSectors">${options(['Energi','Finans','Industri','Teknologi','Transport','Forbrug','Forsyning','Sundhed','Ejendom','Kommunikation','Materialer','Bred fond','Kontanter','Andet'])}</datalist>
      <label data-fx-label hidden>Egen DKK-kurs<input type="number" name="manualFx" min="0.00000001" max="1000000" step="any" placeholder="Valgfri"></label>
      <p class="pf-wide" data-fx-hint></p>
    </div>
    <details class="pf-sensitivity">
      <summary>Følsomhed pr. faktor</summary>
      <p>Hvor mange procent ændrer positionens værdi sig, hvis faktoren stiger 1 %? For renten gælder 1 procentpoint. Fx betyder −0,2 på olie, at 10 % dyrere olie giver −2 % på positionen. Tomme felter tæller som nul.</p>
      <div class="pf-factors">${keys.map(k=>`<label>${factors[k][0]}<input name="beta-${k}" type="number" min="-100" max="100" step="any" placeholder="0"></label>`).join('')}</div>
    </details>
    <p class="pf-problem" role="alert"></p>
    <button class="rd-btn primary" type="submit">Gem position</button>
  </form>`
}

function deck(){
  return `<div class="pf-view">
    <div class="rd-intro"><div><h2>Min portefølje</h2><p>Dine positioner gemmes i denne browser. Opdatér selv værdierne, når kurserne ændrer sig.</p></div>
      <div class="rd-actions"><button type="button" class="rd-btn" data-pf-import>Indlæs JSON</button>
      <input type="file" accept=".json,application/json" hidden aria-label="Vælg en lokal kopi af porteføljen">
      <button type="button" class="rd-btn" data-pf-download>Hent kopi ↓</button><button type="button" class="rd-btn primary" data-new>+ Tilføj position</button></div>
    </div>
    <div class="pf-message" role="status" hidden></div>
    <section class="pf-confirm rd-block" hidden><h3 data-confirm-title></h3><p></p><div class="rd-actions"><button type="button" class="rd-btn primary" data-yes></button>
    <button type="button" class="rd-btn" data-no>Annullér</button></div></section>
    <div class="pf-empty rd-block" hidden>
      <h3>Start med én position</h3>
      <p>Angiv den samlede værdi i positionens valuta. Så kan du se fordelingen på lande, sektorer og valutaer i danske kroner.</p>
      <p data-first-scenario>Prøv et chok fra <a href="#radar/netvaerk">Scenarier</a>, eller tilpas en antagelse her. Din egen følsomhed bestemmer, om en højere oliepris påvirker positionen.</p>
    </div>
    ${editor()}
    <div class="pf-top">
      <section class="rd-feature" data-totals aria-live="polite"></section>
      <section class="rd-block"><div class="rd-head"><h3>Fordeling</h3><div class="rd-actions" role="group" aria-label="Fordel porteføljen">
      <button class="rd-btn" data-by="country">Land</button><button class="rd-btn" data-by="sector">Sektor</button><button class="rd-btn" data-by="currency">Valuta</button></div></div>
      <div data-allocation></div><p data-group-info></p></section>
    </div>
    <section class="rd-block pf-scenario">
      <div class="rd-head"><h3>Hvad hvis markedet ændrer sig?</h3>
        <div class="rd-actions"><a data-nx href="#radar/netvaerk">Åbn scenarie →</a><button type="button" data-zero>Nulstil</button></div>
      </div>
      <p data-provenance></p>
      <div class="pf-shocks">${keys.map(k=>`<label>${factors[k][0]} · ${factors[k][1]}<input type="number" name="shock-${k}" step="any" min="-1000" max="1000" data-shock-field="${k}"></label>`).join('')}</div>
      <div data-fx-fields class="pf-shocks"></div>
      <div class="pf-range"><label for="pfSpread">Spænd på følsomhederne</label><input id="pfSpread" type="range" min="0" max="100" step="5" value="0">
        <output for="pfSpread">±0 %</output></div>
      <p class="pf-warning" role="alert" hidden></p>
      <div class="pf-actions"><details><summary>Sådan regnes ændringen ud</summary><p>Værdi i DKK × (1 + summen af faktorændringer × følsomheder / 100) × (1 + valutaændring / 100). En positiv valutaændring betyder en dyrere udenlandsk valuta målt i kroner. Den lokale værdi kan højst falde til nul.</p>
        <p>Spændet ændrer hver følsomhed med den valgte procentdel af dens størrelse. Det viser yderpunkterne, hvis alle antagelser trækker i den mest eller mindst gunstige retning. Valutachokket holdes fast. Intervallet siger intet om sandsynligheden.</p>
        <p>Indtast kun den ekstra effekt af hvert led. Fx kan et bredt aktiechok allerede indeholde effekten af dyrere olie. Modellen ser bort fra handelsomkostninger og skat.</p>
        <div class="rd-actions">${keys.map(k=>'<a href="'+factors[k][2]+'">'+factors[k][0]+' →</a>').join('')}</div></details>
        <button type="button" class="rd-btn" data-pf-note>Notér scenarie</button>
      </div>
    </section>
    <section class="rd-block pf-positions"><div class="rd-head"><h3 data-list-title>Positioner</h3><button type="button" class="rd-btn" data-new>+ Tilføj position</button></div>
      <div data-holdings></div>
    </section>
    <details class="rd-changes pf-rates"><summary>Valutakurser og datakilder</summary><div data-rates></div></details>
  </div>`
}

function holdingCard(row,i){
  const {item,value,rate,impacts,fx}=row
  const lines=keys.flatMap((k,j)=>{
    if(!item.exposure[k])return []
    const pct=impacts?' · '+signed(impacts[j],4)+' %':''
    return [factors[k][0]+' × '+num(item.exposure[k],6)+pct]
  })
  return `<article class="pf-position">
    <div><h4>${esc(item.name)}</h4><small>${esc(item.country)} · ${esc(item.sector)} · ${currencyLabel(item)}</small>
      <small>Angivet ${formatDate(item.updatedAt)}${item.manualFx?' · Egen kurs':''}</small></div>
    <div class="pf-numbers"><b>${value===null?'Mangler kurs':amount(value)}</b>
    <small>${value!==null?'Ændring '+diff(row.change):'Tilføj en egen DKK-kurs'}</small></div>
    <div class="rd-actions"><button type="button" class="rd-btn" data-edit="${i}">Redigér</button><button class="pf-link" data-delete="${i}" type="button">Fjern</button></div>
    <details><summary>${lines.length?lines.length+(lines.length===1?' følsomhed':' følsomheder'):'Ingen følsomheder valgt'} · Vis beregning</summary>
      <p>${lines.length?lines.join('  /  '):'Alle følsomheder er nul. Vælg Redigér for at ændre dem.'}</p>
      ${value===null?'':'<p>'+currencyLabel(item)+' × '+num(rate,6)+' = '+amount(value)+'. Ændring før valuta '+signed(sum(impacts),3)+' %. Valuta '+signed((fx-1)*100,3)+' %. Ny værdi '+amount(row.after)+'.</p>'}
    </details></article>`
}

export function mount(root,ctx){
  let raw,positions
  try{
    raw=localStorage.getItem(key)
    positions=unpack(raw)
  }catch{
    root.innerHTML='<div class="rd-empty" role="alert">Browserens lokale portefølje kunne ikke læses. Den blev ikke ændret.</div>'
    return
  }
  root.innerHTML=deck()
  const $=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s))
  const form=$('#pfEntry'),field=name=>form.elements.namedItem(name)
  const rates=currencyRates(ctx.status)
  const source=fromNetwork(ctx.world,ctx.parts)
  const changes={...source?.changes}
  let grouping='country',editing='',confirmAction=null,latest,adjusted=false
  const destination=source?.href||'#radar/netvaerk'
  $('[data-nx]').href=destination
  if(source)$('[data-first-scenario]').textContent='Fra Scenarier · '+source.name+' '+signed(source.shock)+' %. Angiv følsomheden for mindst én faktor for at se virkningen, når du gemmer positionen.'
  const message=(text,problem=false)=>{
    const el=$('.pf-message')
    el.hidden=!text
    el.textContent=text
    el.classList.toggle('pf-problem',problem)
    if(problem)el.scrollIntoView({block:'nearest'})
  }
  const problem=text=>{form.querySelector('[role=alert]').textContent=text}
  function persist(next){
    const value=pack(next)
    try{
      if(localStorage.getItem(key)!==raw)fail('Porteføljen er ændret i en anden fane. Genindlæs siden først.')
      localStorage.setItem(key,value)
    }catch(error){
      message(error.message.startsWith('Porteføljen')?error.message:'Ændringen kunne ikke gemmes i browseren.',true)
      return false
    }
    positions=next
    raw=value
    editing=''
    form.hidden=true
    $('[data-confirm-title]').parentElement.hidden=true
    confirmAction=null
    render()
    return true
  }
  function updateFx(){
    const iso=field('currency').value,quote=rates[iso]
    const manual=field('manualFx')
    $('[data-fx-label]').hidden=iso==='DKK'
    manual.required=!quote
    manual.placeholder=quote?'Valgfri':'Påkrævet'
    $('[data-fx-hint]').textContent=iso==='DKK'?'Angiv værdien i kroner. Angiv land og sektor for det, du ejer.':
      quote?'1 '+iso+' = '+num(quote.rate,6)+' DKK · '+date(quote.time)+'. En egen kurs erstatter dette tal og ændrer sig først ved redigering.':
      'Ingen brugbar kurs. Angiv antal kroner pr. '+iso+' for at medregne positionen.'
  }
  function openEditor(item,focus=true){
    if(confirmAction)return
    editing=item?.id||''
    message('')
    problem('')
    form.hidden=false
    form.reset()
    $('[data-editor-title]').textContent=editing?'Redigér position':'Ny position'
    field('asset').value=item?.name||''
    for(const k of ['amount','sector','country','manualFx'])field(k).value=item?.[k]??''
    field('currency').value=item?.currency||'DKK'
    for(const k of keys)field('beta-'+k).value=item?.exposure[k]||''
    $('.pf-sensitivity').open=!!source||!!editing
    updateFx()
    if(focus){
      field('asset').focus({preventScroll:true})
      form.scrollIntoView({block:'center'})
    }
  }
  field('currency').onchange=()=>{
    field('manualFx').value=''
    updateFx()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(confirmAction)return
    if(!editing&&positions.length>=1000){problem('Du har nået 1.000 positioner.');return}
    const iso=field('currency').value
    try{
      const item=normalizeHolding({
        id:editing||crypto.randomUUID(),name:field('asset').value,updatedAt:Date.now(),
        sector:field('sector').value,country:field('country').value,
        currency:iso,amount:field('amount').valueAsNumber,
        manualFx:iso!=='DKK'&&field('manualFx').value?field('manualFx').valueAsNumber:null,
        exposure:Object.fromEntries(keys.map(k=>[k,field('beta-'+k).value?field('beta-'+k).valueAsNumber:0]))
      })
      const next=editing?positions.map(x=>x.id===editing?item:x):[...positions,item]
      if(persist(next)){
        message(item.name+' er gemt i denne browser.')
        $('[data-new]').focus({preventScroll:true})
        $('.pf-top').scrollIntoView({block:'nearest'})
      }
    }catch(error){problem(error.message)}
  }
  function ask(title,text,yes,callback){
    const panel=$('.pf-confirm')
    panel.hidden=false
    $('[data-confirm-title]').textContent=title
    panel.querySelector('p').textContent=text
    $('[data-yes]').textContent=yes
    confirmAction=callback
    $('[data-no]').focus()
    panel.scrollIntoView({block:'nearest'})
  }
  $('[data-yes]').onclick=()=>confirmAction?.()
  $('[data-no]').onclick=()=>{
    confirmAction=null
    $('.pf-confirm').hidden=true
    $('[data-new]').focus()
  }
  $('[data-cancel]').onclick=()=>{form.hidden=true;editing='';$('[data-new]').focus()}
  for(const b of all('[data-new]'))b.onclick=()=>{
    if(form.hidden||editing)openEditor()
    else field('asset').focus()
  }
  $('[data-pf-download]').onclick=()=>download('QuantAtlas-portefoelje.json',pack(positions),'application/json')
  const file=$('input[type=file]')
  $('[data-pf-import]').onclick=()=>{if(!confirmAction)file.click()}
  file.onchange=async()=>{
    const chosen=file.files[0]
    file.value=''
    if(!chosen)return
    try{
      if(chosen.size>2000000)fail('Filen må højst fylde 2 MB.')
      const incoming=parsePortfolio(JSON.parse(await chosen.text()))
      if(!incoming.length)fail('Kopien indeholder ingen positioner.')
      ask('Indlæs '+incoming.length+(incoming.length===1?' position?':' positioner?'),positions.length?
        'Kopien erstatter din nuværende portefølje. Hent en kopi først, hvis du vil bevare den.':
        'Kopien gemmes i denne browser. Aktuelle valutakurser bruges, medmindre en egen kurs er angivet.',
        positions.length?'Erstat porteføljen':'Indlæs positioner',()=>{
          if(persist(incoming))message('Porteføljen er indlæst.')
        })
    }catch(error){message(error instanceof SyntaxError?'Brug en gyldig JSON-kopi fra QuantAtlas.':error.message,true)}
  }
  function weights(){
    $('[data-allocation]').innerHTML=exposureList(latest,grouping)
    for(const button of all('[data-by]'))button.setAttribute('aria-pressed',String(button.dataset.by===grouping))
    $('[data-group-info]').textContent=grouping==='country'?'Land er din egen klassifikation. Pilene åbner en børs i landet.':grouping==='sector'?'Sektorandelene følger dine egne kategorier.':'Valutaerne viser, hvordan positionerne er prissat.'
  }
  function calculate(){
    const variation=+$('#pfSpread').value
    const invalid=all('[data-shock-field]').some(b=>!b.value||!b.validity.valid)
    const warning=$('.pf-warning')
    warning.hidden=!invalid
    warning.textContent=invalid?'Angiv en gyldig ændring i alle felter.':''
    $('.pf-range output').textContent='±'+variation+' %'
    $('[data-provenance]').textContent=(source?
      source.name+' · '+signed(source.shock)+' % fra Scenarier. '+(adjusted?'Dine ændringer gælder kun her. ':''):
      ctx.parts?.[0]==='scenarie'?'Det valgte sted mangler i udtrækket. Indtast antagelserne her. ':'Dine egne antagelser. ')+
      'Kun positioner med følsomheder eller ændret valutakurs får en beregnet virkning.'
    const totals=$('[data-totals]'),cards=$('[data-holdings]')
    $('[data-pf-note]').disabled=true
    if(invalid){
      totals.textContent='Beregning afventer gyldige tal.'
      cards.textContent='Ret felterne ovenfor for at se beregningen pr. position.'
      return
    }
    latest=stressTest(positions,rates,changes,variation)
    const {rows,total,missing,change,low,high,after}=latest
    const affected=rows.filter(r=>r.value!==null&&(r.impacts.some(x=>x!==0)||r.fx!==1)).length
    $('[data-pf-note]').disabled=!total
    totals.innerHTML=missing?`<h3>${missing===1?'Én position':missing+' positioner'} mangler en valutakurs</h3><p>Angiv en egen kurs under Redigér. Vi viser først en samlet værdi, når alle positioner kan omregnes.</p>`:
      `<div class="rd-cap">Angivet værdi i DKK</div><div class="rd-quote">${amount(total)}</div>
       <div class="pf-result"><span>Scenariets virkning</span><strong>${diff(change)} · ${signed(change/total*100,2)} %</strong></div>
       <div class="pf-result"><span>Efter scenariet</span><strong>${amount(after)}</strong></div>
       ${variation?'<div class="pf-result"><span>Interval</span><strong>'+amount(low)+' – '+amount(high)+'</strong></div>':''}
       <small>${affected?'Påvirkede positioner · '+affected+' af '+positions.length:'Ingen påvirkning med de valgte værdier. Tilføj følsomheder under Redigér, eller justér valutakursen.'}</small>`
    const opened=new Set(all('.pf-position details[open]').map(d=>d.closest('article').querySelector('[data-edit]').dataset.edit))
    cards.innerHTML=rows.map(holdingCard).join('')
    for(const i of opened)if(cards.children[i])cards.children[i].querySelector('details').open=true
  }
  function render(){
    const empty=!positions.length
    $('.pf-empty').hidden=!empty
    for(const node of all('.pf-top,.pf-scenario,.pf-positions,.pf-rates'))node.hidden=empty
    $('[data-pf-download]').disabled=empty
    if(empty){openEditor(undefined,false);return}
    const fx=[...new Set(positions.map(item=>item.currency).filter(iso=>iso!=='DKK'))]
    $('[data-fx-fields]').innerHTML=fx.map(iso=>`<label>${iso}/DKK · %<input type="number" step="any" min="-100" max="1000" data-shock-field="${iso}"></label>`).join('')
    for(const b of all('[data-shock-field]'))b.value=changes[b.dataset.shockField]??0
    $('[data-list-title]').textContent='Positioner · '+positions.length
    $('[data-rates]').innerHTML='<p>Én enhed af valutaen omregnes til DKK. Vi bruger den seneste fælles observationsdato i alle led med kildestatus OK, højst syv dage før dataudtrækket. Egne kurser står under hver position.</p>'+
      fx.map(iso=>{
        const quote=rates[iso]
        if(!quote)return '<p>'+iso+' · Ingen fælles kurs. Brug din egen kurs.</p>'
        return '<p>'+iso+' · '+num(quote.rate,6)+' DKK · '+date(quote.time)+'</p>'+
          quote.ids.map(id=>'<a href="#radar/replay/'+id+'">'+esc(ctx.status.feeds.find(f=>f.id===id).label)+' →</a>').join('')
      }).join('')
    calculate()
    weights()
  }
  for(const b of all('[data-by]'))b.onclick=()=>{grouping=b.dataset.by;weights()}
  $('[data-allocation]').onclick=e=>{
    const button=e.target.closest('[data-venue-id]')
    if(button)ctx.map(button.dataset.venueId)
  }
  $('[data-holdings]').onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.hasAttribute('data-edit'))openEditor(positions[button.dataset.edit])
    if(button.hasAttribute('data-delete')){
      const item=positions[button.dataset.delete]
      ask('Fjern '+item.name+'?',currencyLabel(item)+' · '+item.country+' · '+item.sector,'Fjern position',()=>{
        if(persist(positions.filter(p=>p.id!==item.id)))message(item.name+' er fjernet.')
      })
    }
  }
  $('.pf-scenario').oninput=e=>{
    const b=e.target
    if(b.hasAttribute('data-shock-field')){
      if(b.value&&b.validity.valid)changes[b.dataset.shockField]=b.valueAsNumber
      adjusted=true
    }
    if(b.id==='pfSpread'||b.hasAttribute('data-shock-field'))calculate()
  }
  $('[data-zero]').onclick=()=>{
    for(const input of all('[data-shock-field]')){
      changes[input.dataset.shockField]=0
      input.value=0
    }
    $('#pfSpread').value=0
    adjusted=true
    calculate()
  }
  $('[data-pf-note]').onclick=()=>{
    if(!latest?.total)return
    const text=all('[data-shock-field]').filter(b=>b.valueAsNumber!==0).map(b=>{
      const id=b.dataset.shockField,[name,unit]=factors[id]||[id+'/DKK','%']
      return name+' '+signed(b.valueAsNumber,6)+' '+unit
    })
    ctx.record({title:'Porteføljesimulering'+(source?' · '+source.name:''),
      body:[
        'Værdi '+amount(latest.total)+' fordelt på '+positions.length+(positions.length===1?' position.':' positioner.'),
        'Antagelser · '+(text.join(', ')||'Uændret')+'.',
        'Ændring '+diff(latest.change)+'. Efter scenariet '+amount(latest.after)+'.',
        'Følsomheder ±'+$('#pfSpread').value+' % · '+amount(latest.low)+' – '+amount(latest.high)+'.',
        'Resultatet er gemt her. Åbner du porteføljen igen, vises dine aktuelle positioner og kurser.'
      ].join('\n'),href:'#radar/portefoelje'})
  }
  render()
}
