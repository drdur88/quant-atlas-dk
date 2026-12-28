import {date,esc,num} from './radar-common.mjs'
import {studyStats} from './radar-analyses.mjs'

const repo='https://github.com/drdur88/quant-atlas-dk'
const workflow=repo+'/actions/workflows/pages.yml'
const stamp=report=>report?date(report.at,true)+' DK':'Rapport mangler'
const plural=(n,one,many)=>num(n)+' '+(n===1?one:many)
const types={all:'Alle',drift:'Drift',analyse:'Analyse'}
const paths={
  guard:'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M8 12l3 3 5-6',
  source:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  quant:'M3 3v17h18 M7 15l4-5 3 3 6-8 M15 5h5v5',
  chief:'M8 3H4v18h16V3h-4 M8 2h8v4H8z M8 13l3 3 5-6',
  papers:'M12 6C8 3 5 4 2 4v15c3 0 6-1 10 2 4-3 7-2 10-2V4c-3 0-6-1-10 2v15',
  hypothesis:'M8 3h8 M10 3v6L3 20q0 1 1 1h16q1 0 1-1L14 9V3 M7 14h10',
  strategy:'M2 12h4l3-8 5 16 3-8h5',
  explain:'M5 5h14 M5 12h9 M5 19h12 M10 3v4 M17 10v4 M8 17v4',
  review:'M12 3v18 M8 21h8 M3 6h18 M5 6l-3 9q3 3 6 0z M19 6l-3 9q3 3 6 0z'
}
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]}"/></svg>`

function operations(m){
  const {guard:g,source:s,quant:q,chief:c}=m||{}
  return [
    {id:'guard',name:'Data Guardian',description:'Kontrollerer målinger, tidsstempler og enheder.',
      result:g&&plural(g.points,'måling gennemgået','målinger gennemgået'),
      metrics:g&&[['Forældede serier',g.stale],['Brud i timeserier',g.gaps],['Ændrede målinger',g.revised],['Isolation Forest-modeller',g.models]],
      link:['Se kildestatus','#marked/kildestatus']},
    {id:'source',name:'Source Engineer',description:'Finder fejl i datakilder og afprøver mulige reparationer.',
      result:s&&plural(s.checked,'kilde kontrolleret','kilder kontrolleret'),
      metrics:s&&[['Hentefejl',s.errors],['Adgang mangler',s.gated],['Offentlige alternativer',s.alternatives],['Ekstra forsøg',s.retried],['Reparationer',s.repaired],['Kilder tilbage i drift',s.recovered]],
      link:['Tjek kilder','#marked/kildestatus']},
    {id:'quant',name:'Quant Auditor',description:'Genberegner signaler og tester, om strategier bruger fremtidige data.',
      result:q&&plural(q.backtests,'strategitest udført','strategitest udført'),
      metrics:q&&[['Signaler',q.signals],['Energiberegninger',q.energyScores],['Sammenligninger',q.comparisons],['Ridge-prognoser',q.ridgeForecasts],
        ...(q.ridgeForecasts?[['Ridge-fejl i basispoint',q.ridgeMaeBps],['Fejl ved uændret pris',q.zeroMaeBps]]:[])],
      link:['Åbn Quant Lab','#lab']},
    {id:'chief',name:'Chief Maintainer',description:'Prioriterer fund og afgør, om browsertesten må starte.',
      result:c&&(m.approved?'Godkendt til browsertest':'Udgivelse stoppet'),
      metrics:c&&[['Åbne fund',m.active.length],['Bortfaldne fund',c.cleared],['Kilder med modelestimat',c.estimates],['Træningseksempler',c.examples]],
      link:['Se driftsrapport',repo+'/blob/main/history/maintenance.md']}
  ]
}

function analysis(r){
  const {studies=[],ledger=[],literature:l}=r||{}
  const {count,robust,tests,better}=studyStats(studies)
  const open=part=>count||part==='artikler'?'#radar/analyser/'+encodeURIComponent(studies[0]?.id||'alle')+'/'+part:'#radar/analyser'
  return [
    {id:'papers',name:'Research Analyst',description:'Vælger artikler efter emne, aktualitet og metode.',
      result:l&&plural(l.screened,'titel gennemgået','titler gennemgået'),
      metrics:l&&[['Udvalgte artikler',l.items.length],['Titler med resumé',l.abstracts]],
      link:['Læs udvalget',open('artikler')]},
    {id:'hypothesis',name:'Hypothesis Generator',description:'Vælger et tredje input til hver model ud fra tidligere data.',
      result:r&&plural(count,'hypotese valgt','hypoteser valgt'),
      metrics:r&&[['Afprøvede inputvalg',studies.reduce((sum,s)=>sum+s.alternatives.length,0)],['Fravalgte markeder',r.skipped.length]],
      link:['Se metode',open('metode')]},
    {id:'strategy',name:'Strategy Scientist',description:'Tester, hvor tæt modellen rammer størrelsen af et prisudsving.',
      result:r&&plural(tests,'historisk prognose','historiske prognoser'),
      metrics:r&&[['Mindre fejl end medianen',better],['Testede markeder',count],['Registreret på forhånd',ledger.length],['Heraf afgjort',ledger.filter(e=>e.actual!=null).length]],
      link:['Undersøg testen',open('test')]},
    {id:'explain',name:'Explainable AI',description:'Viser, hvordan hvert input ændrer modellens skøn.',
      result:r&&plural(count,'skøn forklaret','skøn forklaret'),
      metrics:r&&[['SHAP-bidrag',studies.reduce((sum,s)=>sum+s.explanation.contributions.length,0)],['Kontrafaktiske eksempler',studies.filter(s=>s.explanation.counterfactual).length]],
      link:['Se forklaring',open('shap')]},
    {id:'review',name:'Devil’s Advocate',description:'Udfordrer resultaterne med statistiske test og følsomhedstjek.',
      result:r&&(count?robust+' af '+count+' bestod alle tjek':'Ingen modeller at vurdere'),
      metrics:r&&[['Usikker fordel',better-robust],['Ingen forbedring',count-better],['Krav til korrigeret p-værdi','≤ 0,05']],
      link:['Se vurdering',open('kontrol')]}
  ]
}

function card(agent,group,report,level){
  const {id,name,description,result,metrics,link:[title,url]}=agent
  const issues=report?.active?.filter(f=>f.agent===name).length
  const flag=issues?plural(issues,'fund','fund'):types[group]
  const external=url.startsWith('https://')
  return `<article class="ac-agent" data-agent="${id}" data-group="${group}">
    <div class="ac-row"><h3>${icon(id)}${name}</h3><span${issues?' class="ac-warning"':''}>${flag}</span></div>
    <p>${description}</p>
    <strong>${esc(result||'Rapport mangler')}</strong>
    ${metrics?`<details${level==='quant'?' open':''}>
      <summary>Se tal${level==='analyst'?' · '+stamp(report):''}</summary>
      <dl>${metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${typeof value==='number'?num(value,3):esc(value)}</dd></div>`).join('')}</dl>
    </details>
    <a href="${url}"${external?' target="_blank" rel="noopener noreferrer"':''}>${title} ${external?'↗':'→'}</a>`:''}
  </article>`
}

function event(item){
  const {feedId,priority,agent,runs,message,action,since}=item
  const source=Number.isSafeInteger(feedId)?`<a href="#marked/kildestatus/${feedId}">Kilde ${feedId} →</a>`:''
  return `<article class="${priority?'ac-issue':'ac-event'}">
    <div class="ac-row"><div>${priority?`<span class="ac-warning">P${esc(priority)}</span> `:''}${esc(agent)}
      ${runs?' · '+plural(runs,'kørsel','kørsler')+' · siden '+date(since,true)+' DK':''}</div>${source}</div>
    <p>${esc(message)}</p>${action?`<p>${esc(action)}</p>`:''}
  </article>`
}

function activity(m){
  if(!m)return ''
  return `<section class="ac-activity" tabindex="-1" aria-labelledby="ac-title">
    <h3 id="ac-title">Opfølgning på driften</h3>
    ${m.active.length?`<p>P1 stopper udgivelsen. P2 kræver opfølgning. P3 følges ved næste kørsel.</p>${m.active.map(event).join('')}`:'<p>Ingen åbne fund.</p>'}
    <h3>Automatiske handlinger</h3>
    ${m.events.map(event).join('')||'<p>Ingen nye reparationer eller kildeskift ved denne kørsel.</p>'}
  </section>`
}

export function mount(root,{maintenance,research,status,level='explorer'}){
  const m=maintenance?.version===1&&Array.isArray(maintenance.active)&&Array.isArray(maintenance.events)?maintenance:null
  const r=research?.version===1&&Array.isArray(research.studies)&&research.literature?research:null
  if(!m&&!r)throw Error('Begge agentrapporter mangler')
  const mismatch=new Set([status?.now,m?.at,r?.at].filter(Boolean)).size>1
  const {count,robust}=studyStats(r?.studies||[])
  const agents={drift:operations(m),analyse:analysis(r)}
  root.classList.add('ac-center')
  root.innerHTML=`<div class="rd-intro"><div><h2>Agentcenter</h2>
      <p>Seneste udgivne resultater fra fire driftsagenter og fem analyseagenter.</p></div>
      <div class="rd-actions"><a class="rd-btn" href="${workflow}" target="_blank" rel="noopener noreferrer">Se kørsler ↗</a>
      <a class="rd-btn primary" href="#radar/analyser">Agentanalyser →</a></div></div>
    ${mismatch?'<p class="ac-alert">Rapporterne og markedsoversigten har forskellige tidspunkter. Se tidspunktet for hver rapport.</p>':''}
    ${!m||!r?`<p class="ac-alert" role="status">${m?'Analyserapporten':'Driftsrapporten'} mangler. Vælg Opdatér for at prøve igen.</p>`:''}
    <div class="ac-summary">
      <a href="#marked/kildestatus"><span>Kilder med status OK</span>
        <strong>${m?num(m.ok)+' af '+num(m.total):'Ukendt'}</strong><small>Drift · ${stamp(m)}</small></a>
      <button type="button" data-issues-action${m?'':' disabled'}><span>Åbne fund</span>
        <strong>${m?m.active.length:'Ukendt'}</strong><small>${m?'Se opfølgning →':'Driftsrapport mangler'}</small></button>
      <a href="#radar/analyser"><span>Modeller, der bestod alle tjek</span>
        <strong>${count?robust+' af '+count:r?'Ingen test':'Ukendt'}</strong><small>Analyse · ${stamp(r)}</small></a>
    </div>
    <div class="rd-switch" role="group" aria-label="Vis agenter">
      ${Object.entries(types).map(([id,label])=>`<button type="button" data-agent-filter="${id}" aria-pressed="${id==='all'}">${label} <span>${agents[id]?.length||agents.drift.length+agents.analyse.length}</span></button>`).join('')}
    </div>
    <div class="ac-agents">${agents.drift.map(a=>card(a,'drift',m,level)).join('')}${agents.analyse.map(a=>card(a,'analyse',r,level)).join('')}</div>
    ${activity(m)}
    <p class="rd-meta">Agenterne kører automatisk i GitHub Actions ved dataopdatering. De udfører ingen handler. <a href="${repo}/tree/main/automation/agents" target="_blank" rel="noopener noreferrer">Metoder og grænser ↗</a></p>`
  const filters=root.querySelectorAll('[data-agent-filter]')
  for(const filter of filters)filter.onclick=()=>{
    const choice=filter.dataset.agentFilter
    for(const button of filters)button.setAttribute('aria-pressed',String(button===filter))
    for(const agent of root.querySelectorAll('[data-agent]'))agent.hidden=choice!=='all'&&agent.dataset.group!==choice
  }
  if(m)root.querySelector('[data-issues-action]').onclick=()=>{
    const task=root.querySelector('.ac-activity')
    task.focus({preventScroll:true})
    task.scrollIntoView({block:'start'})
  }
}
