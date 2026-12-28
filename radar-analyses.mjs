import {date,download,esc,num,signed} from './radar-common.mjs'

const fmt=(x,d=3)=>num(x,d)
const pp=x=>fmt(x)+' procentpoint'
const pct=x=>fmt(x)+' %'
const reportLink='https://github.com/drdur88/quant-atlas-dk/tree/main/automation/agents'
const route=id=>'#radar/analyser/'+encodeURIComponent(id)
const link=url=>/^https:\/\/(?:doi\.org\/10\.\d{4,9}\/[-a-zA-Z0-9._;()/:]+|arxiv\.org\/abs\/\d{4}\.\d{4,5}(?:v\d+)?)$/.test(url)?esc(url):'#radar/forskning'
const instant=at=>date(at,true)+' DK'
const time=(s,t)=>s.hourly?instant(t):date(t)
const mean=values=>values.reduce((sum,v)=>sum+v,0)/values.length
const word=(n,one,many)=>n+' '+(n===1?one:many)
const types=[['actual','Observeret'],['prediction','Model'],['baseline','Median']]

const levels={explorer:'kort',analyst:'statistik',quant:'metode'}
// Keep the reader's chosen tab when the hash router remounts for a new market.
let readingMode
const labels={wti:'WTI-olie',brent:'Brentolie',btc:'Bitcoin',eth:'Ethereum',sol:'Solana'}
const isRobust=s=>s.review.verdict==='Robust i historisk test'
const delta=gain=>signed(gain,Math.abs(gain)<.00005?8:4).replace('-','−')

export function studyStats(studies){
  return {
    count:studies.length,
    robust:studies.filter(isRobust).length,
    better:studies.filter(s=>s.gain>0).length,
    tests:studies.reduce((sum,s)=>sum+s.test.length,0)
  }
}

function overview(studies){
  const {count,robust,better,tests}=studyStats(studies)
  const title=count===1?(robust?'Modellen bestod alle tjek':'Modellen bestod ikke alle tjek'):
    (robust||'Ingen')+' af '+count+' modeller bestod alle tjek'
  const result=better?word(better,'model','modeller')+' ramte tættere på end den historiske median.':
    'Ingen model ramte tættere på end den historiske median.'
  return `<section class="qa-overview">
    <div><div class="qa-tag">Historisk test · Prisudsving</div><h3>${title}</h3>
    <p>${result} ${better>robust?'Nogle forskelle kan skyldes tilfældigheder.':'Et historisk resultat garanterer ingen fordel på nye data.'}</p></div>
    <div class="qa-count"><div><b>${tests}</b>Prognoser</div><div><b>${count}</b>Markeder</div></div>
  </section>`
}

function compare(studies,selected){
  // The axis stays fixed when the selected market changes. Preserve a little
  // room on either side of zero even when all differences have the same sign.
  const extent=Math.max(1e-12,...studies.map(s=>Math.abs(s.gain)))
  const neg=Math.max(.15*extent,...studies.map(s=>-s.gain))
  const pos=Math.max(.15*extent,...studies.map(s=>s.gain))
  const percent=v=>100*v/(neg+pos)
  return `<section class="qa-panel qa-compare" style="--qa-zero:${percent(neg)}%">
    <h3>Model eller median?</h3>
    <p>Forskel i gennemsnitlig fejl i procentpoint. Vælg et marked.</p>
    <div class="qa-tabs" role="navigation" aria-label="Sammenlign og vælg marked">
      <div class="qa-bar-title" aria-hidden="true"><span>Marked</span><span class="qa-track"><b>0</b></span><span>Forskel</span></div>
      ${studies.map(s=>`<a href="${route(s.id)}" ${s===selected?'aria-current="page"':''}>
        <span>${esc(s.label)}</span><span class="qa-track" aria-hidden="true">${s.gain?`<i class="${s.gain<0?'negative':''}" style="width:${percent(Math.abs(s.gain))}%"></i>`:''}</span>
        <span>${esc(delta(s.gain))}</span></a>`).join('')}
    </div>
    <div class="qa-key"><span>+ Mindre fejl</span><span>− Større fejl</span></div>
  </section>`
}

function focus(s,studies){
  const r=s.review,main=readingMode.detail
  const outcome=s.gain>0?(isRobust(s)?'Bestod alle tjek':'Usikker fordel'):s.gain<0?'Større fejl':'Lige stor fejl'
  const simple=isRobust(s)?'Modellen klarede sig bedst i begge halvdele. Fordelen holdt også for hele perioden uden det bedste enkeltresultat.':
    s.gain>0?'Modellen ramte tættere på i denne periode. Det er usikkert, om fordelen holder på nye data.':
    s.gain<0?'Den enkle beregning med medianen ramte i gennemsnit tættere på det faktiske udsving.':
    'Over hele testperioden gav modellen og medianen lige store gennemsnitlige fejl.'
  const info={
    kort:`<strong>Hvad betyder det?</strong>${simple} Vi måler udsvingets størrelse. Både en stigning og et fald på 2 % tæller som 2 %.`,
    statistik:`<dl><div><dt>Korrigeret p-værdi</dt><dd>${r.blocks?fmt(r.adjusted,5):'For få data'}</dd></div>
      <div><dt>Grænse for at bestå</dt><dd>≤ 0,05</dd></div>
      <div><dt>Holm-korrektion</dt><dd>${studies.length} test</dd></div></dl>`,
    metode:`<strong>Sådan måler vi forskellen</strong>Vi trækker modellens gennemsnitlige absolutte fejl fra medianens. Vi tester også begge halvdele af perioden og fjerner det bedste enkeltresultat.`
  }
  return `<section class="qa-panel qa-focus">
    <div class="qa-focus-title"><h3>${esc(labels[s.id]||s.label)}</h3><span>${outcome}</span></div>
    <p>${s.test.length} prognoser · ${s.hourly?'Timekurser':'Daglige priser'} · <a href="${esc(s.sourceUrl)}">${esc(s.source)} ↗</a></p>
    <div class="qa-gain"><b>${esc(delta(s.gain))}</b> procentpoint</div>
    <p>Den gennemsnitlige fejl var ${fmt(s.mae,4)} procentpoint for modellen og ${fmt(s.reference,4)} for den historiske median.</p>
    <div role="group" aria-label="Vælg detaljer">
      ${[['kort','Kort fortalt'],['statistik','Statistik'],['metode','Metode']].map(([key,title])=>
        `<button type="button" data-qa-detail="${key}" aria-pressed="${key===main}">${title}</button>`).join('')}
    </div>
    <div class="qa-details" aria-live="polite">${Object.entries(info).map(([key,content])=>
      `<div data-text="${key}"${key!==main?' hidden':''}>${content}</div>`).join('')}</div>
  </section>`
}

function comparison(report,s){
  return `${overview(report.studies)}
    <div class="qa-compare-grid">
      <select class="qa-select" aria-label="Vælg marked">${report.studies.map(a=>
        `<option value="${route(a.id)}"${a===s?' selected':''}>${esc(a.label)} · ${esc(delta(a.gain))} pp.</option>`).join('')}</select>
      ${compare(report.studies,s)}${focus(s,report.studies)}
    </div>
    <p class="qa-note">Vi måler daglige udsving for energi og timeudsving for krypto. Sammenlign hver model med sin egen median. Handelsafkast indgår ikke i testen.</p>`
}

function graph(s){
  const max=Math.max(...s.test.flatMap(r=>types.map(([k])=>r[k])),.001)
  const ticks=[0,.5,1].map(f=>'<line x1="0" x2="600" y1="'+(173-162*f)+'" y2="'+(173-162*f)+'"/>').join('')
  const paths=types.map(([k])=>'<polyline class="qa-'+k+'" points="'+s.test.map((r,i)=>
    (600*i/(s.test.length-1)).toFixed(2)+','+(173-162*r[k]/max).toFixed(2)).join(' ')+'"/>').join('')
  return `<div class="qa-plot" data-plot>
    <div class="qa-scale"><span>${pct(max)}</span><span>${pct(max/2)}</span><span>0 %</span></div>
    <svg viewBox="0 0 600 184" preserveAspectRatio="none" aria-hidden="true">${ticks}${paths}</svg>
    <i data-marker></i>
    <input type="range" min="0" max="${s.test.length-1}" value="${s.test.length-1}" aria-label="Vælg observation i testperioden">
  </div><div class="qa-axis"><span>${time(s,s.test[0].time)}</span><span>${time(s,s.test.at(-1).time)}</span></div>
  <div class="qa-legend">${types.map(([k,label])=>`<div><i class="qa-${k}"></i>${label} <b data-value="${k}"></b></div>`).join('')}</div>
  <p class="qa-read" data-readout aria-live="polite"></p>`
}

function checkResults(s){
  const r=s.review
  return `<section class="qa-panel qa-review">
    <div class="qa-tag">Devil’s Advocate</div>
    <h3>${esc(r.verdict)}</h3>
    <p>${esc(r.concerns[0]||'Modellen består både bloktesten og de tre følsomhedstjek i denne rapport.')}</p>
    <dl>${[['Første halvdel',r.first],['Anden halvdel',r.second],['Uden bedste observation',r.withoutLargest]].map(([label,gain])=>
      `<div><dt>${label}</dt><dd>${signed(gain,4)}</dd></div>`).join('')}</dl>
    <p>Positivt tal betyder mindre fejl end medianen, målt i procentpoint.</p>
    <div class="qa-pval">${r.blocks?'Holm-korrigeret p-værdi <b>'+fmt(r.adjusted,5)+'</b>':'For få målinger til bloktest'}</div>
    ${r.concerns.slice(1).map(text=>'<p>'+esc(text)+'</p>').join('')}
  </section>`
}

function explanation(s,level){
  const x=s.explanation,cf=x.counterfactual
  const max=Math.max(...x.contributions.map(c=>Math.abs(c.effect)),1e-12)
  return `<section class="qa-panel qa-explain">
    <div class="qa-tag">Explainable AI · SHAP</div>
    <h3>Hvorfor skønner modellen ${pct(x.prediction)}?</h3>
    <p>Med data til ${time(s,s.origin)} giver modellen et skøn for ${s.hourly?'timen fra '+instant(s.origin+3600000)+' til '+instant(s.origin+7200000):'ændringen mellem de to næste prisnoteringer'}. ${s.hourly?'':'Spotpriser offentliggøres med forsinkelse. Dette er et historisk eksempel.'}</p>
    <div class="qa-waterfall"><div><span>Modellens gennemsnit</span><strong>${pct(x.base)}</strong></div>
    ${x.contributions.map(c=>`<div><span>${esc(c.name)}</span><div class="qa-effect"><i class="${c.effect>=0?'up':'down'}" style="width:${49*Math.abs(c.effect)/max}%"></i></div><b>${signed(c.effect,4)} pp.</b></div>`).join('')}
    <div><span>Samlet skøn</span><strong>${pct(x.prediction)}</strong></div></div>
    <p>${esc(x.summary)} ${s.imputed?'Den seneste sammenligningspris manglede. Modellen brugte gennemsnittet fra træningsdata.':''}</p>
    ${level==='quant'?`<div class="qa-technical">
      <p><b>SHAP</b> · φⱼ = wⱼ (xⱼ − μⱼ). Bidragene plus gennemsnitsprognosen giver modellens skøn.</p>
      <dl>${x.contributions.map(c=>`<div><dt>${esc(c.name)}<br>Input og træningsgennemsnit</dt><dd>${pct(c.value)}<br>${pct(c.mean)}</dd></div>`).join('')}</dl>
    </div>`:''}
    <details><summary>Hvad kunne ændre skønnet?</summary><p>${cf?'Hvis »'+esc(cf.name)+'« ændres fra '+pct(cf.from)+' til '+pct(cf.to)+', flytter skønnet sig til '+pct(cf.prediction)+'. Det krydser den historiske median på '+pct(s.baseline)+'. Den ændrede værdi er observeret før. Kombinationen kan være ny.':'Ingen enkelt ændring blandt de observerede værdier flyttede skønnet over på den anden side af medianen inden for de valgte grænser.'}</p></details>
  </section>`
}

function forward(report){
  const rows=report.ledger.slice().reverse()
  const scored=rows.filter(r=>r.actual!=null)
  const title='Prognoser registreret på forhånd'
  const gain=scored.length?mean(scored.map(r=>Math.abs(r.actual-r.baseline)-Math.abs(r.actual-r.prediction))):null
  return `<section class="qa-panel qa-forward">
    <div class="qa-tag">Opfølgning · Krypto</div><h3>${title}</h3>
    <p>${rows.length?word(scored.length,'afgjort prognose','afgjorte prognoser')+' ud af '+rows.length+'.':'Ingen prognoser registreret endnu.'} Prognosen låses ved dataudtrækket, mindst fem minutter før den målte time begynder. Først en senere kørsel kan tilføje det faktiske udsving.</p>
    ${gain!=null?'<p>Den gennemsnitlige fejl er '+pp(Math.abs(gain))+' '+(gain>=0?'lavere':'højere')+' end medianens på tværs af de afgjorte prognoser.</p>':''}
    ${rows.length?`<div class="qa-locks">${rows.slice(0,6).map(r=>`<div><div><b>${esc(r.id.toUpperCase())}</b><small>Slut ${instant(r.time)}</small></div><div><small>Model</small>${pct(r.prediction)}</div><div><small>Faktisk</small>${r.actual!=null?pct(r.actual):r.time>report.at?'Afventer':'Mangler'}</div></div>`).join('')}</div>`:''}
    <p>Spotpriserne for energi kommer med forsinkelse. Her viser vi kun den historiske test.</p>
  </section>`
}

function references(literature){
  return `<section class="qa-panel qa-reading">
    <div class="qa-tag">Research Analyst</div><h3>Artikler til videre læsning</h3>
    <p>${literature.screened} titler gennemgået, heraf ${literature.abstracts} med resumé. Artiklerne er valgt efter emne, aktualitet og metode. De dokumenterer ikke i sig selv resultaterne ovenfor.</p>
    ${literature.items.map(p=>`<article><div>${esc(p.theme)} · ${esc(p.scope)}</div>
      <a target="_blank" rel="noopener noreferrer" href="${link(p.url)}">${esc(p.title)} ↗</a>
      <small>${esc(p.venue)} · ${esc(p.type)} · ${date(p.date)}</small>
      <p>${esc(p.summary)} ${esc(p.method)}</p></article>`).join('')||'<p>Ingen relevante udgivelser i dette udtræk.</p>'}
    <a class="rd-btn" href="#radar/forskning">Åbn forskningsradaren →</a>
  </section>`
}

function methods(s,report,level){
  const missed=s.test.filter(r=>r.imputed).length
  return `<details class="qa-panel qa-method">
    <summary>Sådan er hypotesen valgt og testet</summary>
    <p><b>Hypothesis Generator.</b> Udsving er den absolutte prisændring i procent. Med seneste kendte observation på tidspunkt t måler vi ændringen fra t+1 til t+2. Et fald på 2 % og en stigning på 2 % tæller lige meget.</p>
    <p>De to første input er seneste udsving og gennemsnittet af de fem foregående. Det tredje vælges ud fra laveste gennemsnitlige absolutte fejl i en indre tidsopdelt test frem til ${time(s,s.validationEnd)}.</p>
    <dl>${s.alternatives.map(t=>'<div><dt>'+esc(t.name)+(t.peer===s.peer?' · valgt':'')+'</dt><dd>'+fmt(t.mae,4)+' pp.</dd></div>').join('')}</dl>
    <p><b>Strategy Scientist.</b> Modellen blander de tre input med medianen af tidligere udsving. Vægtene er positive eller nul og summerer med medianens vægt til én. Ved hvert trin trænes modellen på observationer dateret senest ved det valgte tidspunkt. De sidste ca. 30 % udgør den historiske test. Udsving fra andre markeder skal dække samme interval. Træningsgennemsnittet erstattede manglende sammenligninger ${missed} gange i testen.</p>
    ${level==='quant'?`<p><b>Parametre.</b> Vi bruger 160 projicerede gradienttrin og en L2-straf på 1 % af sporet af Gram-matricen for input efter fratrækning af medianen. Prognosen er medianen plus summen af de tre vægtede afvigelser fra medianen. Rapporten indeholder testdata og resultater.</p>`:''}
    <p><b>Devil’s Advocate.</b> Fejlforskellene opdeles i ${s.review.blocks} tidsblokke. Den ensidige test bytter fortegn for hele blokke og antager uafhængige, symmetriske blokbidrag under nulhypotesen. Ved langvarig afhængighed kan testen være misvisende. Holm-korrektion gælder rapportens ${report.studies.length} hypoteser. Gentagne udgivelser kan genbruge observationer og er ikke uafhængige bekræftelser.</p>
    <p>For at bestå skal modellen have en korrigeret p-værdi på højst 0,05, mindre fejl i begge halvdele og en fordel uden den mest gunstige observation. De historiske data kan indeholde revisioner. Der simuleres ingen handler.</p>
    <p><a href="${reportLink}" target="_blank" rel="noopener noreferrer">Se metode og kode ↗</a></p>
  </details>`
}

export function mount(root,{research:r,parts=[],status,level='explorer'}){
  if(!r||r.version!==1||!Array.isArray(r.studies))throw Error('Rapporten er utilgængelig')
  const s=r.studies.find(item=>item.id===parts[0])||r.studies.find(isRobust)||r.studies.find(x=>x.gain>0)||r.studies[0]
  if(readingMode?.level!==level)readingMode={level,detail:levels[level]||'kort'}
  root.classList.add('qa-report')
  const skipped=r.skipped.map(item=>esc(item.label)+' · '+esc(item.reason)).join('<br>')
  root.innerHTML=`<div class="rd-intro"><div><h2>Agentanalyser</h2>
    <p>${status?.now===r.at?'':'Rapport fra '+instant(r.at)+' · '}<a href="#radar/agenter">Se de fem analyseagenter →</a></p></div>
    <div class="rd-actions"><button class="rd-btn" data-report>Hent rapport ↓</button>
    ${s?'<button class="rd-btn primary" data-csv>Hent testdata ↓</button>':''}</div></div>
    ${status?.now&&r.at!==status.now?'<p class="qa-notice">Rapport og markedsoversigt er fra forskellige udtræk. Rapportens eget tidspunkt gælder.</p>':''}
    ${skipped?'<p class="qa-notice">'+skipped+'</p>':''}
    ${s?`${comparison(r,s)}
    <div class="qa-layout">
    <section class="qa-panel qa-main"><div class="qa-tag">Historisk test · ${esc(s.label)} · ${s.hourly?'Timeluk':'Dagspriser'}</div>
    <h3>${esc(s.question)}</h3>
    <div class="qa-stats"><div>Modellens fejl<b>${fmt(s.mae,4)}</b></div><div>Medianens fejl<b>${fmt(s.reference,4)}</b></div><div>Forbedring<b>${signed(s.gain,4)}</b></div></div>
    <p>Gennemsnitlig absolut fejl i procentpoint for ${s.test.length} prognoser. Lavere fejl er bedre.</p>
    ${graph(s)}
    <p class="qa-caption">Træk i grafen, eller brug piletasterne. <a href="${esc(s.sourceUrl)}">${esc(s.source)} ↗</a></p></section>
    ${checkResults(s)}${explanation(s,level)}${forward(r)}</div>${methods(s,r,level)}`:'<div class="rd-empty">Der er endnu ingen serier med tilstrækkelig historik.</div>'}
    ${references(r.literature)}`
  root.querySelector('[data-report]').onclick=()=>download('QuantAtlas-analyser.json',JSON.stringify(r,null,2),'application/json')
  const sections={artikler:'.qa-reading',metode:'.qa-method',test:'.qa-main',shap:'.qa-explain',kontrol:'.qa-review'}
  const target=Object.hasOwn(sections,parts[1])&&root.querySelector(sections[parts[1]])
  if(target){
    if(target.tagName==='DETAILS')target.open=true
    target.tabIndex=-1
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'start'})
  }
  if(!s)return
  const picker=root.querySelector('.qa-select')
  picker.onchange=()=>{location.hash=picker.value}
  const actions=root.querySelectorAll('[data-qa-detail]')
  for(const action of actions)action.onclick=()=>{
    readingMode.detail=action.dataset.qaDetail
    for(const button of actions)button.setAttribute('aria-pressed',String(action===button))
    for(const part of root.querySelectorAll('[data-text]'))part.hidden=part.dataset.text!==action.dataset.qaDetail
  }
  const input=root.querySelector('[data-plot] input')
  function display(){
    const row=s.test[+input.value]
    root.querySelector('[data-marker]').style.left=(100*input.value/(s.test.length-1))+'%'
    for(const [k] of types)root.querySelector('[data-value="'+k+'"]').textContent=pct(row[k])
    const label='Målt '+time(s,row.time)+' · Modelgrundlag til '+time(s,row.origin)
    root.querySelector('[data-readout]').textContent=label
    input.setAttribute('aria-valuetext',label+', faktisk udsving '+pct(row.actual)+', model '+pct(row.prediction)+', median '+pct(row.baseline))
  }
  input.oninput=display
  input.onpointermove=event=>{
    if(event.pointerType!=='mouse'||event.buttons)return
    const box=input.getBoundingClientRect()
    const next=Math.round((event.clientX-box.left)*input.max/box.width)
    if(+input.value!==next){input.value=next;display()}
  }
  display()
  root.querySelector('[data-csv]').onclick=()=>{
    const csv=['grundlag_utc,slut_utc,udsving_pct,model_pct,median_pct,erstattet_input',...s.test.map(t=>
      [new Date(t.origin).toISOString(),new Date(t.time).toISOString(),t.actual,t.prediction,t.baseline,Number(t.imputed)].join(','))].join('\r\n')
    download('QuantAtlas-'+s.id+'-'+new Date(r.at).toISOString().slice(0,10)+'.csv',csv,'text/csv')
  }
}
