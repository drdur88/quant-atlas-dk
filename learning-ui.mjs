import {areas,levels,byTopic,paths,url,progress,overlap} from './learning-model.mjs'
import {esc} from './radar-common.mjs'
import {resources,resourceUrl,formats,languages,linkedLesson,byLesson} from './learning-resources.mjs'
const pathsByIcon={
  wave:'M2 12h3l3-7 4 14 4-14 3 7h3',
  chart:'M3 3v18h18M6 14l4-5 4 3 7-8m-6 0h6v6',
  shield:'M12 2c3 2 6 3 9 3 0 10-2 14-9 17C5 19 3 15 3 5c3 0 6-1 9-3zm-4 9 3 3 5-6',
  nodes:'M6 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm0 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8-6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8-6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm0 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM6 7l4 4m-4 6 4-4m4-2 4-4m-4 6 4 4',
  bank:'M2 9V7l10-5 10 5v2zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  pie:'M10 3a9.5 9.5 0 1 0 11 11H10zM14 2v8h8a9 9 0 0 0-8-8z',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  file:'M5 2h10l4 4v16H5zM14 2v5h5m-10 5h6m-6 4h6',
  bars:'M5 3v4m0 9v5M3 7h4v9H3zM12 2v3m0 7v5M10 5h4v7h-4zM19 7v4m0 7v4m-2-11h4v7h-4z',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  coin:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 8h-4a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4H9m3-10v2m0 8v2',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
  sigma:'M19 7V4H5l8 8-8 8h14v-3',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
  checklist:'M3 6l2 2 4-5m3 3h9M3 16l2 2 4-5m3 3h9',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7z',
  mark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  back:'M20 12H4m7-7-7 7 7 7',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  compare:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
  check:'M4 12l5 5L20 6',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  flag:'M5 22V3m0 1q4-3 8-1t7 0v10q-3 2-7 0t-8 1',
  list:'M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1',
  map:'M3 4h7v5H3zM14 15h7v5h-7zM6 9v8h8m3-9h4m-2-2v4',
  close:'M5 5l14 14M19 5 5 19',
  book:'M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15',
  play:'M3 4h18v16H3zM10 8l6 4-6 4z',
  launch:'M5 19 19 5M6 5h13v13'
}
export const icon=name=>`<svg class="lp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${pathsByIcon[name]}"/></svg>`
const duration=n=>[n>=60?Math.floor(n/60)+' t.':'',n%60?n%60+' min.':''].filter(Boolean).join(' ')
const symbol=p=>`<span class="lp-symbol lp-tone-${areas.indexOf(p.area)}">${icon(p.icon)}</span>`
const meta=p=>`<span>${p.ids.length} emner</span><span>${icon('clock')}ca. ${duration(p.minutes)}</span>`
const mark=(p,s,compact=false)=>{
  const on=s.pins.has(p.id)
  return `<button type="button" class="lp-save${compact?' lp-icon-only':' lp-btn'}" data-lp-save="${p.id}" aria-pressed="${on}" aria-label="${on?'Fjern fra gemte':'Gem spor'} · ${p.title}" title="${on?'Fjern fra gemte':'Gem spor'}">${icon('mark')}${compact?'':on?'Gemt':'Gem spor'}</button>`
}
const meter=n=>`<span class="lp-meter"><span style="width:${n}%"></span></span>`
const goBack=(title='Alle spor',href='#learning-paths')=>`<a class="lp-back" href="${href}">${icon('back')}${title}</a>`
const options=(all,active)=>all.map(v=>`<option${active===v?' selected':''}>${esc(v)}</option>`).join('')
const kindName=p=>p.kind==='skill'?'Færdighed':'Karrierespor'
const count=(n,singular,multiple)=>n+' '+(n===1?singular:multiple)
export const backTo=p=>p.kind==='skill'?'#learning-paths/skills':'#learning-paths'
export const explore=p=>paths.find(other=>other.id!==p.id&&other.kind===p.kind&&overlap(p,other).shared.length>=4)||paths.find(other=>other.id!==p.id)
export const compareUrl=(p,other=explore(p))=>'#learning-paths/compare/'+p.id+'/'+other.id

// An interactive, compact example of how two branches feed the same track.
function illustration(){
  const nodes=[['python','Python',16,21,116,'code'],['statistik','Statistik',12,157,120,'sigma'],
    ['backtest','Backtest',201,90,134,'chart'],['','Quant Researcher',398,90,198,'wave']]
  return `<svg class="lp-sample" viewBox="0 0 620 222" role="group" aria-label="Prøv dele af Quant Researcher">
    <defs>
      <pattern id="lpDots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#46617a" opacity=".6"/></pattern>
      <radialGradient id="lpLight"><stop stop-color="#1b7a82" stop-opacity=".24"/><stop offset="1" stop-color="#154361" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="620" height="222" fill="url(#lpLight)"/><rect width="620" height="222" fill="url(#lpDots)"/>
    <g fill="none" stroke-width="1.8" stroke-linejoin="round">
      <path d="M66 21V-1M67 199v28M141 111H-5M268 90V65q0-22 22-22h147m27 0h164M268 132v24q0 22 22 22h50m23 0h141q23 0 23 23v30" stroke="#315675" stroke-dasharray="4 5"/>
      <path d="M132 42h6q26 0 26 26v17q0 26 28 26h9M132 178h6q26 0 26-26v-15q0-26 28-26h9M335 111h63" stroke="#5bc5b7"/>
      <path class="lp-flow" d="M132 42h6q26 0 26 26v17q0 26 28 26h9M132 178h6q26 0 26-26v-15q0-26 28-26h9M335 111h63" stroke="#bdffeb" stroke-width="3" stroke-dasharray="8 102"/>
      <path d="m391 106 6 5-6 5" stroke="#77e6ce"/>
    </g>
    <g fill="#355979"><circle cx="449" cy="43" r="5"/><circle cx="352" cy="178" r="5"/></g>
    ${nodes.map(([id,label,x,y,w,symbol])=>`<a class="lp-example${id?'':' lp-goal'}" href="${url(paths[0],id)}" aria-label="${id?'Prøv '+label:'Åbn '+label}"><rect x="${x}" y="${y}" width="${w}" height="42" rx="10"/><g transform="translate(${x+13} ${y+11}) scale(.83)" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${pathsByIcon[symbol]}"/></g><text x="${x+42}" y="${y+26}" fill="currentColor" font-size="15" font-weight="570">${label}</text></a>`).join('')}
  </svg>`
}
function resourceBanner(filter){
  return `<div class="lp-banner"><div class="wrap lp-welcome lp-library">
    <div><h1 id="lpTitle" tabindex="-1">Gratis ressourcer</h1>
      <p>Find et helt kursus eller en øvelse til én lektion. Du kan åbne materialerne uden login.</p>
      ${filter.track?goBack(filter.track.title,url(filter.track)):''}</div>
    <label class="lp-search">${icon('search')}<input type="search" aria-label="Søg i gratis ressourcer" placeholder="Søg på fx MIT, Python eller renter" value="${esc(filter.term)}" autocomplete="off"><kbd>/</kbd></label>
  </div></div>`
}
function resourceFilters(filter){
  const picker=(name,label,items,selected)=>`<select data-lp-filter="${name}" aria-label="${label}">
    <option value="">${label}</option>${items.map(([value,text])=>`<option value="${esc(value)}"${value===selected?' selected':''}>${esc(text)}</option>`).join('')}</select>`
  return picker('track','Alle spor',paths.map(p=>[p.id,p.title]),filter.track?.id)+
    picker('format','Alle formater',formats.map(t=>[t,t]),filter.format)+
    picker('lang','Alle sprog',Object.entries(languages),filter.lang)
}
export function catalog(s,filter,mode,resume){
  const library=mode==='resources'
  const n=kind=>paths.filter(p=>p.kind===kind).length
  const tabs=[
    ['role','Karrierespor',n('role'),'#learning-paths'],
    ['skill','Færdigheder',n('skill'),'#learning-paths/skills'],
    ['resources','Gratis ressourcer',resources.length,resourceUrl()],
    ['mine','Mine spor',s.pins.size,'#learning-paths/mine']
  ]
  const last=resume&&progress(resume,s.done,s.projects)
  const banner=library?resourceBanner(filter):`<div class="lp-banner"><div class="wrap lp-welcome">
    <div><h1 id="lpTitle" tabindex="-1">Learning Paths</h1>
    <p>Find din vej i finans. Følg et spor, løs opgaver, og tag dine færdigheder med til næste spor.</p>
    <label class="lp-search">${icon('search')}<input type="search" aria-label="Søg i læringsspor" placeholder="Søg efter roller eller emner, fx Python" value="${esc(filter.term)}" autocomplete="off"><kbd>/</kbd></label>
    ${last?`<a class="lp-resume" href="${url(resume,last.next)}">${last.finished?'Gense':'Fortsæt'} ${resume.title} · ${last.percent} % ${icon('arrow')}</a>`:''}</div>${illustration()}
    </div></div>`
  return `${banner}
    <div class="lp-bar"><div class="wrap lp-tabs" role="navigation" aria-label="Learning Paths">${tabs.map(([id,label,num,href])=>`<a href="${href}" data-lp-tab="${id}" ${id===mode?'aria-current="page"':''}>${id==='resources'?icon('book'):''}${label} <span>${num}</span></a>`).join('')}
    <a class="lp-compare-link" href="${compareUrl(resume||paths[0])}">${icon('compare')}Sammenlign spor</a></div></div>
    <div class="wrap lp-catalog"><div class="lp-controls">
      <h2 id="lpCount" aria-live="polite"></h2>
      <div class="lp-filters${library?' lp-link-filters':''}">${library?resourceFilters(filter):`<select data-lp-area aria-label="Vælg fagområde">${options(['Alle områder',...areas],filter.area)}</select>
      <select data-lp-level aria-label="Vælg niveau">${options(['Alle niveauer',...levels],filter.level)}</select>`}
      <button class="lp-clear" data-lp-clear hidden>Nulstil</button></div>
    </div>
    <div class="lp-cards"></div>
    <p class="lp-hint">${library?'Materialerne åbner i en ny fane hos udbyderen. Enkelte ekstra funktioner kræver en konto.':'Tiden er et skøn for lektionerne, eksklusive projektet. Dine gemte spor og fremskridt ligger i denne browser.'}</p></div>`
}
const resourceSymbols={Kursus:['bank',0],Guide:['book',1],Video:['play',3],Øvelse:['checklist',2],Værktøj:['grid',4],Bogkapitel:['book',2],PDF:['file',3]}
function resourceSymbol(r){
  const [name,tone]=resourceSymbols[r.type]
  return `<span class="lp-symbol lp-tone-${tone}">${icon(name)}</span>`
}
function external(r){
  return `href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"`
}
const newTab='<span class="lp-sr"> (åbner i en ny fane)</span>'
const note=r=>r.note?`<small class="lp-access">${esc(r.note)}</small>`:''
export function resourceCard(r,track){
  const lesson=linkedLesson(r,track)
  return `<article class="lp-card lp-link-card">
    <a ${external(r)}>
      <div class="lp-card-top">${resourceSymbol(r)}<span class="lp-level">${r.type} · ${languages[r.lang]}</span>${icon('launch')}</div>
      <h3>${esc(r.title)}${newTab}</h3>
      <div class="lp-provider">${esc(r.provider)}</div>
      <p>${esc(r.hint)}${note(r)}</p>
    </a>
    <a class="lp-lesson-link" href="${lesson.href}">${icon('map')}<span>${esc(lesson.title)}</span>${icon('arrow')}</a>
  </article>`
}
export function lessonResource(id){
  const r=byLesson.get(id)
  return `<a class="lp-study-link" ${external(r)}>
    ${resourceSymbol(r)}
    <span><span class="lp-study-label">Gratis · ${r.type} · ${languages[r.lang]}</span>
      <strong>${esc(r.title)}${newTab}</strong>
      <span class="lp-provider">${esc(r.provider)}</span>
      <span class="lp-task">${esc(r.hint)}</span>${note(r)}</span>
    ${icon('launch')}
  </a>`
}
export function card(p,s){
  const {percent,finished}=progress(p,s.done,s.projects)
  return `<article class="lp-card"><a href="${url(p)}">
    <div class="lp-card-top">${symbol(p)}<span class="lp-level">${p.level}</span></div>
    <h3>${p.title}</h3><p>${p.intro}</p>
    <div class="lp-card-foot">${percent?`<span class="lp-progress-label">${finished?'Gennemført':percent+' %'} </span>${meter(percent)}`:meta(p)}${icon('arrow')}</div>
    </a>${mark(p,s,true)}</article>`
}
function picker(label,selected,other){
  return `<label>${label}<select aria-label="${label}" data-lp-picker>${paths.map(p=>`<option value="${p.id}"${p===selected?' selected':''}${p===other?' disabled':''}>${p.title}</option>`).join('')}</select></label>`
}
export function compare(a,b,s){
  const {left,shared,right}=overlap(a,b)
  const missing=right.filter(id=>!s.done.has(id))
  const column=(p,ids,name,common=false)=>`<section class="lp-col${common?' lp-common':''}"><h2>${name} <span>${ids.length}</span></h2>
    ${ids.map(id=>`<a href="${url(p,id)}">${s.done.has(id)?icon('check'):'<i></i>'}${byTopic.get(id).title} ${icon('arrow')}</a>`).join('')||'<p>Ingen emner i denne gruppe.</p>'}
    ${common?'':`<a class="lp-btn" href="${url(p)}">Åbn spor ${icon('arrow')}</a>`}</section>`
  return `<div class="lp-banner"><div class="wrap lp-sub">${goBack()}<h1 id="lpTitle" tabindex="-1">Sammenlign spor</h1>
    <p>Se, hvad du kan tage med fra det ene spor til det andet.</p></div></div>
    <div class="wrap lp-compare"><div class="lp-choices">${picker('Fra',a,b)}<button class="lp-btn" aria-label="Byt om på spor" data-lp-swap>${icon('compare')}</button>${picker('Til',b,a)}</div>
    <div class="lp-insight"><strong>${shared.length} af ${b.ids.length} emner i ${b.title} indgår også i ${a.title}.</strong>
    <p>Efter det første spor mangler du ${count(missing.length,'nyt emne','nye emner')}${missing.length?' (ca. '+duration(missing.reduce((n,id)=>n+byTopic.get(id).minutes,0))+')':''}${s.projects.has(b.id)?'.':' og det afsluttende projekt.'} Flueben viser det, du allerede har lært.</p></div>
    <div class="lp-columns">${column(a,left,'Kun i '+a.title)}${column(b,shared,'Fælles emner',true)}${column(b,right,'Kun i '+b.title)}</div></div>`
}
export function trackHeader(p,s,stats){
  return `<div class="lp-banner"><div class="wrap lp-sub">
    <div class="lp-toprow">${goBack('Learning Paths',backTo(p))}<div class="lp-actions">
      <a class="lp-btn" href="${compareUrl(p)}">${icon('compare')}Sammenlign</a>
      <button class="lp-btn" data-lp-share aria-label="Kopiér link til visningen">${icon('copy')}<span>Kopiér link</span></button>${mark(p,s)}</div></div>
    <div class="lp-course"><div> <h1 id="lpTitle" tabindex="-1">${p.title}</h1>
    <div class="lp-info"><span>${kindName(p)}</span><span>${p.level}</span>${meta(p)}<a class="lp-track-links" href="${resourceUrl(p)}">${icon('book')}Gratis ressourcer${icon('arrow')}</a></div></div>
    <div class="lp-gauge"><div><span>${stats.finished?'Gennemført':stats.count+' af '+p.ids.length+' emner'+(s.projects.has(p.id)?' + projekt':'')}</span><strong>${stats.percent} %</strong></div>${meter(stats.percent)}</div></div>
    </div></div>`
}
