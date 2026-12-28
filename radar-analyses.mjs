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

function explanation(s){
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

function methods(s,report){
  const missed=s.test.filter(r=>r.imputed).length
  return `<details class="qa-panel qa-method">
    <summary>Sådan er hypotesen valgt og testet</summary>
    <p><b>Hypothesis Generator.</b> Udsving er den absolutte prisændring i procent. Med seneste kendte observation på tidspunkt t måler vi ændringen fra t+1 til t+2. Et fald på 2 % og en stigning på 2 % tæller lige meget.</p>
    <p>De to første input er seneste udsving og gennemsnittet af de fem foregående. Det tredje vælges ud fra laveste gennemsnitlige absolutte fejl i en indre tidsopdelt test frem til ${time(s,s.validationEnd)}.</p>
    <dl>${s.alternatives.map(t=>'<div><dt>'+esc(t.name)+(t.peer===s.peer?' · valgt':'')+'</dt><dd>'+fmt(t.mae,4)+' pp.</dd></div>').join('')}</dl>
    <p><b>Strategy Scientist.</b> Modellen blander de tre input med medianen af tidligere udsving. Vægtene er positive eller nul og summerer med medianens vægt til én. Ved hvert trin trænes modellen på observationer dateret senest ved det valgte tidspunkt. De sidste ca. 30 % udgør den historiske test. Udsving fra andre markeder skal dække samme interval. Træningsgennemsnittet erstattede manglende sammenligninger ${missed} gange i testen.</p>
    <p><b>Devil’s Advocate.</b> Fejlforskellene opdeles i ${s.review.blocks} tidsblokke. Den ensidige test bytter fortegn for hele blokke og antager uafhængige, symmetriske blokbidrag under nulhypotesen. Ved langvarig afhængighed kan testen være misvisende. Holm-korrektion gælder rapportens ${report.studies.length} hypoteser. Gentagne udgivelser kan genbruge observationer og er ikke uafhængige bekræftelser.</p>
    <p>For at bestå skal modellen have en korrigeret p-værdi på højst 0,05, mindre fejl i begge halvdele og en fordel uden den mest gunstige observation. De historiske data kan indeholde revisioner. Der simuleres ingen handler.</p>
    <p><a href="${reportLink}" target="_blank" rel="noopener noreferrer">Se metode og kode ↗</a></p>
  </details>`
}

export function mount(root,{research:r,parts,status}){
  if(!r||r.version!==1||!Array.isArray(r.studies))throw Error('Rapporten er utilgængelig')
  const s=r.studies.find(item=>item.id===parts[0])||r.studies[0]
  const robust=r.studies.filter(x=>x.review.verdict==='Robust i historisk test').length
  const better=r.studies.filter(x=>x.gain>0).length
  root.classList.add('qa-report')
  const skipped=r.skipped.map(item=>esc(item.label)+' · '+esc(item.reason)).join('<br>')
  root.innerHTML=`<div class="rd-intro"><div><h2>Agentanalyser</h2>
    <p>Rapport fra ${instant(r.at)} · Fem agenter undersøger prisudsving.</p></div>
    <div class="rd-actions"><button class="rd-btn" data-report>Hent rapport ↓</button>
    ${s?'<button class="rd-btn primary" data-csv>Hent testdata ↓</button>':''}</div></div>
    ${status?.now&&r.at!==status.now?'<p class="qa-notice">Rapport og markedsoversigt er fra forskellige udtræk. Rapportens eget tidspunkt gælder.</p>':''}
    ${skipped?'<p class="qa-notice">'+skipped+'</p>':''}
    ${s?`<div class="qa-overview"><div><strong>${better} af ${r.studies.length} modeller slog medianen</strong>
    <p>${robust?''+robust+' bestod alle robusthedskontroller.':'Ingen bestod alle robusthedskontroller. En lavere fejl kan skyldes tilfældigheder.'}</p></div><span>Historisk test</span></div>
    <div class="qa-tabs" role="navigation" aria-label="Vælg marked">${r.studies.map(a=>`<a href="${route(a.id)}"${a===s?' aria-current="page"':''}>${esc(a.label)}<small>${esc(a.review.verdict)}</small></a>`).join('')}</div>
    <div class="qa-layout">
    <section class="qa-panel qa-main"><div class="qa-tag">Historisk test · ${esc(s.label)} · ${s.hourly?'Timeluk':'Dagspriser'}</div>
    <h3>${esc(s.question)}</h3>
    <div class="qa-stats"><div>Modellens fejl<b>${fmt(s.mae,4)}</b></div><div>Medianens fejl<b>${fmt(s.reference,4)}</b></div><div>Forbedring<b>${signed(s.gain,4)}</b></div></div>
    <p>Gennemsnitlig absolut fejl i procentpoint for ${s.test.length} prognoser. Lavere fejl er bedre.</p>
    ${graph(s)}
    <p class="qa-caption">Flyt markøren for at se en observation. <a href="${esc(s.sourceUrl)}">${esc(s.source)} ↗</a></p></section>
    ${checkResults(s)}${explanation(s)}${forward(r)}</div>${methods(s,r)}`:'<div class="rd-empty">Der er endnu ingen serier med tilstrækkelig historik.</div>'}
    ${references(r.literature)}`
  root.querySelector('[data-report]').onclick=()=>download('QuantAtlas-analyser.json',JSON.stringify(r,null,2),'application/json')
  if(!s)return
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
  display()
  root.querySelector('[data-csv]').onclick=()=>{
    const csv=['grundlag_utc,slut_utc,udsving_pct,model_pct,median_pct,erstattet_input',...s.test.map(t=>
      [new Date(t.origin).toISOString(),new Date(t.time).toISOString(),t.actual,t.prediction,t.baseline,Number(t.imputed)].join(','))].join('\r\n')
    download('QuantAtlas-'+s.id+'-'+new Date(r.at).toISOString().slice(0,10)+'.csv',csv,'text/csv')
  }
}
