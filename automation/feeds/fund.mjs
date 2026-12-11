// Fundamental and risk indicators. Use filing dates, never period end, for SEC releases.
// Snapshot series store a single observation per UTC date. Daily repeats are idempotent.
const day = () => new Date().toISOString().slice(0,10);
function snapshot(n) {
  if (n === '' || n === null || !Number.isSafeInteger(+n) || +n < 0) throw Error('Antal mangler');
  return [[day(),+n]];
}
const sec = key => ({redirect:'manual',headers:{'User-Agent':'QuantAtlas Finance Research '+key,Accept:'application/json, application/xml'}});
async function submissions(get,key,cik) {
  return JSON.parse(await get('https://data.sec.gov/submissions/CIK'+cik+'.json',sec(key))).filings.recent;
}
function dateOf(d) {
  if (typeof d === 'number' && d>10000 && d<100000) return new Date(Math.round((d-25569)*864e5)).toISOString().slice(0,10);
  const s=String(d??'').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10);
  if (/^\d{8}$/.test(s)) return s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6);
  if (/^\d{6}$/.test(s)) return new Date(Date.UTC(+s.slice(0,4),+s.slice(4),0)).toISOString().slice(0,10);
  const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? m[3]+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0') : '';
}
const filled = x => x != null && String(x).trim() !== '' && Number.isFinite(+x);
export const fund={
 4:{label:'Apple · aktiver ved regnskabsudgivelse',unit:'mia. USD',ttl:720,maxAge:150,secret:'SEC_CONTACT',
  run:async({get,key})=>{
   const v=JSON.parse(await get('https://data.sec.gov/api/xbrl/companyconcept/CIK0000320193/us-gaap/Assets.json',sec(key)));
   // Only the latest balance sheet in each 10-Q or 10-K. Restated comparative periods must not overwrite it.
   const files=new Map();
   for(const r of v.units.USD)if(['10-K','10-Q'].includes(r.form)&&r.end<=r.filed&&filled(r.val)&&(!files.has(r.filed)||r.end>files.get(r.filed).end))files.set(r.filed,r);
   return [...files].map(([d,r])=>[d,+r.val/1e9]);
  }},
 10:{label:'Fama–French · USA, marked minus risikofri rente',unit:'%',ttl:1440,maxAge:110,run:async({get,unzip})=>{
  const pack=unzip(await get('https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp/F-F_Research_Data_Factors_daily_CSV.zip',{binary:true}));
  const file=Object.entries(pack).find(([name])=>/\.csv$/i.test(name))?.[1];
  if(!file)throw Error('CSV mangler i faktorarkiv');
  const text=new TextDecoder().decode(file);
  if(!/,\s*Mkt-RF\s*,/i.test(text))throw Error('Ukendt faktorformat');
  return text.split(/\r?\n/).slice(-900).flatMap(line=>{
   const m=line.match(/^\s*(\d{8})\s*,\s*([-+\d.]+)\s*,/);
   return m&&filled(m[2])&&+m[2]>-99 ? [[dateOf(m[1]),+m[2]]] : [];
  });
 }},
 17:{label:'Apple · unikke FIGI-koder for US0378331005',unit:'koder',ttl:1440,maxAge:4,noSignal:true,run:async({get})=>{
  // Instrument references, not exchange counts or measures of market liquidity.
  const reply=JSON.parse(await get('https://api.openfigi.com/v3/mapping',{
    method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify([{idType:'ID_ISIN',idValue:'US0378331005',marketSecDes:'Equity'}])
  }));
  const records=reply?.[0]?.data;
  if(!Array.isArray(records)||!records.length)throw Error('Intet FIGI-match');
  const ids=new Set(records.map(x=>x.figi).filter(x=>typeof x==='string'&&/^[A-Z0-9]{12}$/.test(x)));
  if(!ids.size)throw Error('Ugyldige FIGI-koder');
  return snapshot(ids.size);
 }},
 55:{label:'Danmark · LEI-koder med status ISSUED',unit:'koder',ttl:1440,maxAge:4,run:async({get})=>{
  const filters=new URLSearchParams({'filter[entity.legalAddress.country]':'DK','filter[registration.status]':'ISSUED','page[size]':'1'});
  const v=JSON.parse(await get('https://api.gleif.org/api/v1/lei-records?'+filters));
  const first=v.data?.[0]?.attributes;
  if(first?.entity?.legalAddress?.country!=='DK'||first?.registration?.status!=='ISSUED')throw Error('LEI-filter kunne ikke bekræftes');
  return snapshot(v.meta.pagination.total);
 }},
 56:{label:'Berkshire Hathaway · indberettet 13F-værdi',unit:'mia. USD',ttl:1440,maxAge:160,secret:'SEC_CONTACT',run:async({get,key})=>{
  const f=await submissions(get,key,'0001067983'),out=[];
  // Values in whole USD from the 2023 filing format. Never equate 13F assets with total AUM.
  for(let i=0;i<f.form.length&&out.length<4;i++){
   if(f.form[i]!=='13F-HR'||f.filingDate[i]<'2023-02-01')continue;
   const id=f.accessionNumber[i].replaceAll('-','');
   if(!/^\d{18}$/.test(id))continue;
   const txt=await get('https://www.sec.gov/Archives/edgar/data/1067983/'+id+'/primary_doc.xml',sec(key));
   const m=txt.match(/<([\w.-]+:)?tableValueTotal>\s*(\d+)\s*</i);
   if(m&&+m[2]>1e9)out.push([f.filingDate[i],+m[2]/1e9]);
  }
  return out;
 }},
 57:{label:'Apple · Form 4-indberetninger pr. afsluttet måned',unit:'indberetninger',ttl:1440,maxAge:50,secret:'SEC_CONTACT',run:async({get,key})=>{
  // Filing intensity, not net purchases. Drop the first partially observed month and the current one.
  const f=await submissions(get,key,'0000320193'),months=new Map();
  const first=f.filingDate.filter(Boolean).sort()[0],now=new Date();
  if(!f.form.includes('4')||!first)throw Error('Form 4-historik mangler');
  for(let k=24;k>=1;k--){
   const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-k+1,0)).toISOString().slice(0,10);
   if(end.slice(0,7)>first.slice(0,7))months.set(end.slice(0,7),[end,0]);
  }
  f.form.forEach((type,i)=>{let row=months.get(f.filingDate[i]?.slice(0,7));if(type==='4'&&row)row[1]++});
  return [...months.values()];
 }},
 58:{label:'XBRL · andel med valideringsfejl, 25 rapporter fra første resultatside',unit:'%',ttl:1440,maxAge:4,run:async({get})=>{
  const page=JSON.parse(await get('https://filings.xbrl.org/api/filings?page%5Bsize%5D=25'));
  const counts=page.data.map(v=>v.attributes.error_count);
  if(counts.length!==25||!counts.every(filled))throw Error('Fejltælling mangler');
  return [[day(),counts.filter(x=>+x>0).length*4]];
 }},
 59:{label:'Storbritannien · aktive PLC-selskaber',unit:'selskaber',ttl:1440,maxAge:4,secret:'COMPANIES_HOUSE_API_KEY',run:async({get,key})=>{
  const result=JSON.parse(await get('https://api.company-information.service.gov.uk/advanced-search/companies?company_type=plc&company_status=active&size=1',{headers:{Authorization:'Basic '+btoa(key+':')}}));
  if(result.items?.[0]?.company_type!=='plc'||result.items?.[0]?.company_status!=='active')throw Error('PLC-filter kunne ikke bekræftes');
  return snapshot(result.hits);
 }},
 60:{reason:'CVR kræver et registreret IT-system hos Datafordeleren og en API-nøgle eller OAuth. Vælg også den konkrete CVR-enhed og måling.'},
 61:{label:'Norge · AS-selskaber registreret som konkurs',unit:'selskaber',ttl:1440,maxAge:4,run:async({get})=>{
  const v=JSON.parse(await get('https://data.brreg.no/enhetsregisteret/api/enheter?organisasjonsform=AS&konkurs=true&size=1'));
  const first=v._embedded?.enheter?.[0];
  if(first?.organisasjonsform?.kode!=='AS'||first?.konkurs!==true)throw Error('Konkursfilter kunne ikke bekræftes');
  return snapshot(v.page.totalElements);
 }},
 64:{label:'AQR · amerikansk QMJ-afkast pr. måned',unit:'%',ttl:1440,maxAge:120,run:async({get,excel})=>{
  // The daily workbook is too large for a Worker. The monthly series is published in a separate AQR workbook.
  const base='https://www.aqr.com',path='/-/media/AQR/Documents/Insights/Data-Sets/Quality-Minus-Junk-Factors-Monthly.xlsx';
  let bytes=await get(base+path,{binary:true});
  if(bytes[0]!==80||bytes[1]!==75){
   // Some releases use a versioned media link. Trust links from AQR's own dataset page only.
   const html=await get(base+'/Insights/Datasets/Quality-Minus-Junk-Factors-Monthly');
   const href=html.replaceAll('\\/','/').match(/(?:https:\/\/www\.aqr\.com)?\/-\/media\/[^\s"'<>]*?Quality-Minus-Junk-Factors-Monthly\.xlsx(?:\?[^\s"'<>]*)?/i)?.[0];
   if(!href)throw Error('AQR returnerede ikke en projektmappe');
   const url=new URL(href.replaceAll('&amp;','&'),base);
   if(url.origin!==base||!url.pathname.toLowerCase().endsWith('/quality-minus-junk-factors-monthly.xlsx'))throw Error('Ukendt datalink');
   bytes=await get(url.href,{binary:true});
  }
  const norm=x=>String(x??'').toUpperCase().replace(/[^A-Z]/g,'');
  const isUS=x=>/^(?:US|USA|UNITEDSTATES|UNITEDSTATESOFAMERICA|USQMJ|USAQMJ|QMJUSA|QMJUS)$/.test(norm(x));
  function monthly(d){
   let txt=String(d??'').trim();
   if(!txt)return '';
   if(/^\d{5}(?:\.0+)?$/.test(txt))return dateOf(Number(txt));
   if(/^\d{4}[-\/]\d{1,2}$/.test(txt)){
    const [year,month]=txt.split(/[-\/]/).map(Number);
    return month<1||month>12?'':new Date(Date.UTC(year,month,0)).toISOString().slice(0,10)
   }
   if(/^\d{1,2}[-\/]\d{4}$/.test(txt)){
    const [month,year]=txt.split(/[-\/]/).map(Number);
    return month<1||month>12?'':new Date(Date.UTC(year,month,0)).toISOString().slice(0,10)
   }
   const m=txt.match(/^([A-Za-z]{3,9})[ \/-](\d{4})$/);
   if(m){const t=Date.parse(m[1]+' 1, '+m[2]+' UTC');if(Number.isFinite(t))return new Date(Date.UTC(+m[2],new Date(t).getUTCMonth()+1,0)).toISOString().slice(0,10)}
   return dateOf(d)
  }
  for(const sheetName of ['QMJ Factors','QMJ','Quality Minus Junk',0,1,2,3]){
   let sheet;
   try{sheet=excel(bytes,sheetName)}catch{continue}
   if(!sheet?.length)continue;
   // Some versions leave the first header blank. Dates are always in the first data column.
   const top=sheet.slice(0,75);
   if(typeof sheetName==='number'&&sheetName>1&&!top.some(r=>r?.some(x=>/QMJ/i.test(String(x)))))continue;
   const h=top.findIndex(r=>r?.some(isUS));
   if(h<0)continue;
   const k=sheet[h].findIndex(isUS),dateCol=sheet[h].findIndex(x=>/^(DATE|DATES|MONTH|YYYYMM|MONTHEND|MONTHENDDATE)$/.test(norm(x)));
   const candidates=dateCol<0?[0,1,2].filter(i=>i<k):[dateCol];
   for(const j of candidates){
    const rows=sheet.slice(h+1).flatMap(r=>{
     const d=monthly(r?.[j]),str=String(r?.[k]??'').trim(),pct=str.endsWith('%');
     const val=pct?str.slice(0,-1).trim():str;
     if(!d||!filled(val)||d<'1950-01-01'||d>day())return [];
     const x=+val*(pct?1:100);
     return Math.abs(x)<100?[[d,x]]:[]
    });
    if(rows.length)return rows;
   }
  }
  throw Error('QMJ-kolonne ikke fundet');
 }},
 65:{label:'USA · månedligt afkast af book-to-market-faktoren (JKP)',unit:'%',ttl:10080,maxAge:550,
  attribution:'Jensen, Kelly og Pedersen (2023), Is There a Replication Crisis in Finance? USA, be_me, vw_cap. Afkast omregnet til procent. CC BY-NC 4.0.',
  sourceUrl:'https://jkpfactors.com/data',licenseUrl:'https://creativecommons.org/licenses/by-nc/4.0/',
  run:async({get,unzip,csv})=>{
   const base='[usa]_[be_me]_[monthly]_[vw_cap]';
   const archive=await get('https://data.jkpfactors.com/public/'+encodeURIComponent(base)+'.zip',{binary:true});
   const bytes=unzip(archive)[base+'.csv'];
   if(!bytes)throw Error('JKP CSV mangler');
   const [header,...rows]=csv(new TextDecoder().decode(bytes));
   const fields=['location','name','freq','weighting','date','ret'].map(name=>header.indexOf(name));
   if(fields.includes(-1))throw Error('Ukendt JKP-format');
   return rows.flatMap(row=>{
    const [country,name,freq,weight,date,value]=fields.map(i=>row[i]);
    if(country!=='usa'||name!=='be_me'||freq!=='monthly'||weight!=='vw_cap'||!filled(value))return [];
    return [[date,Number(value)*100]];
   });
  }},
 66:{label:'Open Source Asset Pricing · book-to-market, USA',unit:'%',ttl:10080,maxAge:450,run:async({get})=>{
  // Official Chen & Zimmermann dataset, long_short_returns config. Use the HF row viewer to avoid copying the full release.
  const url='https://datasets-server.huggingface.co/rows?dataset=OpenSourceAP%2FCrossSection&config=long_short_returns&split=train';
  const head=JSON.parse(await get(url+'&offset=0&length=1'));
  if(!Number.isSafeInteger(head.num_rows_total)||head.num_rows_total<2)throw Error('Mangler antal observationer');
  const tail=JSON.parse(await get(url+'&offset='+Math.max(0,head.num_rows_total-80)+'&length=80'));
  return tail.rows.flatMap(({row})=>{const d=dateOf(row.date??row.yyyymm??row.month);return d&&filled(row.BM)?[[d,+row.BM]]:[]});
 }},
 68:{label:'USA · Damodarans implicitte risikopræmie, FCFE',unit:'%',ttl:10080,maxAge:450,run:async({get})=>{
  const page=await get('https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histimpl.html');
  if(!/FCFE/i.test(page))throw Error('Ukendt ERP-tabel');
  return [...page.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap(row=>{
   const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>m[1].replace(/<[^>]*>|&nbsp;|\s/g,''));
   const erp=cells.at(-1);
   if(cells.length<9||!/^\d{4}$/.test(cells[0])||!/^[-+\d.]+%$/.test(erp))return [];
   return [[cells[0]+'-12-31',parseFloat(erp)]];
  });
 }},
 69:{label:'OFR · globalt finansielt stress',unit:'indeks',ttl:720,maxAge:11,run:async({get,csv})=>{
  const agent={headers:{'User-Agent':'QuantAtlas/1.0 (financial research)'}};
  let body;
  try{body=await get('https://www.financialresearch.gov/financial-stress-index/data/fsi.csv',agent)}catch{}
  if(!body||!/OFR\s*FSI/i.test(body.slice(0,1500)))body=await get('https://www.financialresearch.gov/financial-stress-index/data/files/ofr-fsi.csv',agent);
  const rows=csv(body),header=rows.findIndex(r=>r.some(s=>/^OFR\s*FSI$/i.test(String(s).trim())));
  if(header<0)throw Error('FSI-kolonne ikke fundet');
  const idx=rows[header].findIndex(s=>/^OFR\s*FSI$/i.test(String(s).trim()));
  return rows.slice(header+1).flatMap(r=>{const d=dateOf(r[0]);return d&&filled(r[idx])?[[d,+r[idx]]]:[]}).slice(-800);
 }}
};
