// All dates designate reference periods, never an assertion that the observation
// was available for trading at the beginning of its reference period.
const day=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
const year=()=>new Date().getUTCFullYear();
const num=n=>{
 if(typeof n==='number')return n;
 if(typeof n!=='string'||!n.trim())return NaN;
 const v=n.trim().replace(/\s/g,'').replace(',','.');
 return /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(v)?Number(v):NaN
};
function date(v){
 if(v instanceof Date)return v.toISOString().slice(0,10);
 if(typeof v==='number'&&v>25000&&v<100000)return new Date((Math.floor(v)-25569)*86400000).toISOString().slice(0,10);
 let t=String(v).trim(),m;
 if((m=t.match(/^(\d{4})[ :-]?[QK]([1-4])$/i)))return m[1]+'-'+String(+m[2]*3-2).padStart(2,'0')+'-01';
 if((m=t.match(/^(\d{4})(?:[-M/]?(\d{2})(?:[-/]?(\d{2}))?)?(?:T.*)?$/i)))return m[1]+'-'+(m[2]||'01')+'-'+(m[3]||'01');
 return ''
}
const series=rows=>rows.map(([t,v])=>[date(t),num(v)]).filter(([t,v])=>t&&Number.isFinite(v)&&t<=day(0)&&!Number.isNaN(Date.parse(t))).sort(([a],[b])=>a.localeCompare(b)).slice(-180);
const metric=(label,unit,ttl,maxAge,load,secret)=>({label,unit,ttl,maxAge,...(secret?{secret}:{}),run:async ctx=>series(await load(ctx))});
const json=async(get,url)=>JSON.parse((await get(url)).replace(/^\ufeff/,''));
const sdmx=async({get,csv},url)=>{
 let text=await get(url),rows=csv(text,text.split('\n')[0].includes(';')?';':','),header=rows.shift().map(v=>String(v).trim().toUpperCase());
 let d=header.indexOf('TIME_PERIOD'),v=header.indexOf('OBS_VALUE');
 if(d<0||v<0)throw Error('SDMX-kolonner mangler');
 return rows.map(a=>[a[d],a[v]]);
};
const ecb=(ctx,seriesId)=>sdmx(ctx,'https://data-api.ecb.europa.eu/service/data/'+seriesId+'?format=csvdata&lastNObservations=100');
function attr(s,k){return s.match(new RegExp('\\b'+k+'\\s*=\\s*["\\x27]([^"\\x27]+)["\\x27]','i'))?.[1]}
async function dst({get,csv}){
 // PRIS01, all items, index (2025=100). A fixed selector avoids a second metadata request.
 try{
  const [head,...rows]=csv(await get('https://api.statbank.dk/v1/data/PRIS01/CSV?lang=da&valuePresentation=Code&VAREGR=000000&ENHED=100&Tid=*'),';');
  const cols=['VAREGR','ENHED','TID','INDHOLD'].map(k=>head.indexOf(k));
  const result=rows.filter(r=>r[cols[0]]==='000000'&&r[cols[1]]==='100'&&/^\d{4}M(?:0[1-9]|1[0-2])$/.test(r[cols[2]])&&num(r[cols[3]])>0)
   .map(r=>[r[cols[2]],r[cols[3]]]);
  if(result.length)return result.slice(-60);
 }catch{}
 // The OECD exchange flow carries the national CPI in the original base year.
 // Its standard presentation flow uses 2015 and must not be mixed into PRIS01.
 try{
  const [header,...rows]=csv(await get('https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_PRICES_EXC_C18@DF_PRICES_EXCHANGE_COICOP18,1.0/DNK.M.N.CPI.IX._T.N._Z?lastNObservations=12&format=csvfile'));
  const keys={REF_AREA:'DNK',FREQ:'M',METHODOLOGY:'N',MEASURE:'CPI',UNIT_MEASURE:'IX',EXPENDITURE:'_T',ADJUSTMENT:'N',TRANSFORMATION:'_Z',BASE_PER:'2025Y',UNIT_MULT:'0',OBS_STATUS:'A'};
  const valid=Object.entries(keys).map(([k,v])=>[header.indexOf(k),v]);
  const t=header.indexOf('TIME_PERIOD'),v=header.indexOf('OBS_VALUE');
  const result=rows.filter(r=>valid.every(([i,value])=>r[i]===value)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r[t])&&num(r[v])>0)
   .map(r=>[r[t],r[v]]);
  if(result.length)return result;
 }catch{}
 // The publisher also maintains a monthly HTML table on dst.dk.
 const html=await get('https://www.dst.dk/da/Statistik/emner/oekonomi/prisindeks/forbrugerprisindeks');
 const table=html.match(/<table\b[^>]*>\s*<caption>\s*Forbrugerprisindeks\s*<\/caption>[\s\S]*?<\/table>/i);
 if(!table||!/2025\s*=\s*100/.test(html.slice(Math.max(0,table.index-1200),table.index)))throw Error('nodata');
 const months=[...table[0].matchAll(/<th\b[^>]*>\s*([a-z]{3})\s*<\/th>/gi)].map(m=>m[1]);
 if(months.join(' ')!=='Jan Feb Mar Apr Maj Jun Jul Aug Sep Okt Nov Dec')throw Error('nodata');
 const result=[];
 for(const [row] of table[0].matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
  const [y,...values]=[...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>m[1].replace(/<[^>]*>/g,'').trim());
  if(!/^20\d\d$/.test(y)||values.length!==12)continue;
  values.forEach((v,i)=>{if(num(v)>0)result.push([y+'M'+String(i+1).padStart(2,'0'),v])});
 }
 return result.sort(([a],[b])=>a.localeCompare(b)).slice(-60);
}
async function policyUS(ctx){
 const start=(year()-6)+'-01';
 try{
  const rows=await sdmx(ctx,'https://stats.bis.org/api/v1/data/WS_CBPOL/M.US?startPeriod='+start+'&format=csvfile');
  if(series(rows).length)return rows;
 }catch{}
 // BIS's wide bulk CSV includes both month and day columns (over 30,000 columns).
 // Only decode the M.US numeric block. Free text to its left can contain commas.
 const files=ctx.unzip(await ctx.get('https://data.bis.org/static/bulk/WS_CBPOL_csv_col.zip',{binary:true}));
 const file=files['WS_CBPOL_csv_col.csv'];
 if(!file)throw Error('nodata');
 const lines=new TextDecoder().decode(file).split(/\r?\n/);
 const periods=lines[0].split(',').map(s=>s.trim());
 const offset=periods.indexOf('Series')+1;
 const row=lines.find(s=>/^M,Monthly,US,/.test(s));
 if(!offset||!row?.includes(',M:US,'))throw Error('nodata');
 const values=row.split(',M:US,')[1].split(',');
 if(values.length!==periods.length-offset)throw Error('nodata');
 return periods.slice(offset).flatMap((t,i)=>/^\d{4}-(0[1-9]|1[0-2])$/.test(t)&&t>=start&&Number.isFinite(num(values[i]))?[[t,values[i]]]:[]);
}
function dkDate(v){
 const s=String(v).trim();
 let d=s.match(/^(\d{4})(?:M|-|\/)?(\d\d)(?:D|-|\/)?(\d\d)(?:T.*)?$/i);
 if(d)return d.slice(1).join('-');
 d=s.match(/^(\d\d)[-.\/](\d\d)[-.\/](\d{4})$/);
 return d?d.slice(1).reverse().join('-'):''
}
function national(xml){
 const out=[];
 let stamp='';
 for(const [raw] of xml.matchAll(/<(?:[\w-]+:)?(?:dailyrates?|currency|currencyrate|exchange_rate|exchangerate|rate|Cube|day|date|rates|valuta)\b[^>]*>/ig)){
   const when=dkDate(attr(raw,'id')||attr(raw,'date')||attr(raw,'time')||attr(raw,'dato'));
   if(when)stamp=when;
   if((attr(raw,'code')||attr(raw,'currency')||attr(raw,'currencycode')||'').toUpperCase()!=='USD')continue;
   const v=num(attr(raw,'rate')||attr(raw,'value')||attr(raw,'kurs'));
   if(stamp&&v>100&&v<3000)out.push([stamp,v/100]);
 }
 return out;
}
async function dkk({get,csv}){
 try{
  const a=national(await get('https://www.nationalbanken.dk/api/currencyratesxmlhistory?lang=en'));
  if(a.length>1)return a;
 }catch{}
 const {variables}=await json(get,'https://api.statbank.dk/v1/tableinfo/DNVALD?lang=da');
 const params=new URLSearchParams({lang:'da',valuePresentation:'Code',timeOrder:'Ascending'});
 for(const v of variables){
   if(v.time||/^tid$/i.test(v.id)){
    const days=v.values.map(x=>x.id).filter(x=>dkDate(x)&&dkDate(x)<=day(0)).sort((a,b)=>dkDate(a).localeCompare(dkDate(b))).slice(-90);
    params.set(v.id,days.length?days.join(','):'*');continue
   }
   const target=v.values.find(x=>/^USD$/i.test(x.id)||/amerikanske dollar|US dollar/i.test(x.text))
      ||v.values.find(x=>/^valutakurs.*100/i.test(x.text))||v.values.find(x=>/^opgørelsesdag|^ultimo/i.test(x.text))||(v.values.length===1?v.values[0]:null);
   if(!target)throw Error('DNVALD har nye kategorier');
   params.set(v.id,target.id);
 }
 const rows=csv(await get('https://api.statbank.dk/v1/data/DNVALD/CSV?'+params),';');
 return rows.map(r=>[dkDate(r.find(x=>dkDate(x))),num(r.at(-1))/100]).filter(([d,v])=>d&&v>1&&v<30)
}
function phillyPeriod(v){
 let s=String(v??'').trim().toUpperCase().replace(/\s+/g,''),m;
 if((m=s.match(/^((?:19|20)\d{2})[:.\/\-]?(?:QTR|Q|K|T)?0?([1-4])$/)))return m[1]+'Q'+m[2];
 if((m=s.match(/^(?:QTR|Q|K|T)?0?([1-4])(?:ST|ND|RD|TH)?(?:QTR|Q)?[:.\/\-]?((?:19|20)\d{2})$/)))return m[2]+'Q'+m[1];
 if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/((?:19|20)\d\d)$/)))return m[3]+'Q'+Math.ceil(+m[1]/3);
 if((typeof v==='number'&&v>=18000&&v<70000)||/^\d{4}-\d\d-\d\d/.test(s)||v instanceof Date){
   const t=typeof v==='number'?new Date((v-25569)*86400000):new Date(v);
   if(Number.isFinite(+t))return t.getUTCFullYear()+'Q'+(1+Math.floor(t.getUTCMonth()/3))
 }
 return ''
}
function phillyRows(rows){
 const header=rows.slice(0,35).find(r=>r.some(c=>/first|1st|advance/i.test(String(c)))&&r.some(c=>/second|2nd|prelim/i.test(String(c))));
 const n=header?header.findIndex(c=>/first|1st|advance/i.test(String(c))):-1;
 const out=[];
 for(const r of rows){
  let col=r.slice(0,4).findIndex(v=>phillyPeriod(v));
  let q=phillyPeriod(r[col]);
  if(!q&&/^(19|20)\d{2}$/.test(String(r[0]))&&/^Q?[1-4]$/i.test(String(r[1]))){col=1;q=r[0]+'Q'+String(r[1]).slice(-1)}
  if(!q)continue;
  const raw=r[n>col?n:col+1];
  const x=num(String(raw??'').trim().replace(/[−–]/g,'-').replace(/%$/,'').replace(/^\((.*)\)$/,'-$1'));
  if(Math.abs(x)<150)out.push([q,x]);
 }
 return out;
}
function boj(obj){
 if(!obj||typeof obj!=='object')return [];
 if(Array.isArray(obj.SURVEY_DATES)&&Array.isArray(obj.VALUES))return obj.SURVEY_DATES.map((d,i)=>[d,obj.VALUES[i]]);
 return Object.values(obj).flatMap(boj)
}
async function boe({get,unzip,excel}){
 const bytes=await get('https://www.bankofengland.co.uk/-/media/boe/files/statistics/yield-curves/glcnominalmonthedata.zip',{binary:true});
 const files=unzip(bytes);
 const matches=Object.keys(files).filter(f=>/\.xlsx$/i.test(f)&&!f.includes('~')).sort().reverse();
 for(const name of matches.slice(0,3)){
  const book=files[name],t=new TextDecoder().decode(unzip(book)['xl/workbook.xml']);
  const label=[...t.matchAll(/<sheet\b[^>]*>/ig)].map(m=>attr(m[0],'name')).find(v=>/spot/i.test(v)&&!/short|forward/i.test(v));
  if(!label)continue;
  const tab=excel(book,label);
  const i=tab.slice(0,20).findIndex(r=>r.some(v=>num(v)===10)&&r.some(v=>num(v)===5)&&r.some(v=>num(v)===2));
  if(i<0)continue;
  const n=tab[i].findIndex(v=>num(v)===10);
  const out=tab.slice(i+1).filter(r=>date(r[0])&&num(r[n])>-20&&num(r[n])<80).map(r=>[r[0],r[n]]);
  if(out.length)return out;
 }
 throw Error('Rentekurvens kolonne blev ikke fundet');
}
function usTreasury(text){
 let rows=[];
 for(let [chunk] of text.matchAll(/<m:properties\b[^>]*>[\s\S]*?<\/m:properties>/g)){
  let val=tag=>chunk.match(new RegExp('<d:'+tag+'(?:\\s[^>]*)?>([^<]+)</d:'+tag+'>'))?.[1];
  rows.push([val('NEW_DATE'),num(val('BC_10YEAR'))-num(val('BC_2YEAR'))]);
 }
 return rows;
}
async function fedNow({get}){
 let html=await get('https://www.atlantafed.org/research-and-data/data/gdpnow');
 let clean=html.replace(/\balt=["']([^"']+)["']/gi,'>$1<').replace(/<[^>]*>/g,' ').replace(/&nbsp;|\s+/g,' ').replace(/\s+/g,' ');
 // Accept only a dated official statement, never a quarter target as the observation date.
 let m=clean.match(/On ([A-Z][a-z]+ \d{1,2}, \d{4}), the GDPNow model estimate for real GDP growth in the [\w -]+ quarter of \d{4} (?:is|was) (-?[\d.]+) percent/i);
 if(!m)m=clean.match(/(?:Latest estimate|GDPNow model estimate)[^%]{0,60}?(-?[\d.]+) percent\s*[—–,\-:]?\s*([A-Z][a-z]+ \d{1,2}, \d{4})/i);
 if(!m)m=clean.match(/(-?[\d.]+)\s*%+\s*(?:First|Second|Third|Fourth)[ -]Quarter GDPNow Estimate for \d{4}:Q\d\s*Updated:\s*([A-Z][a-z]+ \d{1,2}, \d{4})/i);
 if(!m)throw Error('Dateret GDPNow-prognose mangler');
 let d=/^[A-Z]/i.test(m[1])?m[1]:m[2],v=d===m[1]?m[2]:m[1];
 return [[new Date(d+' UTC'),v]];
}
export const macro={
 1:metric('USA · effektiv federal funds-rente','%',360,10,async({get,csv})=>csv(await get('https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFF&cosd='+day(160))).slice(1)),
 6:metric('Euroområdet · €STR','%',360,10,x=>ecb(x,'EST/B.EU000A2X2A25.WT')),
 13:{...metric('Danmark · forbrugerprisindeks','indeks',1440,80,dst),
  attribution:'Danmarks Statistik, PRIS01. Nationalt forbrugerprisindeks, alle varer og tjenester, 2025 = 100. Ved udfald bruges samme indeks fra OECD (COICOP 2018) eller Danmarks Statistiks månedstabel.',
  sourceUrl:'https://www.statistikbanken.dk/PRIS01'},
 18:metric('USA · BIS-styringsrente','%',1440,100,policyUS),
 24:metric('USA · ledighed ved første udgivelse','%',1440,85,async({get,key})=>{
  const out=await json(get,'https://api.stlouisfed.org/fred/series/observations?series_id=UNRATE&file_type=json&output_type=4&realtime_start=1776-07-04&realtime_end=9999-12-31&observation_start='+(year()-8)+'-01-01&api_key='+encodeURIComponent(key));
  return out.observations.map(x=>[x.date,x.value])
 },'FRED_API_KEY'),
 25:metric('USA · real BNP-vækst pr. år','%',1440,1050,async({get})=>(await json(get,'https://api.worldbank.org/v2/country/USA/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=80'))[1].map(x=>[x.date,x.value])),
 26:metric('IMF · global BNP-vækst, afsluttede år','%',1440,1050,async({get})=>{
   const r=await json(get,'https://www.imf.org/external/datamapper/api/v1/NGDP_RPCH/WEOWORLD');
   return Object.entries(r.values.NGDP_RPCH.WEOWORLD).filter(([k])=>+k<year())
 }),
 27:metric('Nationalbanken · USD/DKK','DKK',360,10,dkk),
 28:metric('Norges Bank · USD/NOK','NOK',360,10,x=>sdmx(x,'https://data.norges-bank.no/api/data/EXR/B.USD.NOK.SP?format=csv&locale=en&startPeriod='+day(150))),
 29:metric('EU · sæsonkorrigeret ledighed','%',1440,105,async({get})=>{
  const r=await json(get,'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m?lang=en&freq=M&unit=PC_ACT&age=TOTAL&sex=T&s_adj=SA&geo=EU27_2020&sinceTimePeriod='+(year()-6)+'-01');
  return Object.entries(r.dimension.time.category.index).map(([k,i])=>[k,r.value[i]])
 }),
 30:metric('USA · OECD’s ledende indikator','indeks',1440,110,x=>sdmx(x,'https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_CLI,4.1/USA.M.LI...AA...H?format=csvfilewithlabels&startPeriod='+(year()-7)+'-01')),
 31:metric('USA · ledighed, BLS direkte eller via FRED','%',1440,90,async({get,csv})=>{
   try{const r=await json(get,'https://api.bls.gov/publicAPI/v1/timeseries/data/LNS14000000');
   return r.Results.series[0].data.filter(x=>/^M(0[1-9]|1[0-2])$/.test(x.period)).map(x=>[x.year+x.period,x.value])}catch{
   return csv(await get('https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE&cosd='+(year()-5)+'-01-01')).slice(1)
   }
 }),
 32:metric('USA · real BNP-vækst, årliggjort','%',1440,210,async({get,key})=>{
  const r=await json(get,'https://apps.bea.gov/api/data/?UserID='+encodeURIComponent(key)+'&method=GetData&datasetname=NIPA&TableName=T10101&Frequency=Q&Year=ALL&ResultFormat=JSON');
  return r.BEAAPI.Results.Data.filter(x=>Number(x.LineNumber)===1).map(x=>[x.TimePeriod,x.DataValue])
 },'BEA_API_KEY'),
 33:metric('Tokyo · USD/JPY kl. 17 lokal tid','JPY',360,12,async({get})=>boj(await json(get,'https://www.stat-search.boj.or.jp/api/v1/getDataCode?format=json&lang=en&db=FM08&code=FXERD04&startDate='+day(150).slice(0,7).replaceAll('-','')))),
 34:metric('Storbritannien · 10-årig spotrente, månedlig','%',1440,85,boe),
 35:metric('USA · BNP-vækst ved første udgivelse','%',1440,230,async({get,excel})=>{
   const bytes=await get('https://www.philadelphiafed.org/-/media/FRBP/Assets/Surveys-And-Data/real-time-data/data-files/xlsx/routput_first_second_third.xlsx?hash=AB8BB59BBBF6840DE1448851E90D7A80&sc_lang=en',{binary:true});
   for(const sheet of [0,1,2]){
    try{const x=phillyRows(excel(bytes,sheet));if(x.length)return x}catch{}
   }
   throw Error('Ingen kvartalsobservationer i Philadelphia Feds regneark');
 }),
 36:metric('GDPNow · USA, årliggjort BNP-skøn','%',360,32,fedNow),
 37:metric('USA · renteforskel 10 år minus 2 år','pct.point',360,10,async({get})=>{
   const url='https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=';
   let rows=usTreasury(await get(url+year()));if(rows.length<40)rows=[...usTreasury(await get(url+(year()-1))),...rows];return rows;
 }),
 38:metric('USA · detailhandel og restauranter, sæsonkorrigeret','mio. USD',1440,95,async({get,key})=>{
   const r=await json(get,'https://api.census.gov/data/timeseries/eits/marts?get=cell_value&category_code=44X72&data_type_code=SM&seasonally_adj=yes&error_data=no&time=from%20'+(year()-5)+'-01&key='+encodeURIComponent(key));
   const h=r.shift();return r.map(row=>[row[h.indexOf('time')],row[h.indexOf('cell_value')]])
 },'CENSUS_API_KEY'),
 49:metric('New York Fed · SOFR','%',360,10,async({get})=>(await json(get,'https://markets.newyorkfed.org/api/rates/secured/sofr/last/100.json')).refRates.map(x=>[x.effectiveDate,x.percentRate])),
 50:metric('ECB · EUR/USD','USD',360,10,async({get})=>{
   const text=await get('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml');
   return [...text.matchAll(/<Cube\s+time=['"]([^'"]+)['"]\s*>([\s\S]*?)<\/Cube>/gi)].map(m=>[m[1],m[2].match(/currency=['"]USD['"]\s+rate=['"]([\d.]+)['"]/i)?.[1]]);
 }),
 53:metric('Riksbanken · EUR/SEK','SEK',360,10,async({get})=>(await json(get,'https://api.riksbank.se/swea/v1/Observations/SEKEURPMI/'+day(150)+'/'+day(0))).map(x=>[x.date,x.value])),
 99:metric('ECB · langsigtet inflationsforventning','%',1440,185,async x=>{
   try{return await ecb(x,'SPF/Q.U2.HICP.POINT.LT.Q.AVG')}
   catch{return sdmx(x,'https://data-api.ecb.europa.eu/service/data/SPF/Q.U2.HICP.POINT.LT.Q.AVG?startPeriod=2010-Q1&format=csvdata')}
 })
};
