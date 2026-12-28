const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const symbols={
 people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5"/>',
 bookmark:'<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.4 2.3c-1.2.8-1.7 1.1-1.7 2.5M12 17h.01"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 grid:'<rect x="3" y="3" height="7" width="7" rx="1"/><rect x="14" y="3" height="7" width="7" rx="1"/><rect x="3" y="14" height="7" width="7" rx="1"/><rect x="14" y="14" height="7" width="7" rx="1"/>',
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.8M3 12h.8M3 19h.8"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
 key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="M11 12 20 3l2 2M16 7l3 3"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 pulse:'<path d="M2 12h4l4-9 4 18 4-9h4"/>',
 code:'<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
 sort:'<path d="M4 7h16M4 12h11M4 17h6"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
 chart:'<path d="M3 3v18h18M7 15l5-6 3 3 6-8"/>',
 bank:'<path d="M2 9h20L12 3zM3 21h18M5 18v-6M10 18v-6M14 18v-6M19 18v-6"/>',
 folder:'<path d="M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 bolt:'<path d="m14 2-11 12h8l-1 8 11-12h-8z"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9h.01"/>',
 file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
};
function ic(n){return '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[n]+'</svg>'}
$$('[data-icon]').forEach(i=>i.innerHTML=ic(i.dataset.icon))
function mesh(){
 const c=$('#mesh'),w=c.clientWidth,h=c.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
 c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);
 const mobile=w<681, W=mobile?w*1.16:Math.min(w*.688,1050),X=mobile?w*.12:w*.35+(w*.65-W)*.35;
 g.translate(X,0);g.scale(W/950,h/270);
 let glow=g.createRadialGradient(605,140,5,605,140,375);
 glow.addColorStop(0,'rgba(1,150,137,.16)');glow.addColorStop(1,'rgba(0,68,96,0)');
 g.fillStyle=glow;g.fillRect(0,0,1100,270);
 function line(x,y,u,v,c,l=.65){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=l;g.stroke()}
 for(let x=40;x<1150;x+=54)for(let y=12;y<270;y+=36){
   g.fillStyle='rgba(142,213,221,.22)';g.fillRect(x-.75,y-.75,1.5,1.5)
   if((x-40)%216===0&&(y-12)%108===0){line(x-4,y,x+4,y,'#91e5e270');line(x,y-4,x,y+4,'#91e5e270')}
 }
 const gauss=x=>Math.exp(-x*x);
 function pt(j,i){
   let t=i/68, x=j*8 + 157*t;
   let height= 62*gauss((x-310-111*t)/110)*gauss((t-.57)/.45) + 162*gauss((x-583-107*t)/123)*gauss((t-.31)/.36) + 95*gauss((x-804-148*t)/126)*gauss((t-.8)/.5) + 40*gauss((x-132-80*t)/111)*gauss((t-.72)/.5);
   let y=148+159*t-height+13*Math.sin(x/60+t*5)+11*Math.cos(x/102-t*4);
   return [x,y,height];
 }
 let prev=[],tops=[];
 for(let i=0;i<=68;i++){
   let row=[];for(let j=-22;j<=146;j++)row.push(pt(j,i));
   if(i){
    let coords=[...row,...prev.slice().reverse()];g.beginPath();coords.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle='rgba(8,26,39,.87)';g.fill()
   }
   for(let k=1;k<row.length;k++){
     let [x,y,a]=row[k],t=i/68,v=Math.min(1,.29+a/210+.10*Math.sin(i/7));
     let color=x<430?'68,171,208':x<520?'56,199,207':x<710?'62,228,196':'59,207,205';
     if(prev.length)line(x,y,prev[k][0],prev[k][1],'rgba('+color+','+v*.69+')',.64);
     line(x,y,row[k-1][0],row[k-1][1],'rgba('+color+','+v+')',.78);
     if((k+i)%3==0){g.fillStyle='rgba(131,255,234,'+(v*.9)+')';g.fillRect(x-.68,y-.68,1.36,1.36)}
   }
   prev=row
 }
 for(let [j,i] of [[30,28],[37,49],[50,27],[59,42],[65,16],[76,31],[85,52],[95,14],[100,39],[110,30]]){
  let [x,y]=pt(j,i);
  if(i%2===0){g.setLineDash([2,4]);line(x,y,x,Math.max(10,y-64),'#8be5dc77',.8);g.setLineDash([])}
  let r=g.createRadialGradient(x,y,0,x,y,12);r.addColorStop(0,'#4cffeccc');r.addColorStop(.3,'#31e3c942');r.addColorStop(1,'#29eed900');
  g.fillStyle=r;g.fillRect(x-12,y-12,24,24);g.fillStyle='#a3ffeb';g.beginPath();g.arc(x,y,2.25,0,Math.PI*2);g.fill()
 }
 g.globalCompositeOperation='destination-in';let fade=g.createLinearGradient(0,0,950,0);
 fade.addColorStop(0,'transparent');fade.addColorStop(mobile?.45:.14,mobile?'#0001':'#0002');fade.addColorStop(mobile?.77:.37,'#000');fade.addColorStop(1,'#000');
 g.fillStyle=fade;g.fillRect(-300,0,1800,280);
}
mesh();new ResizeObserver(mesh).observe($('.banner'))
const art={
 'Bloomberg':['#060708','<text x="22.6" y="34.4" text-anchor="middle" font-family="Arial,sans-serif" font-size="32" font-weight="900" fill="white">B</text><circle cx="36" cy="32" r="2.6" fill="white"/>'],
 'FRED':['#133c6b','<path d="M8 9v27h31M9 16h29M9 23h29M9 30h29M16 10v25m8-25v25m8-25v25" fill="none" stroke="#86acc8" stroke-width=".85"/><path d="m8 31 6-7 4 2 5-10 4 4 5-5 3 1 4-7" stroke="#fff" stroke-width="2.6" fill="none"/>'],
 'Nasdaq Data Link':['#00a5c8','<path fill="white" d="M5 31h7l6-18h-7zm8 1h8l11-20h-8zm14 1h7l7-19h-7z"/><path fill="#b7eef6" d="M12 13h6l4 14-3 5h-4zM25 12h6l4 19-7 2-4-17z"/>'],
 'Alpha Vantage':['#18284c','<path d="m6 35 13-26h6L12 35zm11 0 8-16 8 16h-6l-2-5-2 5z" fill="#ffab34"/><path d="M27 10h6l2 6 3-6h5l-8 16z" fill="#fff"/>'],
 'Databento':['#17181b','<g fill="#edeff2"><path d="m7 14 16-8 16 8-16 8z"/><path d="m7 18 16 8 16-8v6l-16 8-16-8z"/><path d="m7 28 16 8 16-8v5l-16 8-16-8z"/></g>'],
 'SEC EDGAR':['#12375d','<circle cx="23" cy="23" r="19.3" stroke="#eaca83" fill="none" stroke-width="1.4"/><circle cx="23" cy="23" r="16.4" stroke="#eaca83" fill="none" stroke-dasharray="1 2"/><path fill="#ffe9ac" d="m11 20 12-7 12 7zm2 1h20v1H13zm1 2h3v7h-3zm5 0h3v7h-3zm5 0h3v7h-3zm5 0h3v7h-3zM12 31h22v2H12z"/>'],
 'ECB Data Portal':['#164caa','<circle cx="23" cy="23" r="17" fill="none" stroke="#ffdf5d" stroke-width="2.5" stroke-dasharray="2 6.9"/><text x="22" y="32" fill="#fff" font-size="26" text-anchor="middle">€</text>'],
 'CME DataMine':['#142b59','<circle cx="23" cy="23" r="14" fill="none" stroke="#6eceff" stroke-width="2"/><g stroke="white" stroke-width="1.2" fill="none"><ellipse cx="23" cy="23" rx="7" ry="14"/><path d="M9 23h28M12 16h22M12 30h22M23 9v28"/></g>'],
 'Coin Metrics':['#11464a','<g fill="#61ead4"><circle cx="13" cy="23" r="4"/><circle cx="22" cy="15" r="4"/><circle cx="22" cy="31" r="4"/><circle cx="31" cy="23" r="4"/></g>'],
 'Coinbase Exchange':['#1459fa','<circle fill="white" r="15" cx="23" cy="23"/><rect fill="#1459fa" x="17" y="17" width="12" height="12" rx="1.5"/>']
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function logo(r){
 let n=r[0],a=art[n]||(/Nasdaq/.test(r[1])?art['Nasdaq Data Link']:/^SEC /.test(n)?art['SEC EDGAR']:n==='ALFRED'?art.FRED:null);
 let initials=(n.split(/[ .-]/)[0].match(/^[A-Z0-9]{2,4}$/)?.[0]||n.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase());
 let color=['#204c76','#5a549e','#066c65','#164173','#0c7086','#ac4c25','#3c538d','#1b605d','#2f425a','#8e3f5b'][n.split('').reduce((s,c)=>s+c.charCodeAt(0),0)%10];
 return '<span aria-hidden="true" class="logo '+(initials.length>2?'long':'')+'" style="--bg:'+(a?a[0]:color)+'">'+(a?'<svg viewBox="0 0 46 46">'+a[1]+'</svg>':esc(initials))+'</span>'
}
const collections=[
 ['Makro uden fremtidsbias','bank','Hvilke tal kendte markedet på en bestemt dato? Sammenlign første offentliggørelse med senere revisioner.','Brug ALFRED eller Philadelphia Feds historiske versioner. Kobl datoen for hver offentliggørelse til den efterfølgende handelssession, og sammenlign med resultatet på reviderede tal.',['FRED','ALFRED','Real-Time Data Set','GDPNow','BLS Public Data','BEA Data','ECB Forecasters Survey']],
 ['Ordrebøger og likviditet','layers','Undersøg spænd, markedsdybde og handelsomkostninger helt ned på ordreniveau.','Rekonstruér ordrebogen fra beskeder i korrekt rækkefølge. Sammenlign midterkursen med den pris, en handel af en bestemt størrelse kunne opnå.',['Databento','Nordic HistoricalView','Daily TAQ','Tick History','A7 Analytics','Alpaca Market Data','Kaiko']],
 ['Aktiefaktorer','chart','Test value, momentum og kvalitet med regnskaber, afkastserier og akademiske faktorer.','Brug også afnoterede selskaber, og vent med at indlæse et regnskab, til det var offentligt. Sammenlign porteføljens afkast med et relevant faktorbenchmark.',['Kenneth French Data Library','Quality Minus Junk','Global Factor Data','Open Source Asset Pricing','Compustat Financials','CRSP US Stock Databases','SEC EDGAR','WRDS','OpenFIGI']],
 ['Volatilitet og positioner','pulse','Sammenhold optionspriser, realiseret volatilitet og spekulative positioner i futures.','Match løbetid og underliggende aktiv, før du sammenligner volatilitet. Brug offentliggørelsesdatoen for CFTC-tal, da positionerne opgøres før udgivelsen.',['CME DataMine','VIX Historical Data','Cboe Options Statistics','IvyDB US','Option Quote Intervals','Commitments of Traders','OCC Volume Query']],
 ['Nordiske markeder','globe','Kombinér nordiske aktier med renter, valutakurser, virksomhedsregistre og elpriser.','Normalisér tidsstempler til UTC, og brug børsens lokale kalender for helligdage. Sammenlign aktieafkast i lokal valuta og danske kroner.',['Nordic HistoricalView','Statistikbanken','SWEA API','Norges Bank Open Data','Nationalbankens valutakurser','CVR','Energi Data Service','Enhetsregisteret']],
 ['Elpriser og vejr','bolt','Undersøg samspillet mellem prognoser for vind, energiproduktion og priser på strøm.','Vælg et prisområde og en leveringsperiode. Brug kun de vejrprognoser, der forelå før auktionen. Sammenlign dem med det efterfølgende vejr og de realiserede priser.',['Energi Data Service','ENTSO-E Transparency Platform','Previous Runs API','ECMWF Open Data','Copernicus ERA5','EIA Open Data']],
 ['Krypto på tværs af børser','code','Sammenlign priser, ordrebøger, derivater og kapitalbevægelser på tværs af handelspladser.','Match handelspar og tidsstempler. Korrigér for forskelle mellem USD og stablecoins samt gebyrer, før du beregner spænd mellem børser.',['Binance Spot','Coinbase Exchange','Kraken Spot','Coin Metrics','Glassnode','Dune','Kaiko','Deribit','DefiLlama','CoinGecko']],
 ['Nyheder og markedsreaktioner','file','Kobl nyhedsstrømme og søgeaktivitet til markedsbevægelser omkring en begivenhed.','Fjern dubletter, og brug det første tidspunkt, hvor historien var tilgængelig. Mål afkast fra næste observerbare kurs og sammenlign med en normal handelsdag.',['GDELT','News Analytics','NewsAPI','Google Trends','Wikimedia Pageviews','Economic Policy Uncertainty','Geopolitical Risk Index','Alpha Vantage']],
 ['Fragt og råvarestrømme','folder','Sæt fragtrater, havneaktivitet og råvarepriser i sammenhæng med produktion og lagre.','Sammenlign ændringer med samme periode året før. Adskil afgang og ankomst, og tag højde for forsinkelse i offentliggørelsen.',['Freightos Baltic Index','PortWatch','JODI Oil','Worldwide Rig Count','Pink Sheet','Mineral Commodity Summaries','USDA Quick Stats','Copernicus Data Space']]
];
const facets=[[2,'Kategori','layers'],[3,'Region','globe'],[4,'Adgang','key'],[5,'Frekvens','pulse'],[6,'Format','code']];
const sorts=['Anbefalet','Navn A–Å','Navn Å–A','Gratis først','Højeste frekvens'];
const freq=['Realtid','Intradag','Daglig','Periodisk'],prices=['Gratis','Freemium','Betalt'];
let page='katalog',collection=null,view='grid',sort=0,limit=18,filtered=[],saved=new Set(),filters={},timer;
try{saved=new Set(JSON.parse(localStorage.getItem('qa-sources')||'[]'));view=localStorage.getItem('qa-view')==='list'?'list':'grid'}catch{}
let q=$('#search'),modal=$('#modal');
const norm=v=>String(v).toLowerCase().replaceAll('ø','o').replaceAll('æ','ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-–,./_]/g,' ');
function match(v,s){let t=norm(v);return norm(s).trim().split(/\s+/).every(word=>t.includes(word))}
const has=(r,k,v)=>[].concat(r[k]).includes(v);
function matches(r,except=0){return facets.every(([k])=>k===except||!filters[k]?.size||[...filters[k]].some(v=>has(r,k,v)))}
function reset(){q.value='';filters={};limit=18;closeMenus()}
function toast(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').className='show';timer=setTimeout(()=>$('#toast').className='',2400)}
function save(i){
 let n=data[i][0];saved.has(n)?saved.delete(n):saved.add(n);let ok=true;
 try{localStorage.setItem('qa-sources',JSON.stringify([...saved]))}catch{ok=false}
 render();
 if(modal.open){let b=$('#saveDetail');if(b){b.classList.toggle('saved',saved.has(n));b.innerHTML=ic('bookmark')+(saved.has(n)?'Gemt':'Gem');b.setAttribute('aria-pressed',saved.has(n));b.title=saved.has(n)?'Fjern fra gemte':'Gem kilde';if(!ok)b.textContent='Kun i denne fane'}}
 else toast(ok?(saved.has(n)?'Gemt i din liste':'Fjernet fra gemte'):'Ændringen gælder kun i denne fane')
}
function closeMenus(){$$('.menu').forEach(m=>m.hidden=true);$$('.dropdown [aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded',false))}
function placeMenu(m){
 if(!m.closest('#facets'))return;
 m.style.top='';m.style.bottom='';m.style.maxHeight='';
 if(innerWidth<=680){
 let box=m.parentNode.getBoundingClientRect(),bottom=box.bottom+10;
 if(innerHeight-bottom<185&&box.top>185){m.style.top='auto';m.style.bottom=innerHeight-box.top+8+'px';m.style.maxHeight=Math.min(box.top-20,360)+'px'}
 else{m.style.top=bottom+'px';m.style.maxHeight=Math.min(innerHeight-bottom-16,390)+'px'}
 }
}
function toggleMenu(b){let open=b.getAttribute('aria-expanded')==='true';closeMenus();if(!open){b.setAttribute('aria-expanded','true');let m=b.nextElementSibling;m.hidden=false;placeMenu(m);m.scrollTop=0}}
function setupFilters(){
 $('#facets').innerHTML=facets.map(([k,label,icon])=>'<div class="dropdown"><button class="filter" aria-expanded="false" data-f="'+k+'">'+ic(icon)+label+ic('down')+'</button><div class="menu" aria-label="'+label+'" id="m'+k+'" hidden></div></div>').join('');
 $$('.filter,#sort').forEach(b=>b.onclick=()=>toggleMenu(b));
 $('#sortMenu').innerHTML=sorts.map((s,i)=>'<button class="option" data-sort="'+i+'">'+s+'</button>').join('');
}
function renderFilters(base){
 let chips='';
 for(let [k,label,icon] of facets){
  const values=k===5?freq:k===4?prices:[...new Set(data.map(r=>r[k]).flat())].sort((a,b)=>a.localeCompare(b,'da'));
  let b=$('[data-f="'+k+'"]'),m=$('#m'+k),scroll=m.scrollTop;
  b.classList.toggle('on',!!filters[k]?.size);
  m.innerHTML=values.map((v,i)=>{
    let on=!!filters[k]?.has(v),num=base.filter(r=>matches(r,k)&&has(r,k,v)).length;
    if(on)chips+='<button class="pill" data-k="'+k+'" data-value="'+esc(v)+'" aria-label="Fjern '+esc(v)+'">'+esc(v)+ic('x')+'</button>';
    return '<button class="option" role="checkbox" aria-checked="'+on+'" data-k="'+k+'" data-value="'+esc(v)+'" '+(!num&&!on?'disabled':'')+'><span class="checkbox">'+(on?ic('check'):'')+'</span>'+esc(v)+'<small>'+num+'</small></button>'
  }).join('');m.scrollTop=scroll
 }
 $('#picked').innerHTML=chips?'<div class="chips">'+chips+'<button class="clearall" id="reset">Ryd filtre</button></div>':'';
 $('#sort').innerHTML=ic('sort')+sorts[sort]+ic('down');$('#sort').setAttribute('aria-label','Sortér efter '+sorts[sort]);
 $$('[data-sort]').forEach((b,i)=>{b.innerHTML=sorts[i]+(i===sort?ic('check'):'');b.setAttribute('aria-checked',i===sort);b.setAttribute('role','radio')});
}
function card(r){
 let i=data.indexOf(r),n=esc(r[0]),on=saved.has(r[0]),fmt=r[6].includes('API')?'API':r[6][0];
 return '<article class="card"><div class="top">'+logo(r)+'<div class="titlebox"><h3><button class="name" data-detail="'+i+'">'+n+'</button></h3><div class="sub">'+esc(r[2])+'</div></div><button class="iconbtn book '+(on?'saved':'')+'" aria-label="'+(on?'Fjern fra gemte, ':'Gem ')+n+'" title="'+(on?'Fjern fra gemte':'Gem kilde')+'" aria-pressed="'+on+'" data-save="'+i+'">'+ic('bookmark')+'</button></div><p class="desc">'+esc(r[8])+'</p><div class="meta"><span class="price '+r[4]+'">'+r[4]+'</span><span>'+ic('clock')+r[5]+'</span><span>'+ic(fmt==='API'?'code':'file')+esc(fmt)+'</span><button aria-pressed="'+compareIds.has(i)+'" class="pickCompare" data-compare="'+i+'" aria-label="Sammenlign '+n+'">'+ic(compareIds.has(i)?'check':'layers')+(compareIds.has(i)?'Valgt':'Sammenlign')+'</button></div></article>'
}
function empty(title,body,action,icon='search'){return '<div class="empty">'+ic(icon)+'<h3>'+title+'</h3><p>'+body+'</p>'+action+'</div>'}
const compareIds=new Set()
function render(){
 let stack=page==='samlinger'&&collection===null,isSaved=page==='gemte',col=collections[collection],term=q.value.trim();
 window.atlasBadge(saved.size);
 $('.filterbar').hidden=stack;$('.controls').hidden=stack;
 $('kbd').hidden=!!term;$('#clearSearch').hidden=!q.value;
 $('#moreArea').innerHTML='';$('#collectionIntro').innerHTML='';
 $('#picked').hidden=stack;$('#results').className=stack?'':view;
 let blank=empty('Ingen resultater','Prøv et andet søgeord, eller ryd dine filtre.','<button class="outlined" id="resetAll">Nulstil søgning</button>');
 if(stack){
  let res=collections.filter(c=>match(c.join(' '),term));
  $('.catalog h2').textContent=term?'Søgeresultater':'Alle samlinger';$('#count').textContent=res.length;
  $('#results').innerHTML=res.map(c=>'<article class="collection"><div class="symbol">'+ic(c[1])+'</div><h3><a href="#samlinger/'+collections.indexOf(c)+'">'+esc(c[0])+'</a></h3><p class="desc">'+esc(c[2])+'</p><div class="meta"><span>'+ic('layers')+c[4].length+' datakilder</span></div></article>').join('')||blank;return
 }
 let base=data.filter(r=>(!isSaved||saved.has(r[0]))&&(!col||col[4].includes(r[0]))&&match([r[0],r[1],r[2],r[3],r[4],r[5],...r[6],r[8],r[9],...r[10]].join(' '),term));
 filtered=base.filter(r=>matches(r));renderFilters(base);
 if(col){
   const remaining=data.filter(r=>col[4].includes(r[0])&&!saved.has(r[0])).length
   const target=[
    ['marked/centralbanker','Se centralbanker'],['viden/likviditet','Forstå likviditet'],['viden/value','Undersøg value'],
    ['marked/signaler','Kurser og signaler'],['marked','Børsur'],['energi/el/DK1/1/DK2','Sammenlign DK1 og DK2'],
    ['marked/signaler','Kurser og signaler'],['marked/nyheder','Nyheder'],['marked/forsyning','Havneimport']
   ][collection]
   $('#collectionIntro').innerHTML='<p>'+esc(col[3])+'</p><div class="collectionActions"><button class="outlined" id="saveGroup" '+(remaining?'':'disabled')+'>'+ic(remaining?'bookmark':'check')+(remaining?'Gem alle kilder':'Alle kilder gemt')+'</button>'+(target?'<a class="link" href="#'+target[0]+'">'+target[1]+'</a>':'')+'<a class="link" href="#samlinger">Se alle samlinger</a></div>'
 }
 if(sort===1||sort===2)filtered.sort((a,b)=>(sort===1?1:-1)*a[0].localeCompare(b[0],'da'));
 if(sort===3||sort===4){let f=sort===3?prices:freq,k=sort===3?4:5;filtered.sort((a,b)=>f.indexOf(a[k])-f.indexOf(b[k]))}
 if(col&&!sort)filtered.sort((a,b)=>col[4].indexOf(a[0])-col[4].indexOf(b[0]));
 $('.catalog h2').textContent=col?col[0]:isSaved?'Gemte kilder':term?'Søgeresultater':$('#picked').innerHTML?'Datakilder':'Alle datakilder';
 $('#count').textContent=filtered.length;$('#export').disabled=!filtered.length;
 $$('#view [data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-pressed',b.dataset.view===view)})
 if(isSaved&&!saved.size)blank=empty('Ingen gemte kilder endnu','Brug bogmærket på et kort for at gemme kilden i denne browser.','<a class="primary" href="#katalog">Udforsk kataloget</a>','bookmark');
 $('#results').innerHTML=filtered.slice(0,limit).map(card).join('')||blank;
 if(filtered.length>limit)$('#moreArea').innerHTML='<span>Viser '+limit+' af '+filtered.length+' datakilder</span><button id="more" class="outlined">Vis flere '+ic('down')+'</button>'
}
const catalogStates=new Map()
let lastSection=''
function route(){
 if(modal.open)modal.close()
 if($('#finder').open)$('#finder').close()
 if(lastSection)catalogStates.set(lastSection,{filters,sort,term:q.value,limit,scroll:window.scrollY})

 window.rememberReading?.()
 let [p,c]=location.hash.slice(1).split('/');
 page=['katalog','gemte','samlinger','lab','viden','energi','radar','learning-paths'].includes(p)?p:'marked';
 const active=page==='marked';
 window.atlasNavigation()
 const links=$('#catalogLinks')
 links.hidden=!['katalog','samlinger'].includes(page)
 $('#savedDesk').hidden=page!=='gemte'
 if(!links.hidden)links.innerHTML='<div class="wrap" role="navigation" aria-label="Datakilder">'+
  [['katalog','Alle kilder'],['samlinger','Samlinger'],['marked/kildestatus','Kildestatus'],['gemte','Gemte']].map(([key,title])=>
    '<a href="#'+key+'" '+(page===key?'aria-current="page"':'')+'>'+title+'</a>').join('')+'</div>'
 document.body.classList.toggle('market-page',active||page==='lab'||page==='viden'||page==='energi'||page==='radar'||page==='learning-paths');
 $('#learning').hidden=page!=='learning-paths';
 $('#knowledge').hidden=page!=='viden';
 $('#lab').hidden=page!=='lab';
 window.switchLab?.(page==='lab',c);
 $('#energy').hidden=page!=='energi';
 window.switchEnergy?.(page==='energi',c);
 $('#radar').hidden=page!=='radar';
 window.switchRadar?.(page==='radar')
 $('#market').hidden=!active;
 if(typeof switchMarket==='function')switchMarket(active&&c==='signaler');
 window.switchWorld?.(active,c);
 collection=page==='samlinger'&&/^\d+$/.test(c)&&collections[Number(c)]?Number(c):null;
 const section=(active||page==='lab'||page==='viden'||page==='energi'||page==='radar'||page==='learning-paths')?'':page+'/'+(collection??'')
 const prior=catalogStates.get(section)
 reset();sort=0
 if(prior){filters=prior.filters;sort=prior.sort;q.value=prior.term;limit=prior.limit}
 lastSection=section
 document.body.classList.toggle('show-catalog',!!section)


 if(page==='learning-paths'){
   if(window.switchLearning)window.switchLearning()
   else {document.title='Learning Paths · QuantAtlas';window.scrollTo(0,0)}
   return
 }
 if(page==='radar'){if(!window.switchRadar)document.title='Radar · QuantAtlas';window.scrollTo(0,0);return}
 if(page==='energi'){document.title='QuantAtlas · Energimarkeder';window.scrollTo(0,0);return}
 if(page==='viden'){window.showKnowledge?.(c);return}
 if(page==='lab'){document.title='QuantAtlas · Quant Lab';window.scrollTo(0,0);return}
 if(active){document.title=c==='kildestatus'?'Kildestatus · QuantAtlas':document.body.classList.contains('globe-home')?'Jordkloden · QuantAtlas 4.0':'QuantAtlas · Markedsblik';window.scrollTo(0,0);return}
 let stack=page==='samlinger'&&collection===null;
 let [t,s]=page==='gemte'?['Gemte','Dine læringsspor, kilder, opslag, artikler, strategier og profiler i denne browser.']:stack?['Samlinger','Datakilder samlet efter analysen, du vil udføre.']:collection!==null?['Samlinger',collections[collection][2]]:['Datakatalog','Globale datakilder til kvantitativ analyse og handel.'];
 $('.banner h1').textContent=t;$('#intro').textContent=s;
 q.placeholder=stack?'Søg i samlinger…':page==='gemte'?'Søg i gemte kilder…':collection!==null?'Søg i samlingen…':innerWidth<=680?'Søg efter kilder eller nøgleord…':innerWidth<1000?'Søg efter datakilder eller nøgleord…':'Søg efter datakilder, aktivklasser eller nøgleord…';
 q.setAttribute('aria-label',q.placeholder.replace('…',''));
 document.title='QuantAtlas · '+(collections[collection]?.[0]||t);render();window.scrollTo(0,prior?.scroll||0)
 if(page==='katalog'&&c==='kilde'){
   const part=location.hash.split('/')[2]
   if(/^\d+$/.test(part)&&data[Number(part)])detail(Number(part))
   else toast('Kilden findes ikke i kataloget')
 }
}
const close='<button class="iconbtn" id="close" autofocus aria-label="Luk">'+ic('x')+'</button>';
function show(html){closeMenus();$('#inner').innerHTML=close+html;modal.showModal();modal.scrollTop=0;$('#close').onclick=()=>modal.close()}
function detail(i){
 let r=data[i],on=saved.has(r[0]);
 show('<div class="top">'+logo(r)+'<div class="titlebox"><h2 id="modalTitle">'+esc(r[0])+'</h2><p class="sub">'+esc(r[1])+'</p></div></div><p>'+esc(r[8])+'</p><dl>'+[['Kategori',r[2]],['Region',r[3]],['Adgang',r[4]],['Frekvens',r[5]],['Formater og adgangsveje',r[6].join(', ')],['Udbyderens domæne',new URL(r[7]).hostname.replace(/^www\./,'')]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl><div class="tip"><h3>'+ic('info')+'Til din analyse</h3><p>'+esc(r[9])+'</p></div><div class="tags">'+r[10].map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div><div class="detailbuttons"><a class="primary" href="'+esc(r[7])+'" rel="noopener noreferrer" target="_blank">Åbn datakilde</a><button id="saveDetail" class="outlined '+(on?'saved':'')+'" aria-pressed="'+on+'" data-save="'+i+'">'+ic('bookmark')+(on?'Gemt':'Gem')+'</button><button class="outlined" id="copy">'+ic('copy')+'Kopiér link</button></div>');
 const sourceLink=document.createElement('a');sourceLink.className='sourceJump';sourceLink.href='#marked/kildestatus/'+i;sourceLink.textContent='Se kildestatus';sourceLink.onclick=()=>modal.close();$('#inner').append(sourceLink)
 const related=document.createElement('div')
 related.className='sourceRelated'
 $('#inner').append(related)
 if(window.linkSource)window.linkSource(i,related)
 else document.addEventListener('DOMContentLoaded',()=>window.linkSource?.(i,related),{once:true})
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(r[7]);$('#copy').innerHTML=ic('check')+'Kopieret'}catch{let el=document.createElement('input');el.value=r[7];el.readOnly=true;el.style.cssText='width:100%;margin-top:14px;padding:8px';$('#inner').append(el);el.select();$('#copy').hidden=true}}
}
function help(){show('<h2 id="modalTitle">Hjælp og genveje</h2><p>Brug Søg i toppen eller Ctrl K (⌘ K på Mac) for at finde en børs, en måling, en datakilde, en strategi, en artikel eller en person. Brug kategorierne til at indsnævre søgningen.</p><h3>Din visning</h3><p>Vælg et af de fem områder i siden eller nederst på mobilen. Tryk på indstillinger i toppen for at vælge startside, tema og detaljeniveau i analyserne. I Mit dashboard kan du gemme flere visninger og markere dine favoritter. Dine valg gemmes lokalt i browseren.</p><h3>Radar</h3><p>Start med Morgenblik, vælg en afvigelse, og se hvordan modellerne forklarer den. Test din idé, og gem en forventning i journalen. Vælg Afvigelser på globussen for at se de geografiske målinger.</p><h3>Learning Paths</h3><p>Vælg en rolle eller en færdighed. Følg kortet, løs opgaver og markér emner som lært. Fremskridt tæller på tværs af spor og gemmes i denne browser. Du kan sammenligne to spor eller gemme et spor under Gemte.</p><h3>Videnscenter</h3><p>Søg på dansk eller engelsk. Vælg et opslag for at se et eksempel, en faldgrube og den bagvedliggende kilde. Bogmærker i Videnscenter gemmes i denne browser.</p><h3>Fra overblik til analyse</h3><p>Vælg et lag i Markedsblik, og tryk på et punkt for at se dato og kilde. I Kurser og signaler kan du sortere efter udsving og åbne egnede kursserier direkte i Quant Lab.</p><h3>Dit overblik</h3><p>Vælg Tilpas ved kurverne på Markedsblik for at vælge de målinger, du vil følge. I Gemte finder du dine bogmærker, din strategi og dine profiler fra People. Du finder Samlinger under Datakatalog.</p><h3>Gem og sammenlign</h3><p>Vælg op til tre kilder med Sammenlign i kataloget. Bogmærker og gemte strategiopsætninger ligger i denne browser. Du kan også gemme alle kilder i en samling på én gang.</p><h3>Om datakataloget</h3><p>Kataloget samler 100 udvalgte datakilder i 10 kategorier. Åbn et kort for at se adgangsveje, analysetips og et direkte link til udbyderen.</p><h3>Søg og filtrér</h3><p>Tryk på / for at søge. Vælg flere muligheder i et filter for at medtage alle de valgte værdier. Filtre på tværs af kategorier kombineres. Gemte kilder ligger i denne browser.</p><h3>Sådan læses mærkaterne</h3><p>Gratis kan kræve registrering. Freemium har en gratis del og betalte udvidelser. Betalt kræver normalt en aftale eller institutionsadgang. Et API kan kræve en særskilt nøgle eller licens.</p><p>Frekvens angiver en typisk opdatering eller tidsopløsning for det viste produkt. Realtid beskriver udbyderens tilbud. På Markedsblik vises livekurser med en særskilt markering, når børsen sender aktuelle data. Periodisk dækker blandt andet uger, måneder og udgivelser efter behov.</p><h3>Eksport og brugsret</h3><p>CSV-filen indeholder kildeoplysninger og links for hele dit filtrerede udvalg. Tjek udbyderens gældende vilkår for automatiseret brug, forsinkelse og videredistribution.</p><p class="sub">Kataloget er redigeret 7. december 2026.</p>')}
function download(){
 let rows=[['Datakilde','Udbyder','Kategori','Region','Adgang','Frekvens','Formater','URL','Beskrivelse','Analysetip','Nøgleord'],...filtered];
 let csv=rows.map(row=>row.map(v=>'"'+(Array.isArray(v)?v.join(', '):v).replaceAll('"','""')+'"').join(';')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='QuantAtlas-'+page+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);toast('CSV klar med '+filtered.length+(filtered.length===1?' kilde':' kilder'))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');
 if(!e.target.closest('.dropdown'))closeMenus();
 if(!b)return;
 let t=b.dataset;
 if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&b.matches('[data-nav],.brand')&&b.hash===(location.hash||'#marked')){e.preventDefault();route()}
 if(t.k){let k=+t.k,v=t.value;filters[k]??=new Set();filters[k].has(v)?filters[k].delete(v):filters[k].add(v);limit=18;render();if(b.classList.contains('option')){let m=$('#m'+k);placeMenu(m);[...m.children].find(a=>a.dataset.value===v)?.focus({preventScroll:true})}}
 if(t.sort!==undefined){sort=+t.sort;limit=18;closeMenus();render();$('#sort').focus()}
 if(t.view&&b.closest('#view')){view=t.view;try{localStorage.setItem('qa-view',view)}catch{}render()}
 if(t.detail!==undefined)detail(+t.detail);
 if(t.save!==undefined){save(+t.save);if(!modal.open)$('#results [data-save="'+t.save+'"]')?.focus({preventScroll:true})}
 if(b.id==='more'){let first=limit;limit+=18;render();$('#results').children[first]?.querySelector('button')?.focus({preventScroll:true})}
 if(b.id==='reset'){filters={};limit=18;render()}
 if(b.id==='resetAll'){reset();render();q.focus()}
 if(b.id==='saveGroup'&&collections[collection]){
  const n=saved.size
  data.filter(r=>collections[collection][4].includes(r[0])).forEach(r=>saved.add(r[0]))
  try{localStorage.setItem('qa-sources',JSON.stringify([...saved]));toast((saved.size-n)+' nye kilder gemt')}catch{toast('Kun gemt i denne fane')}
  render()
 }
 if(b.id==='export')download();
 if(b.id==='method'||b.id==='help')help();
 if(b.id==='clearSearch'){q.value='';limit=18;render();q.focus()}
})
modal.addEventListener('close',()=>{
 if(!modal.open&&location.hash.startsWith('#katalog/kilde/'))history.replaceState(null,'','#katalog')
})
modal.addEventListener('click',e=>{
 const anchor=e.target.closest('a[href^="#"]')
 if(e.target===modal||anchor?.hash===location.hash)modal.close()
});
q.oninput=()=>{limit=18;closeMenus();render()};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(page==='viden'||page==='energi'||page==='radar'||page==='learning-paths')return
 if(e.key==='/'&&page!=='marked'&&page!=='lab'&&document.activeElement!==q&&!e.ctrlKey&&!e.metaKey){e.preventDefault();closeMenus();q.focus()}
 if(e.key==='Escape'){let b=$('.dropdown [aria-expanded=true]');closeMenus();if(b)b.focus();else if(document.activeElement===q){q.value='';render();q.blur()}}
})
window.addEventListener('resize',closeMenus);
window.addEventListener('scroll',()=>{if(innerWidth<=680)closeMenus()},{passive:true});
window.addEventListener('hashchange',route);
if('scrollRestoration' in history)history.scrollRestoration='manual';setupFilters();route();
