import {plot} from './energy-plot.mjs'
import {day,buildModel,score,asOf} from './energy-model.mjs'
const $=s=>document.querySelector(s),root=$('#energy'),desk=$('#enDesk'),lower=$('#enLower')
const fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('da-DK',{maximumFractionDigits:d,minimumFractionDigits:d}):'–'
const signed=(n,d=2)=>Number.isFinite(n)?(n>0?'+':'')+fmt(n,d):'–'
const stamp=(t,intra=false)=>new Date(t).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short',year:'numeric',...(intra?{hour:'2-digit',minute:'2-digit'}:{})})
const time=t=>new Date(t).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Copenhagen'})
const month=t=>new Date(t).toLocaleDateString('da-DK',{timeZone:'UTC',month:'short',year:'numeric'})
const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>'
const tint=v=>v>0?'up':v<0?'down':''
const names={WTI:'WTI',Brent:'Brent',HH:'Henry Hub',TTF:'TTF-gas',RB:'RBOB-benzin',HO:'NY Harbor ULSD',DK1:'DK1 · Vest',DK2:'DK2 · Øst',production:'Produktion',consumption:'Forbrug inkl. tab',netImport:'Nettoimport',wind:'Vind',solar:'Sol',CL:'WTI · volumen',NG:'Gas · volumen',SA:'Saudi-Arabien',RIG:'Borerigge'}
const kind=a=>a.parts?'Prisforskel':({vol:'Futuresvolumen',energySpot:'Spotpris',energyFutures:'Futures',energyPower:'Day-ahead',energyGrid:'Danmark',supply:'Udbud',energyMonthly:'Månedsgennemsnit'})[a.group]
const decimals=a=>a.group==='vol'||a.group==='supply'?0:['HO','RB'].includes(a.id)?4:2
const categories={priser:['Brent','WTI','BW','HH','TTF','RB','HO'],el:['DK1','DK2','DK','wind','solar','production','consumption','netImport']}
let section='priser',chosen={priser:'Brent',el:'DK1'},range={priser:90,el:1},storage='euGas',snapshot,all={},busy=false,clean,now=Date.now(),exportData,failed=false,checked=0
function spark(points,color){
 if(points.length<2)return ''
 const v=points.map(p=>p[1]),min=Math.min(...v),max=Math.max(...v)
 return '<svg class="enSpark" viewBox="0 0 82 30" aria-hidden="true"><polyline fill="none" stroke="'+color+'" stroke-width="1.7" stroke-linejoin="round" points="'+v.map((n,i)=>(1+i*80/(v.length-1)).toFixed(1)+','+(max===min?15:27-24*(n-min)/(max-min)).toFixed(1)).join(' ')+'"/></svg>'
}
function watch(a){
 const {value,pct,delta,time:t}=asOf(a,now),d=decimals(a)
 const metric=section==='el'||a.parts||pct===null?delta:pct
 const selected=chosen[section]===a.id
 return '<button class="enWatch" data-en-pick="'+a.id+'" aria-pressed="'+selected+'"><span>'+esc(names[a.id]||a.name)+'<small>'+esc(a.unit)+(t?' · '+new Date(t).toLocaleDateString('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short'}):'')+'</small></span>'+spark(a.points.filter(p=>p[0]<=now).slice(-50),metric<0?'#ffa794':'#5ee4c4')+'<span>'+fmt(value,d)+'<small class="'+tint(metric)+'">'+signed(metric,d===4?3:2)+(section!=='el'&&!a.parts&&pct!==null?' %':'')+'</small></span></button>'
}
function drawDesk(){
 const el=section==='el'
 const list=categories[section].map(k=>all[k]).filter(Boolean)
 if(!list.length&&!all[chosen[section]]){desk.innerHTML='<p class="enEmpty">Der er endnu ingen gemte '+(el?'eldata':'priser')+'. Prøv Opdatér igen senere.</p>';return}
 let a=all[chosen[section]]||list[0];chosen[section]=a.id
 const {time:t,value,delta,pct}=asOf(a,now),days=range[section],d=decimals(a)
 const ahead=a.group==='energyPower'||a.id==='DK'
 const monthly=a.group==='energyMonthly'||a.group==='supply'
 const start=el?Math.min(now,a.points.at(-1)[0])-days*day:a.points.at(-1)[0]-days*day
 const points=a.points.filter(p=>p[0]>=start)
 const vals=points.map(p=>p[1])
 const z=score(a.points,now)
 const stale=a.cached||!t||now-t>(el?(ahead?(a.intervalMs||900000):7200000):monthly?110*day:5*day)
 const periods=monthly?[[365,'1 år'],[731,'2 år'],[1826,'5 år'],[3653,'10 år']]:el?[[1,'24 t'],[3,'3 d'],[7,'7 d']]:[[30,'1 md.'],[90,'3 md.'],[180,'6 md.'],[365,'1 år'],[731,'2 år']]
 const src=a.parts?a.parts.map(p=>link(p.url,p.id)).join(' og '):link(a.url,a.source)
 const notes=a.parts?'Forskellen beregnes kun for fælles tidspunkter.':a.group==='energyFutures'?'Forsinket lukkekurs. Kontraktskift kan give prisspring.':a.group==='energySpot'?'Offentliggjorte dagspriser med forsinkelse.':a.group==='vol'?'Kontrakter i den valgte futureserie pr. handelsdag.':monthly?'Månedlige observationer.':ahead?'Engrospris før afgifter og tariffer.':'Foreløbige kvartersgennemsnit.'
 const stat=(l,v)=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>'
 desk.innerHTML='<div class="enMarket"><section class="enChart"><div class="enLine"><h2>'+esc(a.name)+'</h2><button class="enCSV" id="enCSV" '+(!points.length?'disabled':'')+' title="Hent den viste periode som CSV">Hent CSV</button></div>'+
 '<div class="enValue"><b>'+fmt(value,d)+'</b><span>'+esc(a.unit)+'</span><strong class="'+tint(delta)+'">'+signed(delta,d)+(pct!==null&&!a.parts&&!el?' ('+signed(pct)+' %)':'')+'</strong></div>'+
 '<div class="enCaption">'+kind(a)+(ahead&&a.intervalMs?' · '+a.intervalMs/60000+' min.':'')+' · '+(t?(monthly?month(t):stamp(t,el)):'Mangler måling')+(stale?' · Tidligere måling':'')+' · Ændring fra forrige måling</div>'+
 '<div class="enRanges">'+periods.filter(([n],i)=>i===0||n===days||a.points[0][0]<a.points.at(-1)[0]-periods[i-1][0]*day).map(([n,label])=>'<button data-en-range="'+n+'" aria-pressed="'+(n===days)+'">'+label+'</button>').join('')+(ahead?'<small>+ offentliggjorte priser frem i tid</small>':'')+'</div>'+
 '<div id="enPlot"></div><div class="enStats">'+stat('Laveste',vals.length?fmt(Math.min(...vals),d):'–')+stat('Højeste',vals.length?fmt(Math.max(...vals),d):'–')+stat('Gennemsnit',fmt(vals.reduce((a,b)=>a+b,0)/vals.length,d))+stat('<button id="enZ">Z-score ⓘ</button>',signed(z))+'</div>'+
 '<div class="enCaption enOrigin">'+src+' · '+notes+'</div></section><aside class="enWatchlist"><div class="enLine"><h2>'+(el?'Danmark':'Olie og gas')+'</h2><small>Seneste tal</small></div>'+list.map(watch).join('')+'</aside></div>'
 exportData={a,points}
 if(points.length>1)clean=plot($('#enPlot'),points,{unit:a.unit,intraday:el,now,color:'#5ee4c4'})
 else $('#enPlot').innerHTML='<p class="enEmpty">For få observationer i perioden. Vælg et længere interval.</p>'
}
function block(title,content,action=''){
 return '<section class="enBlock"><div class="enLine"><h2>'+title+'</h2>'+action+'</div>'+content+'</section>'
}
function row(title,subtitle,value,note='',tone='',attr=''){
 return '<'+(attr?'button '+attr:'div')+' class="enRow"><span>'+esc(title)+'<small>'+esc(subtitle)+'</small></span><span>'+esc(value)+'<small class="'+tone+'">'+esc(note)+'</small></span></'+(attr?'button':'div')+'>'
}
const blank='<p class="enNote">Ingen gemte observationer endnu.</p>'
function storeRow(a){
 const eu=a.unit==='%',diff=a.value-a.previous
 return row(a.country||a.name.split(' · ').slice(1).join(' · '),stamp(a.date)+(a.cached?' · Tidligere gemt':''),fmt(a.value,eu?1:2)+' '+a.unit,signed(diff,eu?1:2)+(eu?' pp.':' '+a.unit),tint(diff),'data-en-map="'+esc(a.id)+'"')
}
function articles(full){
 const items=snapshot.world.news.items
 return block('Energinyt',items.slice(0,full?40:4).map(n=>'<a class="enArticle" href="'+esc(n.url)+'" target="_blank" rel="noopener noreferrer"><small>'+esc(n.source)+' · '+stamp(n.time,true)+'</small>'+esc(n.title)+'</a>').join('')||'<p class="enNote">Ingen energihistorier i det aktuelle nyhedsudvalg.</p>',full?'<a href="#marked/nyheder">Verdensnyheder</a>':'<a href="#energi/nyt">Se alle</a>')
}
function overview(){
 const w=snapshot.world
 const volumes=['CL','NG'].map(id=>all[id]).filter(Boolean).map(a=>{
  const {time,value,pct}=asOf(a,now)
  return row(a.name+' · '+a.id,stamp(time)+' · NYMEX',fmt(value,0)+' kontrakter',signed(pct)+' %',tint(pct),'data-en-pick="'+a.id+'"')
 }).join('')
 const stores=[w.euGas.items.find(a=>a.id==='gas-eu-eu'),w.gas.items.find(a=>a.id==='gas-us-48'),w.oil.items.find(a=>a.id==='oil-us')].filter(Boolean)
 const supply=['JapanLNG','EUGas','CoalAU','CoalZA','DubaiOil','SA','RIG'].map(k=>all[k]).filter(Boolean).map(a=>{const p=asOf(a,now);return row(a.name,month(p.time),fmt(p.value,decimals(a)),a.unit,'','data-en-pick="'+a.id+'"')}).join('')
 return '<div class="enColumns"><div>'+block('Handelsvolumen',(volumes||blank)+'<p class="enNote">Volumen gælder den valgte futureserie. Seneste tal kan være foreløbige, især ved kontraktskift.</p>')+block('Olie- og gaslagre',(stores.map(storeRow).join('')||blank)+'<p class="enNote">Ændring fra ugen før. Vælg et område for at se kilden på globussen.</p>','<a href="#energi/lagre">Se alle</a>')+'</div><div>'+articles(false)+(supply?block('Månedstal for energi',supply):'')+'</div></div>'
}
function power(){
 const stats=['DK1','DK2'].map(k=>all[k]).filter(Boolean).map(a=>{
  const list=a.points.filter(p=>p[0]>=now&&p[0]<now+day)
  const sorted=list.slice().sort((x,y)=>x[1]-y[1])
  const interval=(p,title)=>row(title,stamp(p[0],true)+' · '+(a.intervalMs||900000)/60000+' min.',fmt(p[1])+' DKK/MWh')
  return block(a.id+' · '+a.name,sorted.length?interval(sorted[0],'Laveste pris')+interval(sorted.at(-1),'Højeste pris')+'<p class="enNote">Blandt '+list.length+' offentliggjorte intervaller med start inden for 24 timer. Sidste starttid er '+stamp(list.at(-1)[0],true)+' dansk tid.</p>':'<p class="enNote">Afventer næste offentliggørelse.</p>')
 }).join('')
 return '<div class="enColumns">'+stats+'</div>'+block('Sådan læses elmarkedet','<p class="enNote">DK1 dækker Vestdanmark og DK2 Østdanmark. Forskellen DK2 − DK1 er positiv, når strømmen er dyrere øst for Storebælt. Dagens priser kan være negative. Alle klokkeslæt vises i dansk tid.</p><p class="enNote">Vind, sol og øvrig produktion vises som foreløbige kvartersgennemsnit i MW. Negativ nettoimport betyder eksport. Forbrug inkl. tab beregnes som produktion plus nettoimport. Energinet advarer om fejl i soltal om natten, som også kan påvirke de beregnede tal. '+link('https://api.energidataservice.dk/meta/dataset/ElectricityProdex5MinRealtime','Energinet · CC BY 4.0')+'</p>')
}
function stores(){
 const w=snapshot.world
 const options={euGas:'Gas · Europa',gas:'Gas · USA',oil:'Olie · USA'}
 const storageRows=w[storage].items
 const routes=w.passages.items.map(a=>{
  const diff=a.previous?(a.value/a.previous-1)*100:null
  return row(a.name,'Syv dage til '+stamp(a.date),fmt(a.value,0)+' passager',diff==null?'–':signed(diff,1)+' %',tint(diff),'data-en-map="'+esc(a.id)+'"')
 }).join('')
 return '<div class="enColumns">'+block('Lagerbeholdning','<div class="enFilters">'+Object.entries(options).map(([v,n])=>'<button data-storage="'+v+'" aria-pressed="'+(v===storage)+'">'+n+'</button>').join('')+'</div><p class="enNote">'+(storage==='euGas'?'KYOS · Fyldningsgrad og ugentlig ændring i procentpoint.':'EIA · Niveau og ugentlig ændring. Landstal og områder overlapper.')+'</p>'+(storageRows.map(storeRow).join('')||blank),'<a href="#marked/energi">På globussen</a>')+block('Vigtige skibspassager','<p class="enNote">IMF PortWatch · Alle skibstyper i begge retninger sammenlignet med ugen før. Tallene viser trafik, ikke mængden af olie eller LNG.</p>'+(routes||blank),'<a href="#marked/skibsruter">Se ruter</a>')+'</div>'
}
function reading(){
 const sources=[
 ['Naturgas og LNG','Flydende naturgas kan sejles mellem markeder. Følg terminaler, fragtruter og efterspørgsel sammen med gasprisen.','https://www.eia.gov/energyexplained/natural-gas/liquefied-natural-gas.php','EIA'],
 ['CO₂-kvoter','I EU ETS påvirker kvoteprisen omkostningen ved elproduktion fra fossile brændsler.','https://climate.ec.europa.eu/areas-action/carbon-markets/eu-emissions-trading-system-eu-ets_en','Europa-Kommissionen'],
 ['Kul','Sammenlign efterspørgsel, produktion og handel med kul på tværs af lande.','https://www.iea.org/energy-system/fossil-fuels/coal','IEA'],
 ['Atomkraft','Undersøg reaktorer, kapacitet og drift i IAEA’s internationale database.','https://pris-stats.iaea.org/','IAEA · PRIS'],
 ['Råolie og raffinering','Sammenlign råolie med benzin og diesel. Omregn priserne til samme volumen og valuta, før du beregner prisforskelle.','https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm','EIA']
 ]
 return '<div class="enColumns"><div>'+articles(true)+'</div><div>'+block('Handel og risiko','<p class="enNote">En spotpris måler fysisk handel. En futureskontrakt gælder levering eller afregning på et senere tidspunkt. Prisforskellen mellem Brent og WTI måler to råoliekvaliteter. Den viser ikke formen på futureskurven.</p><div class="enLinks">'+[['contango','Contango'],['backwardation','Backwardation'],['carry','Carry'],['futures-margin','Margin'],['basis-momentum','Basis-momentum'],['spread','Spread']].map(([id,n])=>'<a href="#viden/'+id+'">'+n+'</a>').join('')+'</div>','<a href="#viden">Videnscenter</a>')+block('Andre energimarkeder',sources.map(([name,desc,url,src])=>'<div class="enRead"><h3>'+name+'</h3><p class="enNote">'+desc+' '+link(url,src)+'</p></div>').join(''))+'</div></div>'
}
function render(){
 clean?.();clean=null;exportData=null
 if(root.hidden)return
 if(!snapshot){desk.innerHTML='<p class="enEmpty" role="status">'+(failed?'Energidata kunne ikke indlæses. Prøv Opdatér igen.':'Henter energidata…')+'</p>';lower.innerHTML='';return}
 now=Date.now();all=buildModel(snapshot)
 if(categories[section]){
  drawDesk()
  lower.innerHTML=section==='el'?power():overview()
 }else{
  desk.innerHTML=''
  lower.innerHTML=section==='lagre'?stores():reading()
 }
}
async function load(){
 const r=await fetch('./energy.json',{cache:'no-store',signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error()
 snapshot=await r.json();checked=Date.now();failed=false;render()
}
async function refresh(manual=false){
 if(root.hidden||busy||document.hidden)return
 busy=true;$('#enRefresh').disabled=true;$('#enSync').textContent='Henter…'
 try{
  await load()
  const due=Object.values(snapshot.groups).some(g=>g.due<=Date.now())
  const worldDue=Object.values(snapshot.world).some(g=>g.due<=Date.now())
  if(due||worldDue){
   const tasks=[...(due?['energy']:[]),...(worldDue?['world']:[])]
   const results=await Promise.allSettled(tasks.map(async path=>{
    const r=await fetch('/api/'+path,{method:'POST',headers:{'X-QuantAtlas':'refresh'},signal:AbortSignal.timeout(55000)})
    if(!r.ok)throw Error()
    await r.json()
   }))
   await load()
   if(results.some(r=>r.status==='rejected'))throw Error()
  }
  $('#enSync').textContent='Kontrolleret kl. '+time(checked)
  if(manual)toast('Senest gemte energidata indlæst')
 }catch{
  failed=true;$('#enSync').textContent=snapshot?'Viser gemte tal':'Ingen forbindelse';render()
  if(manual)toast('Kunne ikke opdatere alle energidata')
 }finally{busy=false;$('#enRefresh').disabled=false}
}
function csv(){
 if(!exportData)return
 const {a,points}=exportData
 const rows=['Tid_UTC;Værdi;Enhed;Serie',...points.map(([t,v])=>[new Date(t).toISOString(),String(v).replace('.',','),a.unit,a.id].join(';'))]
 const b=document.createElement('a')
 b.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}))
 b.download='QuantAtlas-'+a.id+'.csv';b.click();setTimeout(()=>URL.revokeObjectURL(b.href),2000)
}
root.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 const {enPick,enRange,storage:store,enMap}=b.dataset
 if(b.id==='enRefresh')return refresh(true)
 if(b.id==='enCSV')return csv()
 if(b.id==='enZ')return show('<h2 id="modalTitle">Afstand til gennemsnittet</h2><p>Z-scoren sammenligner seneste måling med gennemsnittet af de 20 foregående målinger, målt i standardafvigelser. Beregningen bruger kun tidspunkter frem til nu og ændres ikke af grafens valgte periode.</p><p>En værdi på +2 betyder to standardafvigelser over gennemsnittet. En streg betyder for få data eller ingen variation. Kontraktskift og sæsonudsving kan give store værdier.</p>')
 if(enMap){try{if(!await window.focusMapPoint(enMap))throw Error()}catch{toast('Punktet kunne ikke åbnes på globussen')}return}
 if(store){storage=store;render();$('[data-storage="'+store+'"]').focus({preventScroll:true});return}
 if(enPick){
  const fromBelow=lower.contains(b)
  chosen[section]=enPick
  if(section==='priser'&&range.priser>731)range.priser=90
  if(all[enPick].group==='vol')range.priser=30
  if(['supply','energyMonthly'].includes(all[enPick].group))range.priser=731
  render()
  if(fromBelow){window.scrollTo(0,0);$('#enCSV')?.focus({preventScroll:true})}
  else $('[data-en-pick="'+enPick+'"]')?.focus({preventScroll:true})
 }else if(enRange){
  range[section]=+enRange;render();$('[data-en-range="'+enRange+'"]')?.focus({preventScroll:true})
 }
})
window.switchEnergy=(on,sub)=>{
 if(!on){clean?.();clean=null;return}
 section=['el','lagre','nyt'].includes(sub)?sub:'priser'
 for(const a of root.querySelectorAll('.world-tabs a')){
  if(a.hash==='#energi'+(section==='priser'?'':'/'+section))a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 render()
 if(Date.now()-checked>60000)refresh()
}
function tick(){
 if(root.hidden||document.hidden||busy)return
 if(Date.now()-checked>300000)refresh()
 else if(section==='el'&&Math.floor(now/900000)!==Math.floor(Date.now()/900000))render()
}
document.addEventListener('visibilitychange',tick);setInterval(tick,30000)
if(location.hash.split('/')[0]==='#energi')window.switchEnergy(true,location.hash.split('/')[1])
