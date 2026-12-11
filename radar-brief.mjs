import {date,esc,num,signed,download,read,save,line,score,watchlist,notes} from './radar-common.mjs'
import {hypothesisSummary,savedTests} from './radar-test.mjs'
import {screenPapers,followedPapers} from './radar-research.mjs'
import {discover} from './radar-links.mjs'

const feedLink=id=>'#radar/afvigelser/'+id
const stamp=t=>date(t,true)
const option=(s,title,main,foot)=>`<a class="rd-task" href="${esc(s)}"><span>${esc(title)} <b aria-hidden="true">↗</b></span><strong>${esc(main)}</strong><small>${esc(foot)}</small></a>`
const day=86400000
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
  const ids=watchlist(),good=signals.filter(r=>r.status==='ok')
  const rows=good.filter(r=>!ids.length||ids.includes(r.id))
  const active=rows.filter(r=>r.flag)
  const first=rows[0]
  const previous=read('seen',null)
  const fresh=changes(rows,previous)
  const history=notes()
  const pending=history.filter(n=>n.forecast&&!n.result)
  const background=status.radar?.version===1&&status.radar.now===status.now&&Array.isArray(status.radar.candidates)
  const ideas=background?{...status.radar,saved:savedTests().length}:hypothesisSummary(status.feeds)
  const titles=screenPapers(papers),following=followedPapers(papers)
  const hits=following.length?following:titles.filter(p=>p.rule)
  const paper=hits[0]||titles[0]
  const best=ideas.candidates.find(c=>ids.includes(c.feedId))||ideas.candidates[0]
  const target=([first?.id,14,15]).map(id=>[id,discover(status.feeds,id)?.[0]]).find(([,row])=>row)
  const crossing=(world.passages?.items||[]).filter(a=>!a.cached&&a.previous>0)
    .sort((a,b)=>Math.abs(b.value/b.previous-1)-Math.abs(a.value/a.previous-1))[0]
  const manager=filings?.managers?.[0],reports=manager?.reports||[]
  const mark=()=>save('seen',{at:Date.now(),signals:good.map(r=>[r.id,r.time,r.value,r.flag])})
  const tasks=[
    best&&option(best.href,'Test en hypotese',best.title,best.hits+' af '+best.events+' træf i udviklingsperioden. Se den separate test.'),
    crossing&&option('#radar/netvaerk/'+encodeURIComponent(crossing.id),'Simulér et chok',crossing.name+' · '+signed(100*(crossing.value/crossing.previous-1),1)+' %',date(crossing.date)+' · Syv dages passager mod ugen før'),
    target&&option('#radar/relationer/'+target[0]+'/'+target[1].feedId+'/'+target[1].lag,'Undersøg en sammenhæng',target[1].label+' → '+byId.get(target[0]).label,'Partiel korrelation · Udvikling '+signed(target[1].score)+' · Test '+signed(target[1].holdout)),
    paper&&option('#radar/forskning/'+encodeURIComponent(paper.url),following.length?'Dine forskningsemner':'Fra forskning til test',paper.title,date(paper.date)+' · '+paper.venue+' · Titelmatch'),
    reports.length>=2&&option('#radar/ejerskab/'+manager.id,'Indberettede positioner',manager.name+' · '+date(reports.at(-1).period),'Indberettet '+date(reports.at(-1).filed)+' · Se ændringer siden '+date(reports.at(-2).period)),
    option('#radar/journal','Din journal',pending.length?pending.length+' prognoser at følge op på':history.length?history.length+' gemte noter':'Hvad forventer du?',history[0]?.title||'Skriv din hypotese, før næste observation kommer.')
  ]
  const reading=first&&byId.get(first.id)
  const curve=reading?.points.slice(-70)||[]
  const headline=first?first.label:'Ingen aktive målinger i dit udvalg'
  const changedTitle=previous?fresh.length+' ændret siden sidst':'Intet læsetidspunkt gemt'
  const picked=rows.filter(x=>x!==first).slice(0,4)
  const focus=first?`<a class="rd-feature" href="${feedLink(first.id)}">
    <div class="rd-cap"><i></i> ${first.flag?'Markeret af modellerne':'Højeste score'} <span>${num(first.score,1)} / 100</span></div>
    <h3>${esc(headline)}</h3>
    <div class="rd-quote">${num(first.value,4)} <small>${esc(first.unit)}</small></div>
    <div class="rd-move">${signed(first.change,4)} ${esc(first.changeUnit)} siden forrige måling</div>
    ${line(curve,true)}
    <div class="rd-times"><span>${date(curve[0][0])}</span><span>${date(first.time)}</span></div>
    <div class="rd-go">Se, hvad der driver scoren <span aria-hidden="true">→</span></div>
    </a>`:`<div class="rd-block"><h3>${headline}</h3><p>Vælg flere serier under Afvigelser, eller undersøg datadækningen.</p><a class="rd-btn" href="#radar/afvigelser">Se serier</a></div>`
  root.innerHTML=`<div class="rd-intro"><div><h2>Morgenblik</h2><p>${ids.length?'Din liste · '+rows.length+' af '+ids.length+' fulgte serier kan vises':'Hele markedet · '+good.length+' aktive serier med historik'} · ${active.length} over grænsen på 65 point</p></div>
    <div class="rd-actions"><a class="rd-btn" href="#radar/afvigelser">${ids.length?'Redigér liste':'Vælg serier'}</a><button type="button" class="rd-btn primary" data-export>Hent rapport ↓</button></div></div>
    <div class="rd-grid">${focus}
    <section class="rd-block rd-more"><div class="rd-head"><h3>Andre udsving</h3><a href="#radar/afvigelser">Alle scorer →</a></div>
      ${picked.map(r=>`<a class="rd-tick" href="${feedLink(r.id)}">
      <span>${esc(r.label)}<small>${date(r.time)} · ${signed(r.change,3)} ${esc(r.changeUnit)}</small></span>${line(byId.get(r.id).points)}${score(r)}</a>`).join('')||'<p>Følg flere serier for at sammenligne udsving.</p>'}
      <div class="rd-read"><span role="status">${changedTitle}</span><button type="button" data-read ${!rows.length?'disabled':''}>Markér som læst</button></div></section>
    </div>
    ${previous&&fresh.length?`<details class="rd-changes"><summary>Ændret siden ${stamp(previous.at)} · ${fresh.length} serier</summary>${fresh.map(r=>'<a href="'+feedLink(r.id)+'">'+esc(r.label)+' · '+date(r.time)+' →</a>').join('')}</details>`:''}
    <div class="rd-head rd-next"><h3>Idéer til næste analyse</h3><a href="#marked/afvigelser">Find på globussen →</a></div>
    <div class="rd-tasks">${tasks.filter(Boolean).join('')}</div>
    <p class="rd-meta">${background?'Beregnet ved dataopdatering':'Beregnet i browseren'} · ${num(ideas.tested,0)} regeltest på udviklingsdata · ${num(titles.length,0)} artikeloverskrifter · ${num(ideas.saved,0)} gemte test. Tallene følger seneste dataudtræk. Serier kan have forskellige datoer og intervaller.</p>
    <p class="rd-meta">${!world.passages?'Skibsdata mangler. ':''}${!filings?'Ejerdata mangler. ':''}${status.now&&Date.now()-status.now>day?'Udtrækket er over et døgn gammelt. ':''}<a href="#marked/kildestatus">Tjek kildestatus →</a></p>`
  root.querySelector('[data-read]').onclick=e=>{
    if(mark()){
      e.currentTarget.previousElementSibling.textContent='Læst '+stamp(Date.now())
      root.querySelector('.rd-changes')?.remove()
    }
  }
  root.querySelector('[data-export]').onclick=()=>{
    const report=['QuantAtlas · Morgenblik','Dataudtræk '+stamp(status.now)+' DK',
      'Ændringer er i seriens enhed siden forrige observation. En score på mindst 65 markeres.',
      '',...rows.map(r=>date(r.time)+' · '+r.label+' · '+num(r.value,5)+' '+r.unit+' · '+signed(r.change,5)+' '+r.changeUnit+' · '+num(r.score,1)+'/100'),
      '','Idéer til næste analyse',...Array.from(root.querySelectorAll('.rd-task'),a=>[a.innerText,a.href].join('\n'))]
    download('QuantAtlas-Morgenblik-'+new Date().toISOString().slice(0,10)+'.txt',report.join('\n'))
  }
}
