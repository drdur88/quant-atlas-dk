import {retrievalState,retrievalText,displayedIntervalCoverage,deliveryCoverage,energyCsvRows} from './energy-presentation.mjs?v=743'
import {saveCsv} from './free-data-export.mjs?v=751'
import {publicSourceURL,energySourceURL} from './public-source-link.mjs?v=748'
import {reviewedLegacyNews} from './legacy-news-rights.mjs'
import {plot} from './energy-plot.mjs?v=2'
import {day,buildModel,score,asOf,alignSeries} from './energy-model.mjs?v=743'
const $=s=>document.querySelector(s),root=$('#energy'),desk=$('#enDesk'),lower=$('#enLower')
const fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('da-DK',{maximumFractionDigits:d,minimumFractionDigits:d}):'–'
const signed=(n,d=2)=>Number.isFinite(n)?(n>0?'+':'')+fmt(n,d):'–'
const stamp=(t,intra=false)=>new Date(t).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short',year:'numeric',...(intra?{hour:'2-digit',minute:'2-digit'}:{})})
const time=t=>new Date(t).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Copenhagen'})
const month=t=>new Date(t).toLocaleDateString('da-DK',{timeZone:'UTC',month:'short',year:'numeric'})
const webURL=url=>{const safe=publicSourceURL(url);return safe?esc(safe):null}
const link=(url,title)=>webURL(url)?'<a target="_blank" rel="noopener noreferrer" href="'+webURL(url)+'">'+esc(title)+'</a>':esc(title)
const dataLink=(series,title)=>{const safe=energySourceURL(series);return safe?link(safe,title):esc(title)+' (kildelink ikke valideret)'}
const tint=v=>v>0?'up':v<0?'down':''
const names={WTI:'WTI',Brent:'Brent',BW:'Brent − WTI',HH:'Henry Hub',TTF:'TTF-gas',RB:'RBOB-benzin',HO:'NY Harbor ULSD',DK1:'DK1 · Vest',DK2:'DK2 · Øst',DK:'DK2 − DK1',production:'Produktion',consumption:'Forbrug inkl. tab',netImport:'Nettoimport',wind:'Vind',solar:'Sol',CL:'WTI · volumen',NG:'Gas · volumen',SA:'Saudi-Arabien',RIG:'Borerigge',JapanLNG:'LNG · Japan',EUGas:'Naturgas · Europa',CoalAU:'Kul · Australien',CoalZA:'Kul · Sydafrika',DubaiOil:'Råolie · Dubai'}
const kind=a=>a.parts?'Prisforskel':({vol:'Futuresvolumen',energySpot:'Spotpris',energyFutures:'Futures',energyPower:'Day-ahead',energyGrid:'Danmark',supply:'Udbud',energyMonthly:'Månedsgennemsnit'})[a.group]
const decimals=a=>a.group==='vol'||a.group==='supply'?0:['HO','RB'].includes(a.id)?4:2
const categories={priser:['Brent','WTI','BW','HH','TTF','RB','HO'],el:['DK1','DK2','DK','wind','solar','production','consumption','netImport']}
const monthlyIds=['JapanLNG','EUGas','CoalAU','CoalZA','DubaiOil','SA','RIG']
const volumeIds=['CL','NG']
const panels={priser:[...categories.priser,...volumeIds,...monthlyIds],el:categories.el}
const defaultRange=id=>categories.el.includes(id)?1:monthlyIds.includes(id)?731:volumeIds.includes(id)?30:90
const periodsFor=id=>monthlyIds.includes(id)?[[365,'1 år'],[731,'2 år'],[1826,'5 år'],[3653,'10 år']]:
 categories.el.includes(id)?[[1,'24 t'],[3,'3 d'],[7,'7 d']]:[[30,'1 md.'],[90,'3 md.'],[180,'6 md.'],[365,'1 år'],[731,'2 år']]
const areaNames={euGas:'Gas · Europa',gas:'Gas · USA',oil:'Olie · USA'}
window.energyIndex=Object.entries(panels).flatMap(([tab,ids])=>ids.map(id=>({
 name:names[id],path:'energi/'+tab+'/'+id,icon:'bolt',kind:'Energi',
 tags:id+' '+(tab==='el'?'Energinet elpris elproduktion strøm Danmark':'råvarer energipris')+
 (['Brent','WTI','BW','CL'].includes(id)?' olie råolie EIA':'')+
 (['TTF','HH','NG'].includes(id)?' naturgas':'')
})))
let section='priser',selected='Brent',days=90,compare='',storage='euGas',snapshot,all={},busy=false,clean,now=Date.now(),exportData,failed=false,checked=0

function readView(){
 const [,,id,period,other]=location.hash.split('/')
 if(section==='lagre')storage=Object.hasOwn(areaNames,id)?id:'euGas'
 if(!panels[section])return
 selected=panels[section].includes(id)?id:panels[section][0]
 days=periodsFor(selected).some(([n])=>n===+period)?+period:defaultRange(selected)
 compare=panels[section].includes(other)&&other!==selected?other:''
}
function updateView(focus,scroll=false){
 const suffix=section==='lagre'?storage:selected+'/'+days+(compare?'/'+compare:'')
 const hash='#energi/'+section+'/'+suffix
 if(hash!==location.hash)history.pushState(null,'',hash)
 render()
 $(focus)?.focus({preventScroll:true})
 if(scroll)window.scrollTo(0,0)
}

function related(a){
 const source=section==='el'?[23,'Energi Data Service']:a.id==='SA'?[72,'JODI Oil']:a.id==='RIG'?[73,'Worldwide Rig Count']:
  a.group==='energyMonthly'?[74,'Pink Sheet']:a.group==='energySpot'||a.id==='BW'?[11,'EIA Open Data']:null
 const paths=section==='el'?[['samlinger/5','Elpriser og vejr']]:
  [['marked/energi','Energilagre på kortet'],a.group==='vol'?['marked/raavarer','Råvarehandel']:a.group==='energyFutures'?['viden/contango','Forstå contango']:['samlinger/8','Fragt og råvarer']]
 if(source)paths.unshift(['katalog/kilde/'+source[0],source[1]+' i kataloget'])
 return '<div class="enNext">'+paths.map(([url,title])=>'<a href="#'+url+'">'+title+' <span aria-hidden="true">→</span></a>').join('')+'</div>'
}

function seriesControls(a,options,peer){
 function option(v,active){
  const title=['DK1','DK2','CL','NG'].includes(v.id)?names[v.id]:v.name
  return '<option value="'+esc(v.id)+'"'+(v===active?' selected':'')+'>'+esc(title)+'</option>'
 }
 const primary=panels[section].map(id=>all[id]).filter(Boolean)
 return '<div class="enSelectors"><label><span>Dataserie</span><select id="enSeries">'+primary.map(v=>option(v,a)).join('')+'</select></label>'+
  (options.length?'<label class="enPeer"><span>Sammenlign med</span><select id="enCompare"><option value="">Ingen</option>'+options.map(v=>option(v,peer)).join('')+'</select></label>':'')+
  '<button class="enCSV" id="enCSV" title="Hent den viste periode som CSV">Hent CSV</button></div>'
}
function spark(points,color){
 if(points.length<2)return ''
 const v=points.map(p=>p[1]),min=Math.min(...v),max=Math.max(...v)
 return '<svg class="enSpark" viewBox="0 0 82 30" aria-hidden="true"><polyline fill="none" stroke="'+color+'" stroke-width="1.7" stroke-linejoin="round" points="'+v.map((n,i)=>(1+i*80/(v.length-1)).toFixed(1)+','+(max===min?15:27-24*(n-min)/(max-min)).toFixed(1)).join(' ')+'"/></svg>'
}
function watch(a){
 const {value,pct,delta,time:t}=asOf(a,now),d=decimals(a)
 const metric=section==='el'||a.parts||pct===null?delta:pct
 const cached=a.cached||!t||(section==='el'?now-t>(a.group==='energyPower'||a.id==='DK'?(a.intervalMs||900000):7200000):now-t>5*day)
 return '<button class="enWatch" data-en-pick="'+esc(a.id)+'" aria-pressed="'+(selected===a.id)+'"><span>'+esc(names[a.id]||a.name)+'<small>'+esc(a.unit)+(t?' · '+new Date(t).toLocaleDateString('da-DK',{timeZone:'Europe/Copenhagen',day:'numeric',month:'short'}):'')+(cached?' · tidligere måling':'')+'</small></span>'+spark(a.points.filter(p=>p[0]<=now).slice(-50),metric<0?'#ffa794':'#5ee4c4')+'<span>'+fmt(value,d)+'<small class="'+tint(metric)+'">'+signed(metric,d===4?3:2)+(section!=='el'&&!a.parts&&pct!=null?' %':'')+'</small></span></button>'
}
function drawDesk(){
 const el=section==='el'
 const list=categories[section].map(k=>all[k]).filter(Boolean)
 const a=all[selected]||panels[section].map(k=>all[k]).find(Boolean)
 if(!a){desk.innerHTML='<p class="enEmpty">Der er endnu ingen gemte '+(el?'eldata':'priser')+'. Prøv Opdatér igen senere.</p>';return}
 let warning=''
 if(a.id!==selected){
  warning=esc(names[selected])+' mangler data. Viser '+esc(a.name)+' i stedet.'
  selected=a.id;days=defaultRange(a.id);compare=''
 }
 const {time:t,value,delta,pct}=asOf(a,now),d=decimals(a)
 const ahead=a.group==='energyPower'||a.id==='DK'
 const monthly=a.group==='energyMonthly'||a.group==='supply'
 const start=el?Math.min(now,a.points.at(-1)[0])-days*day:a.points.at(-1)[0]-days*day
 const points=a.points.filter(p=>p[0]>=start)
 const matches=new Map()
 for(const id of panels[section]){
  const aligned=alignSeries(a,points,all[id])
  if(aligned)matches.set(id,aligned)
 }
 const candidates=Array.from(matches.keys(),id=>all[id])
 const peer=matches.has(compare)?all[compare]:null
 if(compare&&!peer){
  warning='Serierne kan ikke sammenlignes i den valgte periode. Vælg serier med samme enhed og måletidspunkter.'
  compare=''
 }
 const rows=matches.get(compare)||points
 const vals=points.map(p=>p[1])
 const covered=displayedIntervalCoverage(points,a.intervalMs)
 const rangeNote=points.length?points.length+' viste måletidspunkter'+(covered?' · '+covered.available+' af '+covered.expected+' intervaller mellem første og sidste viste starttid'+(covered.missing?' · '+covered.missing+' mangler (ikke udfyldt)':''):'')+(a.group==='energyPower'||a.id==='DK'?' · omfatter offentliggjorte leveringspriser, også fremtidige hvis tilgængelige.':'.'):'Ingen observationer i det viste interval.'
 const z=score(a.points,now)
 const stale=a.cached||!t||now-t>(el?(ahead?(a.intervalMs||900000):7200000):monthly?110*day:5*day)
 const periods=periodsFor(a.id)
 const src=a.parts?a.parts.map(p=>dataLink(p,p.id)).join(' og '):dataLink(a,a.source)
 const notes=a.parts?'Forskellen beregnes kun for fælles tidspunkter.':a.group==='energyFutures'?'Forsinket lukkekurs. Kontraktskift kan give prisspring.':a.group==='energySpot'?'Offentliggjorte dagspriser med forsinkelse.':a.group==='vol'?'Kontrakter i den valgte futureserie pr. handelsdag.':monthly?'Månedlige observationer.':ahead?'Engrospris før afgifter og tariffer.':'Foreløbige kvartersgennemsnit.'
 const stat=(l,v)=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>'
 desk.innerHTML='<div class="enMarket"><section class="enChart" aria-label="'+esc(a.name)+'">'+seriesControls(a,candidates,peer)+
 (warning?'<p role="status" class="enWarning">'+warning+'</p>':'')+
 '<div class="enValue" role="status"><b>'+fmt(value,d)+'</b><span>'+esc(a.unit)+'</span><strong class="'+tint(delta)+'">'+signed(delta,d)+(pct!=null&&!a.parts&&!el?' ('+signed(pct)+' %)':'')+'</strong></div>'+
 '<div class="enCaption">'+kind(a)+(ahead&&a.intervalMs?' · '+a.intervalMs/60000+' min.':'')+' · '+(t?(monthly?month(t):stamp(t,el)):'Mangler måling')+(stale?' · Tidligere måling':'')+' · Ændring fra forrige måling</div>'+
 '<div class="enRanges">'+periods.filter(([n],i)=>i===0||n===days||a.points[0][0]<a.points.at(-1)[0]-periods[i-1][0]*day).map(([n,label])=>'<button data-en-range="'+n+'" aria-pressed="'+(n===days)+'">'+label+'</button>').join('')+(ahead?'<small>+ offentliggjorte priser frem i tid</small>':'')+'</div>'+
 '<div id="enPlot"></div>'+
 (peer?'<div class="enCaption enMatch">'+dataLink(peer,names[peer.id])+' · '+rows.filter(row=>row[2]!=null).length+' af '+rows.length+' tidspunkter matcher. Nøgletal gælder '+esc(names[a.id])+'.</div>':'')+
 '<div class="enCaption" id="enCoverage">'+esc(rangeNote)+'</div>'+
 '<div class="enStats">'+stat('Laveste af viste',vals.length?fmt(Math.min(...vals),d):'–')+stat('Højeste af viste',vals.length?fmt(Math.max(...vals),d):'–')+stat('Gennemsnit af viste',fmt(vals.reduce((a,b)=>a+b,0)/vals.length,d))+stat('<button id="enZ">Z-score ⓘ</button>',signed(z))+'</div>'+
 '<div class="enCaption enOrigin">'+src+' · '+notes+'</div><p class="enCaption" id="enRetrieval">'+esc(retrievalText(a.retrieval,t=>stamp(t,true)))+(stale?' En vist Z-score er historisk ved den seneste gemte måling.':'')+'</p>'+related(a)+'</section><aside class="enWatchlist"><div class="enLine"><h2>'+(el?'Danmark':'Olie og gas')+'</h2><small>Seneste tal</small></div>'+(list.map(watch).join('')||'<p class="enCaption">Ingen aktuelle målinger.</p>')+'</aside></div>'
 exportData={a,points:rows,peer,snapshotAt:snapshot.now,viewAt:now}
 if(points.length>1)clean=plot($('#enPlot'),rows,{unit:a.unit,intraday:el,now,color:'#5ee4c4',labelA:names[a.id],labelB:peer&&names[peer.id]})
 else $('#enPlot').innerHTML='<p class="enEmpty">For få observationer i perioden. Vælg et længere interval.</p>'
}
function block(title,content,action=''){
 return '<section class="enBlock"><div class="enLine"><h2>'+esc(title)+'</h2>'+action+'</div>'+content+'</section>'
}
function row(title,subtitle,value,note='',tone='',attr=''){
 return '<'+(attr?'button '+attr:'div')+' class="enRow"><span>'+esc(title)+'<small>'+esc(subtitle)+'</small></span><span>'+esc(value)+'<small class="'+tone+'">'+esc(note)+'</small></span></'+(attr?'button':'div')+'>'
}
const blank='<p class="enNote">Ingen gemte observationer endnu.</p>'
function storeRow(a,group,includeRetrieval=false){
 const eu=a.unit==='%',diff=Number.isFinite(a.previous)?a.value-a.previous:null
 const state=retrievalState(group,a.cached)
 return row(a.country||a.name.split(' · ').slice(1).join(' · '),stamp(a.date)+(state.state==='tidligere_gemt'||state.state==='seneste_forsoeg_uden_valideret_nyt_udtraek'?' · Tidligere gemt':'')+(includeRetrieval?' · '+retrievalText(state,t=>stamp(t,true)):''),fmt(a.value,eu?1:2)+' '+a.unit,signed(diff,eu?1:2)+(eu?' pp.':' '+a.unit),tint(diff),'data-en-map="'+esc(a.id)+'"')
}
function articles(full){
 const items=reviewedLegacyNews(snapshot.world.news).items.filter(n=>webURL(n.url))
 return block('Energinyt · EIA','<p class="enNote">Kun EIA-overskrifter med gennemgåede genbrugsvilkår; øvrige tidligere kilder er sat på pause.</p>'+(items.slice(0,full?40:4).map(n=>'<a class="enArticle" href="'+webURL(n.url)+'" target="_blank" rel="noopener noreferrer"><small>'+esc(n.source)+' · '+stamp(n.time,true)+'</small>'+esc(n.title)+'</a>').join('')||'<p class="enNote">Ingen validerede EIA-overskrifter i udtrækket.</p>'),full?'<a href="#marked/nyheder">Verdensnyheder</a>':'<a href="#energi/nyt">Se alle</a>')
}
function overview(){
 const w=snapshot.world
 const volumes=volumeIds.map(id=>all[id]).filter(Boolean).map(a=>{
  const {time,value,pct}=asOf(a,now)
  return row(a.name+' · '+a.id,stamp(time)+' · NYMEX',fmt(value,0)+' kontrakter',signed(pct)+' %',tint(pct),'data-en-pick="'+esc(a.id)+'"')
 }).join('')
 const stores=[['euGas','gas-eu-eu'],['gas','gas-us-48'],['oil','oil-us']].map(([group,id])=>({group,a:w[group].items.find(a=>a.id===id)})).filter(({a})=>a)
 const supply=monthlyIds.map(k=>all[k]).filter(Boolean).map(a=>{const p=asOf(a,now);return row(a.name,month(p.time),fmt(p.value,decimals(a)),a.unit,'','data-en-pick="'+esc(a.id)+'"')}).join('')
 return '<div class="enColumns"><div>'+block('Handelsvolumen',(volumes||blank)+'<p class="enNote">Volumen gælder den valgte futureserie. Seneste tal kan være foreløbige, især ved kontraktskift.</p>')+block('Olie- og gaslagre',(stores.map(({a,group})=>storeRow(a,w[group],true)).join('')||blank)+'<p class="enNote">Ændring fra ugen før. Vælg et område for at se kilden på globussen.</p>','<a href="#energi/lagre">Se alle</a>')+'</div><div>'+articles(false)+(supply?block('Månedstal for energi',supply):'')+'</div></div>'
}
function power(){
 const stats=['DK1','DK2'].map(k=>all[k]).filter(Boolean).map(a=>{
  const list=a.points.filter(p=>p[0]>=now&&p[0]<now+day)
  const sorted=list.slice().sort((x,y)=>x[1]-y[1])
  const coverage=deliveryCoverage(list,now,a.intervalMs)
  const detail=coverage?coverage.available+' af '+coverage.expected+' forventede intervalstarter i de næste 24 timer · '+coverage.missing+' uden gemt pris.':list.length+' gemte priser i de næste 24 timer; intervalfrekvens ikke dokumenteret.'
  const note='<p class="enNote">'+detail+' '+esc(retrievalText(a.retrieval,t=>stamp(t,true)))+'</p>'
  const interval=(p,title)=>row(title,stamp(p[0],true)+(a.intervalMs?' · '+a.intervalMs/60000+' min.':' · ukendt interval'),fmt(p[1])+' DKK/MWh')
  return block(a.id+' · '+a.name,(sorted.length?interval(sorted[0],'Laveste af tilgængelige priser')+interval(sorted.at(-1),'Højeste af tilgængelige priser')+'<p class="enNote">Sidste gemte leveringstid starter '+stamp(list.at(-1)[0],true)+' dansk tid.</p>':'<p class="enNote">Ingen gemt pris for næste 24 timer. Udtrækket kan være forældet.</p>')+note)
 }).join('')
 return '<div class="enColumns">'+stats+'</div>'+block('Sådan læses elmarkedet','<p class="enNote">DK1 dækker Vestdanmark og DK2 Østdanmark. Forskellen DK2 − DK1 er positiv, når strømmen er dyrere øst for Storebælt. Dagens priser kan være negative. Alle klokkeslæt vises i dansk tid.</p><p class="enNote">Vind, sol og øvrig produktion vises som foreløbige kvartersgennemsnit i MW. Negativ nettoimport betyder eksport. Forbrug inkl. tab beregnes som produktion plus nettoimport. Energinet advarer om fejl i soltal om natten, som også kan påvirke de beregnede tal. '+link('https://api.energidataservice.dk/meta/dataset/ElectricityProdex5MinRealtime','Energinet · CC BY 4.0')+'</p>')
}
function stores(){
 const w=snapshot.world
 const options=areaNames
 const storageRows=w[storage].items
 const routes=w.passages.items.map(a=>{
  const diff=a.previous?(a.value/a.previous-1)*100:null
  return row(a.name,'Syv dage til '+stamp(a.date),fmt(a.value,0)+' passager',diff==null?'–':signed(diff,1)+' %',tint(diff),'data-en-map="'+esc(a.id)+'"')
 }).join('')
 return '<div class="enColumns">'+block('Lagerbeholdning','<div class="enFilters">'+Object.entries(options).map(([v,n])=>'<button data-storage="'+v+'" aria-pressed="'+(v===storage)+'">'+n+'</button>').join('')+'</div><p class="enNote">'+(storage==='euGas'?'KYOS · Fyldningsgrad og ugentlig ændring i procentpoint.':'EIA · Niveau og ugentlig ændring. Landstal og områder overlapper.')+'</p><p class="enNote" id="enStorageStatus">'+esc(retrievalText(retrievalState(w[storage]),t=>stamp(t,true)))+'</p>'+(storageRows.map(a=>storeRow(a,w[storage])).join('')||blank),'<a href="#marked/energi">På globussen</a>')+block('Vigtige skibspassager','<p class="enNote">IMF PortWatch · Alle skibstyper i begge retninger sammenlignet med ugen før. Tallene viser trafik, ikke mængden af olie eller LNG.</p><p class="enNote">'+esc(retrievalText(retrievalState(w.passages),t=>stamp(t,true)))+'</p>'+(routes||blank),'<a href="#marked/skibsruter">Se ruter</a>')+'</div>'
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
 now=Date.now()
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
 const next=await r.json()
 const model=buildModel(next)
 if(['news','gas','euGas','oil','passages'].some(k=>!Array.isArray(next.world[k]?.items)))throw Error('Ufuldstændigt energiudtræk')
 snapshot=next;all=model;checked=Date.now();failed=false;render()
}
async function refresh(manual=false){
 if(root.hidden||busy||document.hidden)return
 busy=true;$('#enRefresh').disabled=true;$('#enSync').textContent='Henter…'
 try{
  await load()
  const published=Number(snapshot.now)||Number(document.querySelector('meta[name=atlas-snapshot]').content)
  $('#enSync').textContent=published?'Dataudtræk · '+stamp(published,true)+' DK':'Gemte målinger'
  if(manual)toast('Senest publicerede energidata indlæst')
 }catch{
  failed=true;$('#enSync').textContent=snapshot?'Viser gemte tal':'Ingen forbindelse';render()
  if(manual)toast('Kunne ikke opdatere alle energidata')
 }finally{busy=false;$('#enRefresh').disabled=false}
}
function csv(){
 if(!exportData)return
 const {a,peer}=exportData
 saveCsv('QuantAtlas-'+a.id+(peer?'-'+peer.id:'')+'.csv',energyCsvRows(exportData))
}
function chooseSeries(id,focus,scroll){
 if(id===selected&&!scroll)return
 if(!periodsFor(id).some(([n])=>n===days)||volumeIds.includes(id))days=defaultRange(id)
 if(compare===id)compare=selected
 else if(compare&&!alignSeries(all[id],all[id].points,all[compare]))compare=''
 selected=id
 updateView(focus,scroll)
}
root.addEventListener('change',e=>{
 const {id,value}=e.target
 if(id==='enSeries')chooseSeries(value,'#enSeries',false)
 if(id==='enCompare'){compare=value;updateView('#enCompare')}
})
root.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 const {enPick,enRange,storage:store,enMap}=b.dataset
 if(b.id==='enRefresh')return refresh(true)
 if(b.id==='enCSV')return csv()
 if(b.id==='enZ')return show('<h2 id="modalTitle">Afstand til gennemsnittet</h2><p>Z-scoren sammenligner seneste måling med gennemsnittet af de 20 foregående målinger, målt i stikprøvens standardafvigelser (divisor 19). Beregningen bruger kun tidspunkter frem til nu og ændres ikke af grafens valgte periode.</p><p>En værdi på +2 betyder to standardafvigelser over gennemsnittet. En streg betyder for få data eller ingen variation. Kontraktskift og sæsonudsving kan give store værdier.</p><a class="sourceJump" href="#viden/z-score">Se regneeksempel i Videnscenteret →</a>')
 if(enMap){try{if(!await window.focusMapPoint(enMap))throw Error()}catch{toast('Punktet kunne ikke åbnes på globussen')}return}
 if(store){storage=store;updateView('[data-storage="'+store+'"]');return}
 if(enPick){
  const scroll=lower.contains(b)||matchMedia('(max-width:800px)').matches
  chooseSeries(enPick,scroll?'#enSeries':'[data-en-pick="'+enPick+'"]',scroll)
 }else if(enRange){
  days=+enRange;updateView('[data-en-range="'+enRange+'"]')
 }
})
window.switchEnergy=(on,sub)=>{
 if(!on){clean?.();clean=null;return}
 section=['el','lagre','nyt'].includes(sub)?sub:'priser'
 readView()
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
