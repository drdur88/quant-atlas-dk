import {testHypothesis} from './radar-test.mjs'

// Local title screening. All matches describe the metadata, never a paper's results.
const markets=[
  [/\b(?:bitcoin|btc)\b/i,15,'BTC/USD'],
  [/\b(?:ether|ethereum|eth)\b/i,92,'ETH/USD'],
  [/\b(?:solana|sol)\b/i,93,'SOL/USDT'],
  [/\b(?:WTI|west texas intermediate)\b/i,11,'WTI-spotprisen'],
  [/\b(?:VIX)\b/i,14,'VIX'],
  [/\bgold\b/i,74,'guldprisen'],
  [/\bEUR[ /-]?USD\b/i,50,'EUR/USD'],
  [/\bUSD[ /-]?JPY\b/i,33,'USD/JPY'],
  [/\b(?:crypto(?:currenc(?:y|ies))?|digital assets?)\b/i,15,'BTC/USD',true],
  [/\b(?:crude oil|commodity futures|oil prices?)\b/i,11,'WTI-spotprisen',true],
  [/\b(?:forex|foreign exchange|FX|exchange rates?)\b/i,50,'EUR/USD',true]
]
// These are suggested analogues of a title cue, using the defaults of radar-test.
const methods=[
  [/\b(?:mean[ -]rever(?:sion|ting)|contrarian|rebound|reversals?)\b/i,'reversion','niveauet er under gennemsnittet af de foregående ti observationer'],
  [/\b(?:breakouts?|new highs?|range break)\b/i,'breakout','niveauet er over alle ti foregående observationer'],
  [/\b(?:shocks?|crashes|crash|tail risk|expected shortfall|extreme (?:risk|losses|returns)|downside risk|drawdowns?)\b/i,'shock','den seneste ændring ligger mere end 1,5 standardafvigelser under gennemsnittet af de ti foregående ændringer'],
  [/\b(?:momentum|trends?|trend[ -]following|persistence)\b/i,'momentum','niveauet ligger over niveauet ti observationer tidligere'],
  [/\b(?:forecast(?:s|ing)?|return prediction|return predictability)\b/i,'momentum','niveauet ligger over niveauet ti observationer tidligere',true]
]
const validation=/\b(?:walk[ -]forward|backtests?|pre[ -]specified|out[ -]of[ -]sample|look[ -]ahead[ -]free|leakage[ -]controlled|chronological|forward test|transaction costs?)\b/i
const source=/^https:\/\/(?:arxiv\.org\/abs\/\d{4}\.\d{4,5}|doi\.org\/10\.\d{4,9}\/[-a-z0-9._;()/:]+)$/i
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const phrase=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const matches=(p,q)=>phrase([p.title,p.topic,p.venue,p.authors].join(' ')).includes(phrase(q))
const shortDate=s=>new Date(s).toLocaleDateString('da-DK',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const watchKey='qa-radar-research-watch'
function watches(){
  try{
    const list=JSON.parse(localStorage.getItem(watchKey))
    if(Array.isArray(list))return list.filter(s=>typeof s==='string'&&s.trim()&&s.length<=60).slice(0,16)
  }catch{}
  return []
}

export function screenPapers(papers){
  const rows=Array.isArray(papers)?papers:papers?.items
  if(!Array.isArray(rows))return []
  const unique=new Map()
  for(const p of rows){
    if(!p||typeof p.title!=='string'||!p.title.trim()||typeof p.url!=='string'||!source.test(p.url)||!dateOK(p.date))continue
    const id=p.url.toLowerCase()
    if(unique.get(id)?.date>=p.date)continue
    const title=p.title.trim()
    const market=markets.find(([re])=>re.test(title))
    const method=methods.find(([re])=>re.test(title))
    const check=title.match(validation)?.[0]
    const asset=market&&title.match(market[0])[0], signal=method&&title.match(method[0])[0]
    const evidence=[asset,signal,check].filter(Boolean)
    const canTest=Boolean(market&&method)
    const series=market?.[2]
    const reason=canTest?`«${asset}» og «${signal}» giver en idé til en test på ${series}.`:
      check?`Undersøg, hvordan forfatterne bruger «${check}».`:
      asset?`Titlen nævner «${asset}». En konkret testregel skal vælges efter læsning.`:
      signal?`Titlen nævner «${signal}». Læs om markedet, før du vælger en serie.`:
      'Titlen er for generel til at foreslå en test.'
    const question=canTest?`Stiger ${series} oftere fra næste observation til den efterfølgende, når ${method[2]}?`:
      'Hvilke data, tidspunkter og sammenligninger kræver en test af studiets idé?'
    const caution=canTest?[
       market[3]&&market[1]===11?'Her testes olie til spotpris. En futureskontrakt har en anden prishistorik.':
         market[3]?`${series} er valgt som eksempel på «${asset}».`:'',
       method[3]?'Momentum bruges som en enkel sammenligning ved prognoser.':'',
       'Reglen er et forslag fra QuantAtlas. Studiets metode og konklusion kræver læsning af originalen.'
    ].filter(Boolean).join(' '):''
    const rank=canTest?3:check?2:evidence.length?1:0
    unique.set(id,{...p,title,reason,question,caution,evidence,validation:check||null,rank,
      rule:canTest?method[1]:null,feedId:canTest?market[1]:null,series:canTest?series:null})
  }
  return [...unique.values()].sort((a,b)=>b.rank-a.rank||b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'da'))
}

export function followedPapers(papers){
  const terms=watches()
  return terms.length?screenPapers(papers).filter(row=>terms.some(term=>matches(row,term))):[]
}

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const preset={shock:'Negativt stød',reversion:'Tilbage mod snittet',breakout:'Gennembrud',momentum:'Momentum'}
const tag=p=>p.rule?preset[p.rule]:p.validation?'Testmetode':'Læs selv'

// Show the development window only so ranking papers never uses holdout results.
function preview(feed,rule){
  if(!feed)return ''
  try{
    const {dev}=testHypothesis(feed,{rule})
    const start=shortDate(dev.rows[0].entry),end=shortDate(dev.rows.at(-1).exit)
    return `<div class="rrResult">
      <h4>Historisk prøve · ${start} – ${end}</h4>
      <div><span>Stigninger efter signal</span><strong>${dev.events?dev.hits+' af '+dev.events:'Ingen signaler'}</strong></div>
      <div><span>Stigninger i hele perioden</span><strong>${dev.rows.filter(row=>row.match).length} af ${dev.rows.length}</strong></div>
      <p>${feed.status==='ok'?'':'Kilden er forsinket. '}Udviklingsperioden kan ligge før udgivelsen. Åbn testen for at sammenligne med de sidste 30 % af serien.</p>
    </div>`
  }catch{return ''}
}

function detail(p,status){
  const feed=p.rule?status?.feeds?.find(f=>f.id===p.feedId):null
  const sample=preview(feed,p.rule)
  const path=encodeURIComponent(p.url)
  return `<article class="rrDetail" tabindex="-1">
    <div class="rrMeta"><span>${esc(p.type)}</span>${esc(p.venue)} · ${shortDate(p.date)}</div>
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.authors||p.venue)}</p>
    <div class="rrLinks">
      <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Læs originalen ↗</a>
      <a href="#viden/forskning/artikel/${path}">Åbn i Videnscenter</a>
    </div>
    <section>
      <h4>${p.rule?'Forslag til test':'Spørgsmål til læsningen'}</h4>
      <strong>${esc(p.question)}</strong>
      <p>${esc(p.reason)}${p.validation&&p.rule?' Læg også mærke til «'+esc(p.validation)+'».':''}</p>
      ${p.caution?'<p>'+esc(p.caution)+'</p>':''}
      ${sample}
      <div class="rrLinks">
        ${sample?`<a class="rrMain" href="#radar/test/${p.feedId}/${p.rule}">Åbn testen →</a>`:
          p.rule?`<a href="#marked/kildestatus/${p.feedId}">For få målinger · Tjek kilden</a>`:''}
        <button data-record>Skriv i journal</button>
      </div>
    </section>
    <details>
      <summary>Hvad bør jeg tjekke i studiet?</summary>
      <ul><li>Var alle input tilgængelige, da prognosen blev lavet?</li>
        <li>Holdt forfatterne en senere periode uden for træning og valg af parametre?</li>
        <li>Hvilken simpel regel blev brugt som sammenligning, og er handelsomkostninger med?</li>
      </ul>
    </details>
  </article>`
}

export function mount(root,ctx){
  const papers=screenPapers(ctx.papers)
  const topics=[...new Set(papers.map(p=>p.topic).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'da'))
  const watched=watches()
  const requested=ctx.parts?.[0]
  let selected=papers.find(row=>row.url===requested),filter='all'
  const missing=requested&&!selected
  const view=document.createElement('div')
  view.className='rrScreen'
  root.replaceChildren(view)
  const $=s=>view.querySelector(s)
  const tests=papers.filter(p=>p.rule).length
  view.innerHTML=`<div class="rrLead">
    <div><h2>Forskningsagent</h2>
      <p>${papers.length} titler gennemgået · ${tests} med testforslag · <a href="#viden/forskning">Alle studier →</a></p>
    </div>
    <details><summary>Sådan udvælges studier</summary>
      <p>Agenten søger efter ord i titlerne ved hver indlæsning. Et marked og en metode giver et testforslag. Derefter kommer titler om evaluering, titler med ét match og resten. Nyeste studie vises først i hver gruppe.</p>
      <p>Matchene siger intet om en artikels kvalitet eller resultater. Preprints kan være foreløbige. Testen bruger QuantAtlas’ egne regler og data.</p>
    </details></div>
    ${missing?'<p role="status">Det valgte studie er ude af udtrækket. <a href="#viden/forskning/gemte">Se din læseliste</a></p>':''}
    <div class="rrPanel">
      <div class="rrFilters">
        <input type="search" aria-label="Søg i studier" placeholder="Søg i titel, emne eller forfatter…" maxlength="60">
        <button class="rrWatch">Følg søgning</button>
        <select aria-label="Filtrér efter emne"><option value="">Alle emner</option>${topics.map(t=>`<option>${esc(t)}</option>`).join('')}</select>
      </div>
      <div class="rrWatches"></div>
      <div class="rrTabs">
        <button data-mode="all" aria-pressed="true">Alle</button>
        <button data-mode="tests" aria-pressed="false">Testidéer</button>
        <button data-mode="follow" aria-pressed="false">Følger</button>
        <span role="status"></span>
      </div>
      <p class="rrWarning" role="status" hidden></p>
      <div class="rrBody">
        <div class="rrList" role="group" aria-label="Studier"></div>
        <div class="rrReading"></div>
      </div>
    </div>`
  const input=$('input'),topic=$('select'),watch=$('.rrWatch')
  const rows=$('.rrList'),reader=$('.rrReading')
  const watching=term=>watched.some(q=>phrase(q)===phrase(term))
  function updateWatch(){
    watch.disabled=!input.value.trim()||watched.length>=16||watching(input.value)
    watch.textContent=watching(input.value)?'Følges':watched.length>=16?'Maks. 16 ord':'Følg søgning'
  }
  function showReading(){
    reader.innerHTML=selected?detail(selected,ctx.status):''
    reader.hidden=!selected
    for(const button of rows.querySelectorAll('button[data-paper-index]')){
      const active=selected===papers[+button.dataset.paperIndex]
      button.setAttribute('aria-pressed',String(active))
    }
    if(!selected)return
    reader.querySelector('[data-record]').onclick=()=>ctx.record({
      title:selected.title,feedId:selected.feedId,
      body:[selected.question,selected.reason,selected.caution,selected.date+' · '+selected.url].filter(Boolean).join('\n\n')
    })
  }
  function render(){
    updateWatch()
    $('.rrWatches').innerHTML=watched.length?'<span>Følger</span>'+watched.map((w,i)=>
      `<button data-remove="${i}" aria-label="Stop med at følge ${esc(w)}">${esc(w)} ×</button>`).join(''):
      '<span>Følg fx Bitcoin eller Maskinlæring. Søgninger gemmes i denne browser.</span>'
    for(const b of view.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===filter))
    const found=papers.filter(p=>(filter==='all'||(filter==='tests'?p.rule:watched.some(w=>matches(p,w))))&&
       (!topic.value||topic.value===p.topic)&&matches(p,input.value))
    $('.rrTabs span').textContent=found.length+' af '+papers.length
    if(!found.includes(selected))selected=found[0]
    rows.innerHTML=found.map(p=>`<button data-paper-index="${papers.indexOf(p)}">
      <span class="rrMeta"><span class="${p.rule?'rrTest':''}">${tag(p)}</span>${esc(p.topic)} · ${shortDate(p.date)}</span>
      <b>${esc(p.title)}</b>
    </button>`).join('')||
      `<div class="rrBlank">${!papers.length?'Studierne kunne ikke indlæses. Åbn Videnscenter for at tjekke kilderne.':
        filter==='follow'&&!watched.length?'Søg på et ord, og vælg Følg søgning.':'Ingen studier matcher dine valg.'}
        ${papers.length?'<button data-reset>Vis alle</button>':''}</div>`
    showReading()
    rows.scrollTop=rows.querySelector('[aria-pressed="true"]')?.offsetTop||0
  }
  function remember(){
    try{localStorage.setItem(watchKey,JSON.stringify(watched))}
    catch{
      $('.rrWarning').textContent='Browseren kunne ikke gemme søgningen. Ændringen gælder kun i denne visning.'
      $('.rrWarning').hidden=false
    }
    render()
  }
  watch.onclick=()=>{
    if(watch.disabled)return
    watched.push(input.value.trim())
    input.value=topic.value=''
    filter='follow'
    remember()
    $('[data-mode="follow"]').focus({preventScroll:true})
  }
  $('.rrWatches').onclick=e=>{
    const button=e.target.closest('button[data-remove]')
    if(!button)return
    watched.splice(+button.dataset.remove,1)
    if(!watched.length)filter='all'
    remember()
    input.focus({preventScroll:true})
  }
  $('.rrTabs').onclick=e=>{
    const button=e.target.closest('[data-mode]')
    if(button){filter=button.dataset.mode;render()}
  }
  rows.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.hasAttribute('data-reset')){
      input.value=topic.value=''
      filter='all';render();input.focus()
      return
    }
    selected=papers[+button.dataset.paperIndex]
    if(location.hash.split('/').slice(0,2).join('/')==='#radar/forskning')
      history.replaceState(history.state,'','#radar/forskning/'+encodeURIComponent(selected.url))
    showReading()
    if(matchMedia('(max-width:780px)').matches)reader.firstElementChild.focus()
  }
  input.oninput=topic.onchange=render
  render()
}
