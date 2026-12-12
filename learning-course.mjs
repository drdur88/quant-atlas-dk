import {byTopic,paths,url,progress} from './learning-model.mjs'
import {icon,trackHeader,compareUrl,explore,lessonResource} from './learning-ui.mjs?v=2'
import {resourceUrl} from './learning-resources.mjs'
import {esc} from './radar-common.mjs'

const projects={
  'quant-researcher':['#radar/test/15/momentum/10/10/up','Test BTC/USD i Radar'],
  'financial-data-scientist':['#radar/arena','Åbn Modelarena'],
  'portfolio-manager':['#lab/portefolje','Åbn porteføljetest'],
  'quant-trader':['#lab','Åbn Quant Lab'],
  'energy-trader':['#energi/el/DK1/1/DK2','Sammenlign DK1 og DK2'],
  'macro-analyst':['#marked/centralbanker','Se centralbanker'],
  'equity-research':['#katalog/kilde/4','Find selskabsdata'],
  'financial-ml':['#radar/afvigelser/14','Undersøg en forklaring'],
  strategy:['#radar/test','Registrér en regel']
}
for(const id of ['risk-manager','wealth-management','portfolio-risk','pension-analyst','finans']){
  projects[id]=['#radar/portefoelje','Afprøv en portefølje']
}
function node(p,s,selected,id){
  const final=id==='projekt'
  const done=final?s.projects.has(p.id):s.done.has(id)
  const label=final?'Afsluttende projekt':byTopic.get(id).title
  const i=p.ids.indexOf(id)+1
  return `<a class="lp-step${done?' is-done':''}${final?' is-final':''}" data-lp-step="${id}" href="${url(p,id)}"${id===selected?' aria-current="step"':''}>
    <span>${done?icon('check'):final?icon('flag'):String(i).padStart(2,'0')}</span>
    <strong>${label}${done?'<span class="lp-sr"> · Gennemført</span>':''}</strong>
    </a>`
}
function diagram(p,s,selected){
  // The paths meet at 25%, 50% or 75% of each row. Smooth SVG connections
  // span the actual container width, even when node labels wrap on mobile.
  const rows=[...p.stages,['projekt']]
  return rows.map((row,i)=>{
    const from=rows[i-1]?.length,to=row.length
    const branch=(start,end)=>`<path d="M${start} 0 C${start} 17 ${end} 13 ${end} 30"/>`
    const curve=n=>n===2?[25,75]:[50]
    const line=from?`<svg class="lp-branch" aria-hidden="true" viewBox="0 0 100 30" preserveAspectRatio="none">${from===to?curve(from).map(x=>branch(x,x)).join(''):curve(from).flatMap(x=>curve(to).map(y=>branch(x,y))).join('')}</svg>`:''
    return line+`<div class="lp-row">${row.map(id=>node(p,s,selected,id)).join('')}</div>`
  }).join('')
}

function quiz(t,choice){
  const answered=Number.isInteger(choice),ok=choice===t.correct
  return `<section class="lp-quiz" aria-labelledby="lpQ"><h3 id="lpQ">Test dig selv</h3><p>${esc(t.q)}</p>
    <div role="group" aria-labelledby="lpQ">${t.answers.map((answer,i)=>`<button data-lp-answer="${i}" aria-pressed="${choice===i}" class="${choice===i?ok?'is-right':'is-wrong':''}">
      <span>${choice===i?icon(ok?'check':'close'):'ABC'[i]}</span>${esc(answer)}</button>`).join('')}</div>
    <div class="lp-result" role="status">${answered?`<strong>${ok?'Korrekt.':'Prøv igen.'}</strong> ${esc(t.why)}`:''}</div>
  </section>`
}
function lesson(p,t,choice){
  const also=paths.filter(o=>o!==p&&o.ids.includes(t.id))
  return `<p>${esc(t.body)}</p>
    ${lessonResource(t.id)}
    <div class="lp-exercise"><h3>Din opgave</h3><p>${esc(t.task)}</p>
      <details><summary>Vis løsningsforslag</summary><p>${esc(t.check)}</p></details>
    </div>
    ${quiz(t,choice)}
    <div class="lp-resources"><h3>Gå i dybden</h3>
      <a href="${esc(t.href)}">${icon('compass')}${esc(t.action)} ${icon('arrow')}</a>
      <a href="${resourceUrl(p)}">${icon('book')}Alle gratis ressourcer til sporet ${icon('arrow')}</a>
      <a href="${esc(t.source[1])}" target="_blank" rel="noopener noreferrer">${icon('file')}${esc(t.source[0])} ${icon('launch')}</a>
    </div>
    ${also.length?`<details class="lp-cross"><summary>Indgår også i ${also.length} andre spor</summary>
      <div>${also.map(o=>`<a href="${url(o,t.id)}">${o.title} ${icon('arrow')}</a>`).join('')}</div></details>`:''}`
}
function project(p,stats){
  const tool=projects[p.id]
  return `<p>${p.brief}</p><div class="lp-exercise"><h3>Det skal du vise</h3><p>${p.criteria}</p></div>
    <div class="lp-resources"><h3>Arbejd videre</h3>
      ${tool?`<a href="${tool[0]}">${icon('compass')}${tool[1]} ${icon('arrow')}</a>`:''}
      <a href="${resourceUrl(p)}">${icon('book')}Gratis ressourcer til projektet ${icon('arrow')}</a>
      <button data-lp-journal>${icon('file')}Opret kladde i journalen ${icon('arrow')}</button>
      ${stats.next!=='projekt'?`<a href="${url(p,stats.next)}">${icon('back')}Næste ulærte emne</a>`:''}</div>`
}
export function course(p,s,selected,list,choice){
  const stats=progress(p,s.done,s.projects)
  const t=byTopic.get(selected),index=p.ids.indexOf(selected)
  const done=t?s.done.has(t.id):s.projects.has(p.id)
  const next=t?p.ids[index+1]||'projekt':null
  const previous=t?p.ids[index-1]:p.ids.at(-1)
  const activeKey=stats.next===selected?next:stats.next
  return `${trackHeader(p,s,stats)}
    <div class="wrap lp-course-layout">
      <section class="lp-road" aria-label="Forløb">
        <div class="lp-map-top"><h2>Dit læringsspor</h2><div class="lp-toggle" role="group" aria-label="Visning">
          <button data-lp-mode="map" aria-pressed="${!list}">${icon('map')}Kort</button><button data-lp-mode="list" aria-pressed="${list}">${icon('list')}Liste</button>
        </div></div>
        <p>${list?'Vælg et emne for at åbne lektionen.':'Følg linjerne oppefra. Sideordnede emner kan tages i valgfri rækkefølge.'}</p>
        <div class="lp-tree${list?' lp-as-list':''}">${diagram(p,s,selected)}</div>
        <div class="lp-legend"><span>Valgt</span><span>Lært</span><span>Tilbage</span></div>
        <p class="lp-local">Lærte emner tæller i alle spor. Projektet tæller kun her. Fremskridt gemmes i denne browser.</p>
      </section>
      <article class="lp-reader" aria-labelledby="lpLesson">
        <div class="lp-read-top"><span>${t?'Emne '+(index+1)+' af '+p.ids.length+' · '+t.minutes+' min.':'Afsluttende projekt'}</span>
          <button data-lp-to-map>${icon('map')}Til oversigten</button>
          ${previous?`<a href="${url(p,previous)}" aria-label="Forrige emne" title="Forrige emne">${icon('back')}</a>`:''}
          ${next?`<a href="${url(p,next)}" aria-label="${next==='projekt'?'Se projekt':'Næste emne'}" title="${next==='projekt'?'Se projekt':'Næste emne'}">${icon('arrow')}</a>`:''}
        </div>
        <h2 tabindex="-1" id="lpLesson">${esc(t?t.title:p.project)}</h2>
        ${t?lesson(p,t,choice):project(p,stats)}
        <div class="lp-complete"><button class="lp-btn${done?'':' lp-solid'}" aria-pressed="${done}" data-lp-done>${icon('check')}${done?'Fortryd markering':t?'Markér som lært':'Markér projekt som færdigt'}</button>
          ${done&&activeKey&&!stats.finished?`<a class="lp-btn lp-solid" href="${url(p,activeKey)}">${activeKey==='projekt'?'Gå til projekt':'Fortsæt'} ${icon('arrow')}</a>`:''}
        </div>
        <div class="lp-status" role="status">${stats.finished?'Du har gennemført hele sporet.':done?t?'Dette emne er lært på tværs af spor.':'Projektet er afsluttet.':''}</div>
        ${stats.finished?`<a class="lp-next" href="${compareUrl(p)}">Sammenlign med ${explore(p).title} ${icon('arrow')}</a>`:''}
      </article>
    </div>`
}
