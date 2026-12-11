// Public 13F-HR tables contain multiple lines per CUSIP when discretion differs.
// The ingestion step groups those lines. Options and principal amounts stay out.
import {esc,num,signed,date} from './radar-common.mjs'

const pct = n => n>0&&n<.0001?'Under 0,01 %':num(n*100,2)+' %'
const money = v => v>=1e9 ? num(v/1e9,2)+' mia.' : num(v/1e6,2)+' mio.'
const quarter = d => 'K'+Number(d.slice(5,7))/3+' '+d.slice(0,4)
const gap = (a,b) => Math.round((Date.parse(b)-Date.parse(a))/864e5)
const sum = r => r.positions.reduce((n,p)=>n+p.value,0)
const address = (id,cusip='',period='') => '#radar/ejerskab/'+[id,cusip,period].filter(Boolean).map(encodeURIComponent).join('/')
const sec = (cik,accession) => {
  if (!/^\d{10}$/.test(cik) || !/^\d{10}-\d\d-\d{6}$/.test(accession)) throw Error('Ukendt SEC-rapport')
  return 'https://www.sec.gov/Archives/edgar/data/'+Number(cik)+'/'+accession.replaceAll('-','')+'/'+accession+'-index.htm'
}

export function compareHoldings(before,after,other) {
  const a = new Map(before.positions.map(p=>[p.cusip,p]))
  const b = new Map(after.positions.map(p=>[p.cusip,p]))
  const peer = new Map((other?.period===after.period?other.positions:[]).map(p=>[p.cusip,p]))
  const totalA=sum(before),totalB=sum(after)
  return [...new Set([...b.keys(),...a.keys()])].map(cusip=>{
    const previous=a.get(cusip), current=b.get(cusip)
    const delta=(current?.shares??0)-(previous?.shares??0)
    return {
      cusip,previous,current,delta,name:(current||previous).name,kind:(current||previous).kind,
      state:!previous?'Ny i tabellen':!current?'Udgået':delta>0?'Flere':delta<0?'Færre':'Uændret',
      shared:current&&peer.get(cusip),
      oldWeight:totalA?(previous?.value||0)/totalA:0,weight:totalB?(current?.value||0)/totalB:0
    }
  })
}

function source(manager,report) {
  const link = (r,label) => `<a href="${sec(manager.cik,r.accession)}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`
  return `<div>${link(report,'SEC · '+quarter(report.period))}
    <span>${date(report.period)} → indberettet ${date(report.filed)}</span>
    <small>${num(report.entries)} linjer i originalen · ${num(report.total)} USD</small>
    ${(report.amendments||[]).map(a=>link(a,'Rettelse '+date(a.filed)+' · vist separat')).join('')}</div>`
}

function rowMarkup(r,peer,peerReport,manager,after,max) {
  const flag=r.delta>0?'up':r.delta<0?'down':'same'
  const info=(p,weight)=>p?`<span>${num(p.shares)} stk.</span><span>${num(p.value)} USD</span><span>${pct(weight)} af udvalget</span>`:'<span>Ikke opført</span>'
  return `<details data-position="${esc(r.cusip)}">
    <summary aria-label="${esc(r.name)} · ${esc(r.kind)} · ${r.state} · ændring ${signed(r.delta)} stk. · vægt ${pct(r.weight)}">
      <span class="rf-company"><b>${esc(r.name)}</b><small>${esc(r.kind)} · ${esc(r.cusip)}</small></span>
      <span class="rf-move ${flag}"><b>${r.delta?signed(r.delta):'0'}</b><small>${r.state}</small></span>
      <span class="rf-bars" aria-hidden="true"><i style="width:${100*r.oldWeight/max}%"></i><i style="width:${100*r.weight/max}%"></i></span>
      <span class="rf-weight">${pct(r.weight)}</span>
      <span class="rf-value">${r.current?money(r.current.value):'—'}</span>
      <span class="rf-arrow" aria-hidden="true">⌄</span>
    </summary>
    <div class="rf-more">
      <div><b>Forrige kvartal</b>${info(r.previous,r.oldWeight)}</div>
      <div><b>${quarter(after.period)}</b>${info(r.current,r.weight)}</div>
      <div>
        ${r.shared?`<a href="${address(peer.id,r.cusip,peerReport.period)}">${esc(peer.name)} →</a>
           <span>${num(r.shared.shares)} stk. samme kvartal</span>`:''}
        <a href="${address(manager.id,r.cusip,after.period)}">Direkte link til positionen</a>
        <button type="button" data-note="${esc(r.cusip)}">Skriv i journal</button>
      </div>
    </div>
  </details>`
}

export async function mount(root,ctx) {
  const view=document.createElement('section')
  view.className='rf-holder'
  view.innerHTML='<p role="status">Henter indberetninger fra SEC-arkivet…</p>'
  root.replaceChildren(view)
  try {
    const data=ctx.filings||await fetch('./filings.json').then(r=>r.json())
    if(!root.contains(view))return
    const [id,pathItem,period]=ctx.parts||[]
    const focus=pathItem==='alle'?'':pathItem
    const managers=data.managers.filter(m=>m.reports.length>=2)
    const manager=managers.find(m=>m.id===id)||managers[0]
    const peer=managers.find(m=>m.id!==manager.id)
    const pairs=manager.reports.slice(1).map((r,i)=>[manager.reports[i],r]).filter(([a,b])=>Math.abs(gap(a.period,b.period)-91)<=1)
    if(!pairs.length)throw Error('Manglende kvartal')
    const pair=pairs.find(([,r])=>r.period===period)||pairs.at(-1)
    const [before,after]=pair
    const peerReport=peer?.reports.find(r=>r.period===after.period)
    const rows=compareHoldings(before,after,peerReport)
    const max=Math.max(...rows.map(r=>Math.max(r.oldWeight,r.weight)),.001)
    let query='',filter='all'
    const options=[
      ['all','Alle',()=>true],
      ['up','Flere / nye',r=>r.delta>0],
      ['down','Færre / udgået',r=>r.delta<0],
      ['same','Uændret',r=>!r.delta]
    ]
    if(peerReport)options.push(['both','Fælles',r=>r.shared])
    const sorts={
      weight:(a,b)=>b.weight-a.weight,
      shift:(a,b)=>Math.abs(b.weight-b.oldWeight)-Math.abs(a.weight-a.oldWeight),
      issuer:(a,b)=>a.name.localeCompare(b.name,'da')
    }
    const missing=(id&&id!==manager.id)||(period&&period!==after.period)||(focus&&!rows.some(r=>r.cusip===focus))
    view.innerHTML=`<div class="rf-toolbar">
      <div class="rf-pick" role="group" aria-label="Forvalter">${managers.map(m=>`<a href="${address(m.id)}" ${m.id===manager.id?'aria-current="true"':''}>${esc(m.name)}</a>`).join('')}</div>
      ${pairs.length>1?`<select aria-label="Kvartaler" data-pair>${pairs.map(([a,b])=>`<option value="${esc(b.period)}" ${b===after?'selected':''}>${quarter(a.period)} → ${quarter(b.period)}</option>`).join('')}</select>`:''}
      <a href="investorer.html#profil/${encodeURIComponent(manager.profile)}">People · ${esc(manager.profile)} →</a>
    </div>
    ${missing?'<p role="status">Linket matcher ikke arkivet. Se det viste kvartal og forvalteren nedenfor.</p>':''}
    <div class="rf-card">
      <div class="rf-top">
        <div><span class="rf-tag">SEC · Form 13F-HR</span>
          <h2>${esc(manager.name)}</h2>
          <p>${quarter(before.period)} → ${quarter(after.period)} · Indberettet ${date(after.filed)}, ${gap(after.period,after.filed)} dage efter kvartalets slutning.</p>
        </div>
        <div class="rf-stats">
          <div><strong>${money(sum(after))}</strong><span>USD i udvalget</span></div>
          <div><strong>${after.positions.length}</strong><span>Positioner</span></div>
          <div><strong>${rows.filter(r=>r.delta).length}</strong><span>Ændret antal</span></div>
        </div>
      </div>
      <details class="rf-method">
        <summary><b>SEC-rapporter og metode</b><span>13F dækker kun en del af porteføljen. Aktiesplit kan ændre antallet.</span></summary>
        <div class="rf-sources">${source(manager,before)}${source(manager,after)}</div>
        <p class="rf-help">Vi samler antal pr. CUSIP fra de oprindelige rapporters SH-linjer uden optioner. Antallet kan ændre sig ved ændret rapportering. Værdien følger også kursen. <a href="https://www.sec.gov/rules-regulations/staff-guidance/frequently-asked-questions-about-form-13f" rel="noopener noreferrer" target="_blank">Læs hos SEC ↗</a></p>
      </details>
    </div>
    <div class="rf-card rf-list">
      <div class="rf-tools">
        <input type="search" aria-label="Søg efter værdipapir eller CUSIP" placeholder="Søg efter selskab eller CUSIP">
        <select data-sort aria-label="Sortering">
          <option value="weight">Største vægt</option><option value="shift">Største vægtskift</option><option value="issuer">Selskab A–Å</option>
        </select>
        <small aria-live="polite" data-count></small>
      </div>
      <div class="rf-filters" role="group" aria-label="Filtrér positioner">${options.map(([value,label,fn])=>`<button type="button" data-filter="${value}" aria-pressed="${value==='all'}">${label} <b>${rows.filter(fn).length}</b></button>`).join('')}</div>
      <p class="rf-help">Vægt i udvalget <i></i> ${quarter(before.period)} og <i></i> ${quarter(after.period)}. ${peerReport?'Fælles viser de samme CUSIP-koder hos '+esc(peer.name)+' i '+quarter(after.period)+'.':''} Vælg en række for at se antal og værdi.</p>
      <div class="rf-columns" aria-hidden="true"><span>Værdipapir</span><span>Ændring i stk.</span><span>Vægt før og nu</span><span>Vægt nu</span><span>USD nu</span></div>
      <div data-rows></div>
    </div>`
    const $=s=>view.querySelector(s)
    const list=$('[data-rows]')
    const draw=()=>{
      const fn=options.find(([k])=>k===filter)[2]
      const visible=rows.filter(r=>fn(r)&&[r.name,r.cusip,r.kind].join(' ').toLowerCase().includes(query)).sort(sorts[$('[data-sort]').value])
      $('[data-count]').textContent=visible.length+' af '+rows.length+' på tværs af kvartaler'
      list.innerHTML=visible.map(r=>rowMarkup(r,peer,peerReport,manager,after,max)).join('')||'<p class="rf-none">Ingen positioner matcher. <button data-clear>Vis alle</button></p>'
      view.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(filter===b.dataset.filter)))
    }
    $('input').oninput=e=>{query=e.target.value.trim().toLowerCase();draw()}
    $('[data-sort]').onchange=draw
    if($('[data-pair]'))$('[data-pair]').onchange=e=>{location.hash=address(manager.id,'alle',e.target.value)}
    view.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.dataset.filter){filter=b.dataset.filter;draw()}
      if(b.hasAttribute('data-clear')){
        query=$('input').value=''
        filter='all';draw();$('input').focus()
      }
      if(b.dataset.note){
        const r=rows.find(p=>p.cusip===b.dataset.note)
        ctx.record({
          title:manager.name+' · '+r.name+' · '+quarter(after.period),
          href:address(manager.id,r.cusip,after.period),feedId:manager.id==='berkshire'?56:undefined,
          body:`${r.kind} · ${r.cusip}\n${date(before.period)} → ${date(after.period)} · ændring ${signed(r.delta)} stk.\nVægt i udvalget ${pct(r.oldWeight)} → ${pct(r.weight)}.\nSEC 13F-HR indberettet ${date(after.filed)} · ${sec(manager.cik,after.accession)}`
        })
      }
    }
    draw()
    if(focus&&!missing){
      const entry=[...list.querySelectorAll('details')].find(el=>el.dataset.position===focus)
      if(entry){
        entry.open=true
        requestAnimationFrame(()=>entry.scrollIntoView({block:'center'}))
      }
    }
  } catch {
    view.innerHTML='<p role="status">Det gemte 13F-udtræk kunne ikke åbnes. <a href="https://www.sec.gov/edgar/search/" rel="noopener noreferrer" target="_blank">Søg hos SEC ↗</a></p>'
  }
}
