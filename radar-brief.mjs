import {date,esc,num,signed,download,read,save,line,score,watchlist} from './radar-common.mjs'
import {validatedHypotheses,savedTests} from './radar-test.mjs'
import {screenPapers,followedPapers} from './radar-research.mjs'
import {discover} from './radar-links.mjs'

import {checkedFeeds,splitHorizon} from './radar-quality.mjs'
import {reviewJournal} from './radar-journal.mjs'
import {monitorSummary} from './radar-monitor.mjs'
import {portfolioSummary} from './radar-portfolio.mjs'

const feedLink=id=>'#radar/afvigelser/'+id
const stamp=t=>date(t,true)
const option=(s,title,main,foot)=>`<a class="rd-task" href="${esc(s)}"><span>${esc(title)} <b aria-hidden="true">↗</b></span><strong>${esc(main)}</strong><small>${esc(foot)}</small></a>`
const time=r=>date(r.time,r.quality.period==='intraday')
const items=(n,one,many)=>n+' '+(n===1?one:many)
const link=(href,title,description)=>'<a href="#radar/'+href+'"><span>'+title+'</span><strong>'+esc(description)+'</strong><b aria-hidden="true">↗</b></a>'
function testResult(best){
  const h=best.holdout
  const development='Udvikling '+best.hits+'/'+best.events+' træf'
  const test=h.events?'Test '+h.hits+'/'+h.events+' · '+signed(100*h.lift,1)+' procentpoint mod referencen':'Ingen signaler i testperioden'
  return [development,test,h.verdict].join(' · ')
}
export function changes(rows,previous){
  const before=new Map((Array.isArray(previous?.signals)?previous.signals:[]).filter(Array.isArray).map(r=>[r[0],r.slice(1)]))
  return rows.filter(r=>{
    const ref=before.get(r.id)
    return !ref||ref[0]!==r.time||ref[1]!==r.value||ref[2]!==r.flag
  })
}
export function mount(root,ctx){
  const {status,signals,papers,world,filings}=ctx
  const byId=new Map(status.feeds.map(x=>[x.id,x]))
  const ids=watchlist(),good=signals.filter(r=>r.quality.ready)
  const selected=good.filter(r=>!ids.length||ids.includes(r.id))
  const groups=splitHorizon(selected)
  let horizon=groups.fast.length||!groups.slow.length?'fast':'slow'
  const background=status.radar?.version===2&&status.radar.now===status.now&&Array.isArray(status.radar.candidates)
  const ideas=background?{...status.radar,saved:savedTests().length}:validatedHypotheses(checkedFeeds(status))
  const positive=ideas.candidates.filter(c=>c.holdout.lift>0).length
  const titles=screenPapers(papers),following=followedPapers(papers)
  const hits=following.length?following:titles.filter(p=>p.rule)
  const pf=portfolioSummary(status)
  const pfLabel=!pf.count?'Tilføj positioner':pf.missing?items(pf.count,'position','positioner')+' · Kurser mangler':num(pf.total,0)+' DKK'
  const controller=new AbortController()
  let monitorText='Henter hændelser…',journalText='Gennemgår prognoser…'
  const setSummary=(id,value)=>{
    const text=root.querySelector('.rd-desk [href="#radar/'+id+'"] strong')
    if(text)text.textContent=value
  }
  async function updateMonitor(){
    const m=await monitorSummary()
    monitorText=!m.available?'Log utilgængelig':m.unread?items(m.unread,'ulæst hændelse','ulæste hændelser'):'Ingen ulæste hændelser'
    setSummary('overvaagning',monitorText)
  }
  window.addEventListener('qa-monitor',updateMonitor,{signal:controller.signal})
  updateMonitor()
  reviewJournal({archive:ctx.archive,signal:controller.signal}).then(({stats:s,entries})=>{
    journalText=s.missing?s.missing+' mangler data':s.open?items(s.open,'åben prognose','åbne prognoser'):
      s.count?'Brier-score '+num(s.brier,3):entries.length?items(entries.length,'notat','notater'):'Skriv en prognose'
    setSummary('journal',journalText)
  }).catch(()=>setSummary('journal','Åbn journal'))
  const paper=hits[0]||titles[0]
  const best=ideas.candidates.find(c=>ids.includes(c.feedId))||ideas.candidates[0]
  function draw(){
    const rows=groups[horizon],active=rows.filter(r=>r.flag)
    const first=rows[0]
    // Keep the read state for the other horizon and unselected feeds intact.
    const key='seen-'+horizon
    const previous=read(key,read('seen',null))
    const fresh=changes(rows,previous)
    const target=([first?.id,14,15]).filter(id=>byId.has(id)).map(id=>[id,discover(status.feeds,id)?.[0]]).find(([,row])=>row)
    const crossing=(world.passages?.items||[]).filter(a=>!a.cached&&a.previous>0)
      .sort((a,b)=>Math.abs(b.value/b.previous-1)-Math.abs(a.value/a.previous-1))[0]
    const manager=filings?.managers?.[0],reports=manager?.reports||[]
    function mark(){
      const before=Array.isArray(previous?.signals)?previous.signals:[]
      const keep=before.filter(row=>Array.isArray(row)&&!rows.some(r=>r.id===row[0]))
      return save(key,{at:Date.now(),signals:[...keep,...rows.map(r=>[r.id,r.time,r.value,r.flag])]})
    }
    const tasks=[
      best&&option(best.href,'Fra udvikling til test',best.title,testResult(best)),
      first&&option('#radar/arena/'+first.id,'Sammenlign modeller',first.label,'Se modellernes resultater ved forskellige markedsforhold, og følg nye observationer.'),
      crossing&&option('#radar/netvaerk/'+encodeURIComponent(crossing.id),'Simulér et chok',crossing.name+' · '+signed(100*(crossing.value/crossing.previous-1),1)+' %',date(crossing.date)+' · Syv dages passager mod ugen før'),
      target&&option('#radar/relationer/'+target[0]+'/'+target[1].feedId+'/'+target[1].lag,'Undersøg en sammenhæng',target[1].label+' → '+byId.get(target[0]).label,'Partiel korrelation · Udvikling '+signed(target[1].score)+' · Test '+signed(target[1].holdout)),
      paper&&option('#radar/forskning/'+encodeURIComponent(paper.url),following.length?'Dine forskningsemner':'Fra forskning til test',paper.title,date(paper.date)+' · '+paper.venue+' · Titelmatch'),
      reports.length>=2&&option('#radar/ejerskab/'+manager.id,'Indberettede positioner',manager.name+' · '+date(reports.at(-1).period),'Indberettet '+date(reports.at(-1).filed)+' · Se ændringer siden '+date(reports.at(-2).period))
    ]
    const reading=first&&byId.get(first.id)
    const curve=reading?.points.slice(-70)||[]
    const headline=first?first.label:'Ingen aktive målinger i dit udvalg'
    const changedTitle=previous?fresh.length+' ændret siden sidst':'Intet læsetidspunkt gemt'
    const picked=rows.filter(x=>x!==first).slice(0,4)
    const focus=first?`<a class="rd-feature" href="${feedLink(first.id)}">
      <div class="rd-cap"><i></i> ${first.flag?'Over grænsen':'Højeste score'} · ${first.quality.frequency} <span>${num(first.score,1)} / 100</span></div>
      <h3>${esc(headline)}</h3>
      <div class="rd-quote">${num(first.value,4)} <small>${esc(first.unit)}</small></div>
      <div class="rd-move">${signed(first.change,4)} ${esc(first.changeUnit)} siden forrige måling</div>
      ${line(curve,true)}
      <div class="rd-times"><span>${date(curve[0][0],first.quality.period==='intraday')}</span><span>${time(first)}</span></div>
      <div class="rd-go">Se, hvad der driver scoren <span aria-hidden="true">→</span></div>
      </a>`:`<div class="rd-block"><h3>${headline}</h3><p>Vælg et andet interval, eller følg flere serier under Afvigelser.</p><a class="rd-btn" href="#radar/afvigelser">Se serier</a></div>`
    root.innerHTML=`<div class="rd-intro"><div><h2>Morgenblik</h2><p>${ids.length?'Din liste · '+selected.length+' af '+ids.length+' fulgte serier kan vises':'Hele markedet · '+good.length+' serier med brugbare data'}</p></div>
      <div class="rd-actions"><a class="rd-btn" href="#radar/analyser">Agentanalyser →</a><a class="rd-btn" href="#radar/afvigelser">${ids.length?'Redigér liste':'Vælg serier'}</a><button type="button" class="rd-btn primary" data-export>Hent rapport ↓</button></div></div>
      <div role="navigation" class="rd-desk" aria-label="Dit overblik">${link('overvaagning','Overvågning',monitorText)}${link('portefoelje','Portefølje',pfLabel)}${link('journal','Journal',journalText)}</div>
      <div class="rd-head rd-horizons"><div class="rd-switch" role="group" aria-label="Vælg målefrekvens">
        <button data-horizon="fast" aria-pressed="${horizon==='fast'}">Time og dag <span>${groups.fast.length}</span></button>
        <button data-horizon="slow" aria-pressed="${horizon==='slow'}">Uge og længere <span>${groups.slow.length}</span></button>
      </div><span aria-live="polite">${items(active.length,'markering','markeringer')} på mindst 65 point</span></div>
      <div class="rd-grid">${focus}
      <section class="rd-block rd-more"><div class="rd-head"><h3>Andre udsving</h3><a href="#radar/afvigelser">Alle scorer →</a></div>
        ${picked.map(r=>`<a class="rd-tick" href="${feedLink(r.id)}">
        <span>${esc(r.label)}<small>${r.quality.frequency} · ${time(r)} · ${signed(r.change,3)} ${esc(r.changeUnit)}</small></span>${line(byId.get(r.id).points)}${score(r)}</a>`).join('')||'<p>Følg flere serier for at sammenligne udsving.</p>'}
        <div class="rd-read"><span role="status">${changedTitle}</span><button type="button" data-read ${!rows.length?'disabled':''}>Markér som læst</button></div></section>
      </div>
      ${previous&&fresh.length?`<details class="rd-changes"><summary>Ændret siden ${stamp(previous.at)} · ${fresh.length} serier</summary>${fresh.map(r=>'<a href="'+feedLink(r.id)+'">'+esc(r.label)+' · '+time(r)+' →</a>').join('')}</details>`:''}
      <a class="rd-evidence" href="#radar/test"><div><strong>Hvordan klarede reglerne sig?</strong>
      <span>På tværs af alle serier · ${ideas.tested} regler afprøvet · Korrigeret for flere test med Holms metode</span></div>
      <div><b>${ideas.candidates.length}</b>Kandidater</div><div><b>${positive}</b>Over referencen</div><div><b>${ideas.confirmed}</b>Bestod testen</div><i aria-hidden="true">→</i></a>
      <div class="rd-head rd-next"><h3>Idéer til næste analyse</h3><a href="#marked/afvigelser">Find på globussen →</a></div>
      <div class="rd-tasks">${tasks.filter(Boolean).join('')}</div>
      <p class="rd-meta">${background?'Beregnet ved dataopdatering':'Beregnet i browseren'} · ${num(ideas.tested,0)} regeltest på udviklingsdata · ${num(titles.length,0)} artikeloverskrifter · ${num(ideas.saved,0)} gemte test. Tallene følger seneste dataudtræk. Serier kan have forskellige datoer og intervaller.</p>
      <p class="rd-meta">${!world.passages?'Skibsdata mangler. ':''}${!filings?'Ejerdata mangler. ':''}<a href="#marked/kildestatus">Tjek kildestatus →</a></p>`
    root.querySelectorAll('[data-horizon]').forEach(button=>button.onclick=()=>{
      horizon=button.dataset.horizon
      draw()
      root.querySelector('[aria-pressed=true][data-horizon]').focus({preventScroll:true})
    })
    root.querySelector('[data-read]').onclick=e=>{
      if(mark()){
        e.currentTarget.previousElementSibling.textContent='Læst '+stamp(Date.now())
        root.querySelector('.rd-changes')?.remove()
      }
    }
    root.querySelector('[data-export]').onclick=()=>{
      const report=['QuantAtlas · Morgenblik','Dataudtræk '+stamp(status.now)+' DK',
        horizon==='fast'?'Time og dag':'Uge og længere',
        ideas.tested+' regler testet · '+ideas.candidates.length+' kandidater · '+positive+' over referencen i test · '+ideas.confirmed+' bestod efter Holm-korrektion',
        'Ændringer er i seriens enhed siden forrige observation. En score på mindst 65 markeres.',
        '',...rows.map(r=>time(r)+' · '+r.label+' · '+num(r.value,5)+' '+r.unit+' · '+signed(r.change,5)+' '+r.changeUnit+' · '+num(r.score,1)+'/100'),
        '','Idéer til næste analyse',...Array.from(root.querySelectorAll('.rd-task'),a=>[a.innerText,location.protocol==='file:'?a.hash:a.href].join('\n'))]
      download('QuantAtlas-Morgenblik-'+new Date().toISOString().slice(0,10)+'.txt',report.join('\n'))
    }
  }
  draw()
  return ()=>controller.abort()
}
