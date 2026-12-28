const streams=[
 [15,'BTC/USD','Coinbase','#f19a25','₿','wss://ws-feed.exchange.coinbase.com',{type:'subscribe',product_ids:['BTC-USD'],channels:['ticker']},o=>o.type==='ticker'&&o.product_id==='BTC-USD'?[o.price,Date.parse(o.time)]:null],
 [92,'ETH/USD','Kraken','#647de4','Ξ','wss://ws.kraken.com/v2',{method:'subscribe',params:{channel:'trade',symbol:['ETH/USD'],snapshot:false}},o=>o.channel==='trade'&&o.data?.at(-1)?.symbol==='ETH/USD'?[o.data.at(-1).price,Date.parse(o.data.at(-1).timestamp)]:null],
 [93,'SOL/USDT','Binance','#191831','≋','wss://stream.binance.com:9443/ws/solusdt@trade',null,o=>o.e==='trade'&&o.s==='SOLUSDT'?[o.p,o.T]:null],
 [94,'BTC-PERP','Deribit','#038b7e','₿','wss://www.deribit.com/ws/api/v2',{jsonrpc:'2.0',id:1,method:'public/subscribe',params:{channels:['trades.BTC-PERPETUAL.100ms']}},o=>o.params?.data?.at(-1)?.instrument_name==='BTC-PERPETUAL'?[o.params.data.at(-1).price,o.params.data.at(-1).timestamp]:null]
];
let feedRows=[],lastRead=0,inFlight=false,marketActive=false,mode='all',selection=null,detailPending=null,failed=false;
const sockets=new Map(),pricesNow={},seriesLive={},reconnect={},lastDraw={},nodeMap=new Map();
const numberFmt=(value,precision=3)=>Number.isFinite(value)?value.toLocaleString('da-DK',{maximumFractionDigits:precision,minimumFractionDigits:precision===2?2:0}):'–';
const when=(t,time=false)=>t?new Date(t).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',day:'2-digit',month:'short',year:'numeric',...(time?{hour:'2-digit',minute:'2-digit'}:{})}):'–';
const dkTime=t=>new Date(t).toLocaleTimeString('da-DK',{timeZone:'Europe/Copenhagen',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const refTime=t=>new Date(t).toLocaleDateString('da-DK',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'});
const observation=(s,t)=>s.kind==='close'||s.id===23||s.id===70||t%86400000!==0?when(t,true):refTime(t);
const feedBy=id=>feedRows.find(f=>f.id===id);
const statuses={empty:'Afventer',flat:'Ingen variation',short:'Kort historik',gap:'Hul i tidsserie',stale:'Forældet',error:'Hentefejl',normal:'Normalt niveau',high:'Højt niveau',low:'Lavt niveau',reference:'Reference'};
const panelFilters=[
 ['all','Alle',()=>true],
 ['data','Aktuelle',s=>s.status==='ok'],
 ['signals','Udsving',s=>s.status==='ok'&&['high','low'].includes(s.insight.state)],
 ['saved','Gemte',s=>saved.has(data[s.id][0])],
 ['access','Adgang',s=>['manual','key'].includes(s.status)],
 ['issues','Datafejl',s=>['error','stale'].includes(s.status)]
];
const signalPrefKey='qa-signal-view-v1';
function saveSignalView(){
 try{sessionStorage.setItem(signalPrefKey,JSON.stringify({mode,category:$('#mcat').value,query:$('#mq').value,order:$('#signalOrder').value}))}catch{}
}
function resetSignalView(){
 mode='all';$('#mcat').value=$('#mq').value='';$('#signalOrder').value='default';
 saveSignalView();marketPaint();$('#mq').focus({preventScroll:true})
}
function signalScope(){
 const category=$('#mcat').value,term=$('#mq').value.trim();
 return feedRows.filter(s=>{
  const d=data[s.id];
  return (!category||d[2]===category)&&(!term||match([d[0],d[1],s.label||'',s.unit||'',d[2],d[3],...d[10]].join(' '),term))
 })
}
function signalAge(s){
 if(!s.success)return '';
 const age=Math.max(0,Date.now()-s.success),minutes=Math.floor(age/60000);
 const elapsed=minutes===0?'lige nu':minutes<60?'for '+minutes+' min. siden':minutes<1440?'for '+Math.floor(minutes/60)+' t. siden':when(s.success);
 return 'Hentet '+elapsed
}
function signalSaveButton(id){
 const on=saved.has(data[id][0]);
 return '<button class="outlined '+(on?'saved':'')+'" id="saveDetail" aria-pressed="'+on+'" data-save="'+id+'" title="'+(on?'Fjern fra gemte':'Gem kilde')+'">'+ic('bookmark')+(on?'Gemt':'Gem')+'</button>'
}
function chart(pts,axes=false){
 if(pts.length<2)return axes?'<p>Der skal være mindst to målinger for at tegne en kurve.</p>':'';
 let vs=pts.map(p=>p[1]),min=Math.min(...vs),max=Math.max(...vs),range=max-min||Math.max(.01,Math.abs(max)*.001),color=vs.at(-1)>=vs[0]?'#0b9983':'#d05b70';
 const w=axes?456:112,h=axes?160:36,x0=axes?96:1,y0=axes?13:3;
 const x=i=>x0+(w-x0-3)*i/(pts.length-1),y=v=>y0+((max+min)/2-v)/range*(h-2*y0)+(h-2*y0)/2;
 let path=vs.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
 const labels=axes?(min===max?[min]:[max,(min+max)/2,min]).map(v=>'<line x1="'+x0+'" y1="'+y(v)+'" x2="'+w+'" y2="'+y(v)+'" stroke="#e5ebf0"/><text x="1" y="'+(y(v)+4)+'" font-size="12" fill="#617184">'+numberFmt(v)+'</text>').join(''):'';
 return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="'+(axes?'xMidYMid meet':'none')+'" class="chart" aria-hidden="true">'+labels+'<path d="'+path+' L'+x(vs.length-1)+' '+(h-1)+' L'+x0+' '+(h-1)+'Z" fill="'+color+'" opacity=".07"/><path d="'+path+'" stroke="'+color+'" stroke-width="'+(axes?2:1.7)+'" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'
}
function tradeScore(id){
 const pts=seriesLive[id]||[],n=pts.length;
 if(!n||Date.now()-pts.at(-1)[0]>=45000)return null;
 if(n<21)return 'Opbygger signal · '+n+'/21';
 let previous=pts.slice(-21,-1),avg=previous.reduce((sum,p)=>sum+p[1],0)/20;
 let sd=Math.sqrt(previous.reduce((sum,p)=>sum+(p[1]-avg)**2,0)/19);
 if(sd<=1e-10)return 'Ingen variation';
 let z=(pts.at(-1)[1]-avg)/sd;
 return 'Handels-z '+numberFmt(z,2)+(Math.abs(z)>=2?' · Udsving':'')
}
function paintQuote(spec){
 let [id,symbol,exchange,color,mark]=spec,b=nodeMap.get(id),r=feedBy(id),live=pricesNow[id],ok=!!live&&Date.now()-live[0]<45000,fallback=r?.points.at(-1);
 const p=ok?live:fallback,tag=ok?'Live':fallback?'Timeluk':'Afventer';
 const stamp=ok?'Kl. '+dkTime(live[0])+' DK':fallback?('Luk '+when(fallback[0],true)):r?.status==='error'?'Ingen kurs':'Afventer kurs';
 const plot=ok?seriesLive[id]||[]:r?.points.slice(-36)||[];
 const html='<span class="liveTop"><strong><span class="coin" style="--coin:'+color+'">'+mark+'</span>'+symbol+'</strong><span class="liveFlag '+(ok?'ok':'')+'">'+tag+'</span></span><span class="priceLine">'+(p?numberFmt(p[1],2):'–')+chart(plot)+'</span><span class="mFoot"><span>'+exchange+(ok?' · handel':'')+'</span><span>'+stamp+'</span></span><span class="liveScore">'+(ok?tradeScore(id)||'Afventer handel':fallback?'Historisk timelukning':'Afventer børsdata')+'</span>';
 if(b.innerHTML!==html)b.innerHTML=html;
 b.title=ok?'Seneste handel på '+exchange+'. Åbn historiske timelukninger.':'Seneste tilgængelige timelukning på '+exchange;
 b.dataset.priceMode=ok?'live':fallback?'close':'waiting';
}
function openStream(s){
 const [id,,,,,url,sub,parse]=s;
 if(!marketActive||document.hidden||sockets.has(id))return;
 let ws;try{ws=new WebSocket(url)}catch{return}
 sockets.set(id,ws);
 ws.onopen=()=>{if(sub)ws.send(JSON.stringify(sub))};
 ws.onmessage=e=>{try{
  let pair=parse(JSON.parse(e.data));if(!pair)return;
  let [value,t]=pair,now=Date.now();value=Number(value);
  if(!Number.isFinite(value)||value<=0||!Number.isFinite(t)||t>now+5000||now-t>45000||t<(pricesNow[id]?.[0]||0))return;
  pricesNow[id]=[t,value];reconnect[id]=0;let trace=seriesLive[id]??=[];
  if(trace.length&&t-trace.at(-1)[0]>45000)trace.length=0;
  if(!trace.length||t-trace.at(-1)[0]>=1000)trace.push([t,value]);if(trace.length>75)trace.shift();
  if(now-(lastDraw[id]||0)>850){paintQuote(s);lastDraw[id]=now}
 }catch{}};
 ws.onclose=()=>{if(sockets.get(id)!==ws)return;sockets.delete(id);if(marketActive&&!document.hidden){reconnect[id]=Math.min(90,(reconnect[id]||2)*2);setTimeout(()=>openStream(s),reconnect[id]*1000)}};
 ws.onerror=()=>ws.close()
}
function closeStreams(){for(let ws of sockets.values())ws.close();sockets.clear()}
function flag(r){
 let key=({key:'Kræver adgang',manual:'Manuel kilde',pending:'Afventer',error:'Hentefejl',stale:'Forældet'})[r.status]||statuses[r.insight.state]||'Afventer';
 let cls=['error','stale'].includes(r.status)?'warn':['low','high'].includes(r.insight.state)?r.insight.state:'';
 return '<span class="flag '+cls+'">'+key+'</span>'
}
function currentRows(scope=signalScope()){
 const rows=scope.filter(panelFilters.find(s=>s[0]===mode)[2]);
 const strength=s=>s.status==='ok'&&Number.isFinite(s.insight.z)?Math.abs(s.insight.z):-1;
 const order=$('#signalOrder').value;
 if(order==='z')rows.sort((a,b)=>strength(b)-strength(a));
 if(order==='recent')rows.sort((a,b)=>(b.points.at(-1)?.[0]||0)-(a.points.at(-1)?.[0]||0));
 if(order==='name')rows.sort((a,b)=>data[a.id][0].localeCompare(data[b.id][0],'da'));
 return rows
}
function signalEmpty(){
 if(failed)return '<p>Forbindelsen til databasen blev afbrudt.</p><button class="outlined" id="signalRetry">Prøv igen</button>';
 if(!feedRows.length)return 'Henter kilder…';
 const isSaved=mode==='saved'&&!feedRows.some(s=>saved.has(data[s.id][0]));
 const message=isSaved?'Du har ingen gemte kilder med målinger her endnu. Åbn en kilde under Alle og vælg Gem.':mode==='signals'?'Ingen målinger i udvalget ligger mindst to standardafvigelser fra gennemsnittet.':'Ingen kilder matcher dit udvalg.';
 return '<p>'+message+'</p><button class="outlined" data-signal-reset>Vis alle kilder</button>'
}
function marketPaint(){
 streams.forEach(paintQuote);
 const active=feedRows.filter(s=>s.status==='ok'),n=active.filter(r=>Number.isFinite(r.insight.z)).length;
 $('#mSummary').textContent=failed?(lastRead?'Opdateringen mislykkedes. Viser udtræk fra '+when(window.radarStatus?.now,true)+'.':'Kunne ikke læse databasen. Prøv at opdatere igen.'):!feedRows.length?'Henter seneste målinger…':active.length+' af '+feedRows.length+' kilder med status OK · '+n+' signaler'+(inFlight?' · Henter udtræk…':' · Dataudtræk '+when(window.radarStatus?.now,true)+' DK');
 const focus=document.activeElement,wasMarket=focus?.closest('#feedTable')?focus.dataset.market:null;
 const scope=signalScope(),rows=currentRows(scope);
 for(const [id,,fn] of panelFilters){
  const button=$('.mtabs [data-mode="'+id+'"]');
  button.classList.toggle('chosen',mode===id);
  button.setAttribute('aria-pressed',mode===id);
  button.querySelector('b').textContent=feedRows.length?scope.filter(fn).length:'–'
 }
 $('#signalCount').textContent=feedRows.length?rows.length+' af '+feedRows.length+' kilder':'';
 $('#signalReset').hidden=mode==='all'&&!$('#mq').value&&!$('#mcat').value&&$('#signalOrder').value==='default';
 $('#seriesExport').disabled=!rows.some(s=>s.points.length);
 $('#feedTable').innerHTML=rows.length?'<div class="mHead"><span>Kilde og måling</span><span>Seneste værdi</span><span>Udvikling</span><span>Z-score</span><span>Signal / status</span><span></span></div>'+rows.map(r=>{
   const last=r.points.at(-1),d=data[r.id],a=r.insight;
   const stamp=last?'Observation: '+observation(r,last[0]):r.status==='error'?esc(r.reason):esc(d[5]);
   const freshness=r.checkedMonth?'<small class="signalAge">Manuelt tjekket</small>':r.success?'<small class="signalAge" title="Senest hentet '+when(r.success,true)+'">'+signalAge(r)+'</small>':'';
   const z=r.status==='ok'?numberFmt(a.z,2):'–';
   return '<button class="mRow" data-market="'+r.id+'"><span class="origin">'+logo(d)+'<span><strong>'+esc(d[0])+(saved.has(d[0])?'<span class="signalBookmark" aria-label="Gemt kilde">'+ic('bookmark')+'</span>':'')+'</strong><small>'+esc(r.label||d[2])+(r.publicAlternative?' · alternativ kilde':'')+'</small></span></span><span class="num"><strong>'+(last?numberFmt(last[1])+' '+esc(r.unit):'–')+'</strong><small>'+stamp+'</small></span><span class="rowtrend">'+(chart(r.points.slice(-60))||'–')+'</span><span class="signalZ"><span>Z-score </span>'+z+'</span><span class="stat">'+flag(r)+(a.state==='short'?'<small>'+r.points.length+' af 21 målinger</small>':freshness)+'</span>'+ic('down')+'</button>'
 }).join(''):'<div class="empty">'+signalEmpty()+'</div>';
 if(wasMarket)($('#feedTable [data-market="'+wasMarket+'"]')||$('.mtabs .chosen')).focus({preventScroll:true})
}
function exportSeries(rows){
 const cells=[['Kilde','Måling','Tidspunkt UTC','Værdi','Enhed','Signalstatus','Seneste z-score','Kilde-URL','Kildeangivelse','Brugsvilkår']];
 for(const r of rows)for(let [t,v] of r.points)cells.push([data[r.id][0],r.label,new Date(t).toISOString(),String(v).replace('.',','),r.unit,r.status,r.points.at(-1)[0]===t&&Number.isFinite(r.insight.z)?String(r.insight.z).replace('.',','):'',r.sourceUrl||data[r.id][7],r.attribution||'',r.licenseUrl||'']);
 let csv=cells.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='QuantAtlas-maalinger.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function openWhenReady(id){
 detailPending=id
 if(feedBy(id)){detailPending=null;feedDetail(id);return}
 try{await readStatus()}catch{}
 if(detailPending===id){
   detailPending=null
   toast('Ingen måling tilgængelig. Se kildestatus.')
 }
}
window.addEventListener('hashchange',()=>{detailPending=null})
function feedDetail(id){
 const r=feedBy(id);if(!r)return;
 const d=data[id],p=r.points,last=p.at(-1),a=r.insight;
 let why=r.insight.state==='reference'?'Dette opslag giver referencedata uden et statistisk markedssignal.':r.reason||(r.status==='stale'?'Seneste måling eller kontrol er for gammel. Signalet er sat på pause.':a.state==='short'?'Der mangler '+(21-p.length)+' observationer, før et signal kan beregnes.':a.state==='gap'?'Der mangler mindst én time i dataserien.':a.state==='flat'?'De foregående 20 observationer har ingen målbar variation.':a.state==='empty'?'Kilden venter på første indlæsning.':a.state==='normal'?'Den seneste værdi ligger inden for to standardafvigelser fra gennemsnittet.':'Den seneste værdi ligger mindst to standardafvigelser '+(a.state==='high'?'over':'under')+' gennemsnittet af de foregående 20 observationer.');
 if(r.status==='error')why=r.checkedMonth?r.checkedMonth+' Automatisk hentning mislykkedes ('+why+').':(last?'Hentning mislykkedes. Her vises den sidst gemte måling. ':'Hentning mislykkedes. ')+why
 const title='<div class="top">'+logo(d)+'<div><h2 id="modalTitle">'+esc(d[0])+'</h2><p class="sub">'+esc(r.label||d[2])+'</p></div></div>';
 if(r.status==='error'&&r.kind==='close'&&tradeScore(id))why+=' · Forbindelsen til timehistorik er afbrudt. Børsens direkte handelsstrøm er stadig aktiv.';
 const period=r.ttl>=1440?(r.ttl/1440)+' døgn':r.ttl>=60?(r.ttl/60)+' t.':r.ttl+' min.';
 const basis=last?(r.checkedMonth?'Kontrolleret historik':r.kind==='close'?'Historisk timeluk':r.status==='ok'?'Observation':'Sidst gemte observation')+' · '+observation(r,last[0])+(r.kind==='close'?' DK':''):'';
 const note=basis?'<div class="priceBasis">'+esc(basis)+'</div>':'';
 show(title+note+'<div class="signalHead"><div class="bigPrice">'+(last?numberFmt(last[1],4)+' <span class="unitText">'+esc(r.unit)+'</span>':'Ingen måling')+'</div>'+flag(r)+'</div>'+
 (last?'<div class="mPlot">'+chart(p,true)+'<div class="mFoot"><span>'+observation(r,p[0][0])+'</span><span>'+observation(r,last[0])+'</span></div></div>':'')+
 (r.attribution?'<p class="sub">'+(r.publicAlternative?'Offentlig alternativ kilde · ':'')+esc(r.attribution)+(/^https:\/\//.test(r.sourceUrl)?' <a href="'+esc(r.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Se kilde ↗</a>':'')+(r.licenseUrl?' <a href="'+esc(r.licenseUrl)+'" target="_blank" rel="noopener noreferrer">Brugsvilkår</a>':'')+'</p>':'')+
 '<p class="statusNote">'+esc(why)+'</p>'+(r.kind==='close'?'<p class="sub">Denne graf og z-score bruger afsluttede timer. Kurskortet viser et selvstændigt signal fra løbende handler.</p>':'')+
 '<dl>'+[['Z-score',numberFmt(a.z,2)],['Snit af de foregående 20',numberFmt(a.mean,4)],['Observationer',p.length],['Ønsket kontrolinterval',r.ttl?period:'Manuel'],['Senest forsøgt',when(r.attempted,true)],['Senest hentet',when(r.success,true)]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><div class="tip"><h3>Til din analyse</h3><p>'+esc(d[9])+'</p></div><div class="detailbuttons"><a class="primary" target="_blank" rel="noopener noreferrer" href="'+esc(r.sourceUrl||d[7])+'">Åbn datakilde</a>'+(last?'<button class="outlined" id="getPoints">'+ic('download')+'Hent CSV</button>':'')+signalSaveButton(id)+'<button class="outlined" id="mInfo">Kildeinfo</button></div>');
 if(window.labEligible?.(r)){
  const link=document.createElement('a');link.className='outlined';link.href='#lab/'+id;link.textContent='Test i Quant Lab';link.onclick=()=>modal.close();$('#inner .detailbuttons').prepend(link)
 }
 window.relatedMeasurement?.(r)
 if(last)$('#getPoints').onclick=()=>exportSeries([r]);$('#mInfo').onclick=()=>detail(id)
}
function howSignals(){show('<h2 id="modalTitle">Sådan beregnes signaler</h2><p>Hver tilsluttet kilde bidrager med én udvalgt måling. Vi sammenligner den seneste observation med de 20 foregående i samme serie.</p><div class="tip"><h3>Z-score</h3><p>Træk gennemsnittet af de 20 værdier fra den nyeste værdi. Dividér forskellen med stikprøvens standardafvigelse.</p></div><p>En z-score på mindst +2 eller højst −2 markeres som et udsving. Det beskriver niveauet i serien og siger ikke i sig selv noget om fremtidige afkast.</p><h3>Handels-z på kurskort</h3><p>På hvert livekort bruger vi den samme formel på handler fra den åbne fane. Vi gemmer højst én observation pr. sekund og nulstiller ved en pause over 45 sekunder. Det korte signal kan derfor afvige fra timekurven i tabellen.</p><h3>Datakvalitet</h3><p>Vi tilbageholder signaler ved hentefejl, for gamle data, manglende historik eller uændrede værdier. For kurser skal de seneste 21 timer også være sammenhængende og afsluttede.</p><h3>Tid og opdateringer</h3><p>Live betyder, at browseren har modtaget en handel med et tidsstempel inden for 45 sekunder. Ellers vises den sidst registrerede timelukning med tidspunkt, hvis den findes. Kurver på kurskort viser seneste handler eller timelukninger. Prisfelterne bruger henholdsvis USD og USDT. BTC-PERP er en terminskontrakt uden udløb.</p><p>Makrotal vises med deres referenceperiode, som kan ligge før offentliggørelsen. Tallene kan blive revideret. Kurver viser observationer med ens afstand, også når tidsintervallerne varierer.</p><p>Databasen gemmer op til 150 målinger pr. serie. Automatiske kontroller er planlagt hver tredje time og kan være forsinkede. Opdatér indlæser de senest publicerede data. Kilder med licens- eller adgangskrav vises særskilt.</p>')}
let statusRequest=null
function readStatus(){
 if(!statusRequest)statusRequest=fetchStatus().finally(()=>{statusRequest=null})
 return statusRequest
}
async function fetchStatus(){
 const resp=await fetch('./status.json',{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!resp.ok)throw Error();
 let json=await resp.json();if(!json.feeds?.length)throw Error();
 if(!json.feeds.every(f=>Number.isInteger(f.id)&&data[f.id]&&Array.isArray(f.points)&&f.insight))throw Error('Ugyldige målinger')
 window.radarStatus=json;
 feedRows=json.feeds;lastRead=Date.now();failed=false;
 const rank=s=>({ok:0,pending:1,stale:2,error:3,key:4,manual:5}[s.status]??6);
 feedRows.sort((a,b)=>rank(a)-rank(b)||Number(Number.isFinite(b.insight.z))-Number(Number.isFinite(a.insight.z))||a.id-b.id);
 if(detailPending!==null&&feedBy(detailPending)){let i=detailPending;detailPending=null;feedDetail(i)}
 if(Number.isFinite(json.now))document.querySelector('meta[name="atlas-snapshot"]').content=json.now
 window.dispatchEvent(new CustomEvent('atlas:measurements',{detail:json.now}))
 return json.now;
}
async function refreshMarket(user=false){
 if(inFlight)return;inFlight=true;$('#sync').disabled=true;

 try{
  await readStatus();marketPaint();
  if(user)toast('Seneste publicerede data indlæst')
 }catch{failed=true;if(user)toast('Kunne ikke gennemføre opdateringen. Prøv igen.')}
 finally{inFlight=false;$('#sync').disabled=false;marketPaint()}
}
function switchMarket(on){
 marketActive=on;
 if(!on){closeStreams();return}
 if(document.hidden)return;
 streams.forEach(openStream);refreshMarket()
}
for(const s of streams){let b=document.createElement('button');b.className='quote';b.dataset.market=s[0];$('.quotes').append(b);nodeMap.set(s[0],b);paintQuote(s)}
$('#sync').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 13a9 9 0 0 1-16 4l-2-3m0 6v-6h6"/></svg>Opdatér data';
$('#sync').onclick=()=>refreshMarket(true);$('#sync').title='Genindlæs publicerede data';$('#sync').setAttribute('aria-label','Opdatér data');
$('#how').innerHTML=ic('info')+'Sådan beregnes signaler';$('#how').onclick=howSignals;$('#how').setAttribute('aria-label','Sådan beregnes signaler');
$('#mcat').innerHTML+=[...new Set(data.filter(r=>r[4]==='Gratis').map(r=>r[2]))].sort((a,b)=>a.localeCompare(b,'da')).map(v=>'<option>'+esc(v)+'</option>').join('');
$('.mtabs').setAttribute('role','group');
$('.mtabs').setAttribute('aria-label','Filtrér datakilder efter status');
$('.mtabs').innerHTML=panelFilters.map(([id,label])=>'<button data-mode="'+id+'" aria-controls="feedTable">'+label+' <b>–</b></button>').join('');
$('#mcat').insertAdjacentHTML('afterend','<select id="signalOrder" aria-label="Sortér målinger"><option value="default">Standardrækkefølge</option><option value="z">Største udsving først</option><option value="recent">Nyeste måling først</option><option value="name">Kildenavn A–Å</option></select>');
$('#signalPage .mTools').insertAdjacentHTML('afterend','<div class="signalContext"><span id="signalCount" role="status"></span><button id="signalReset" data-signal-reset hidden>Nulstil</button><span class="signalKey">Udsving i forhold til de 20 foregående målinger <b class="flag high">Høj ≥ +2</b><b class="flag low">Lav ≤ −2</b></span></div>');
$('#signalPage .mHero h1').textContent='Kryptokurser';
$('#mNote').textContent='Live viser handler fra de seneste 45 sekunder. Uden nye handler vises timeluk. Tryk på et kort for at se historiske timelukninger.';
try{
 const pref=JSON.parse(sessionStorage.getItem(signalPrefKey)||'{}');
 if(panelFilters.some(([k])=>k===pref.mode))mode=pref.mode;
 if(typeof pref.query==='string')$('#mq').value=pref.query;
 for(const [sel,key] of [['#mcat','category'],['#signalOrder','order']]){
  if([...$(sel).options].some(o=>o.value===pref[key]))$(sel).value=pref[key]
 }
}catch{}
$('#mcat').onchange=$('#signalOrder').onchange=$('#mq').oninput=()=>{saveSignalView();marketPaint()};
modal.addEventListener('close',()=>{if(marketActive)marketPaint()});
marketPaint();
$('#market').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.mode){mode=b.dataset.mode;saveSignalView();marketPaint()}if(b.hasAttribute('data-signal-reset'))resetSignalView();if(b.id==='signalRetry')refreshMarket(true);if(b.dataset.market)openWhenReady(+b.dataset.market)};
$('#seriesExport').onclick=()=>exportSeries(currentRows());
document.addEventListener('visibilitychange',()=>{if(!marketActive)return;if(document.hidden)closeStreams();else switchMarket(true)});
document.addEventListener('keydown',e=>{if(marketActive&&!document.querySelector('dialog[open]')&&e.key==='/'&&document.activeElement!==$('#mq')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#mq').focus()}});
setInterval(()=>{if(marketActive&&!document.hidden)streams.forEach(paintQuote)},3000);
setInterval(()=>{if(marketActive&&!document.hidden)refreshMarket()},60000);
switchMarket(page==='marked'&&location.hash.split('/')[1]==='signaler')
