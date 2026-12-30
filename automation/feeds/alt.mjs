// Provider-specific observations, not trading recommendations. All intervals in UTC.
// Only public provider endpoints are used. No intermediary credentials are forwarded.
import {fetchQuarterPower} from './power.mjs'
import { gdelt } from './gdelt.mjs'
import {clean} from './analysis.mjs'
import {parseWtiTable,spotMaxAge,wtiSourceURL} from './energy-prices.mjs'
const day=86400000, iso=t=>new Date(t).toISOString(), ymd=t=>iso(t).slice(0,10),
  ago=d=>ymd(Date.now()-d*day), compact=d=>ago(d).replaceAll('-',''),
  pad=n=>String(n).padStart(2,'0'), month=(y,m,d=1)=>y+'-'+pad(m)+'-'+pad(d),
  n=v=>v==null||String(v).trim()===''?NaN:Number(String(v).replace(/,/g,'')),
  bin={binary:true}, march=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],
  field=(obj,k)=>obj.findIndex(x=>String(x).replace(/^\uFEFF/,'').trim().toLowerCase()===k.toLowerCase()),
  parse=(s)=>JSON.parse(s), last=(rows,num=120)=>rows.filter(([t,v])=>Number.isFinite(v)&&Number.isFinite(Date.parse(t))&&Date.parse(t)<=Date.now()).sort((a,b)=>Date.parse(a[0])-Date.parse(b[0])).slice(-num),
  q=(base,p)=>base+'?'+new URLSearchParams(p).toString();
function excelDate(v) {
  if(v instanceof Date)return ymd(v);
  if(typeof v==='number'&&v>12000&&v<100000)return ymd((Math.floor(v)-25569)*day);
  const s=String(v??'').trim(); let m=s.match(/^(\d{4})[mM\/-](\d{1,2})(?:[\/-](\d{1,2}))?$/);
  if(m)return month(m[1],m[2],m[3]||1);
  if((/\d{4}/.test(s))&&Number.isFinite(Date.parse(s)))return ymd(Date.parse(s));
  return '';
}
async function oil({get,excel}){
  // EIA's open spot-price workbook offers the same RWTC data without a v2 key.
  let points=[];
  try{
    const r=excel(await get('https://www.eia.gov/dnav/pet/hist_xls/RWTCd.xls',bin),1);
    points=clean(r.slice(-160).map(v=>[excelDate(v[0]),v[1]]),Date.now());
  }catch(error){
    if(error?.message==='HTTP 429')throw error;
  }
  const newest=points.at(-1)?.[0];
  if(!points.length||Date.now()-newest>spotMaxAge*day){
    try{
      const table=parseWtiTable(await get(wtiSourceURL),Date.now());
      if(table.length&&(!points.length||table.at(-1)[0]>newest))points=clean([...points,...table],Date.now());
    }catch(error){
      if(!points.length)throw error;
    }
  }
  return points.slice(-120).map(([time,value])=>[ymd(time),value]);
}
async function jodi({get,csv}){
  // Filter annual primary-table rows before materialising a potentially large CSV.
  const year=new Date().getUTCFullYear(),rows=[];
  for(const y of [year,year-1]){
    try{
      const f=await get('https://www.jodidata.org/_resources/files/downloads/oil-data/annual-csv/primary/'+(y===year?'primaryyear':'')+y+'.csv',{linesMatching:s=>s.includes('CRUDEOIL')&&s.includes('INDPROD')&&s.includes('KBD')});
      const head=f.split('\n',1)[0],sep=head.includes(';')?';':',';
      const filter=f.split(/\r?\n/).filter(s=>s.includes('CRUDEOIL')&&s.includes('INDPROD')&&s.includes('KBD')&&s.includes('SA'));
      const [h,...r]=csv([head,...filter].join('\n'),sep);
      const col=k=>field(h,k),v=col('OBS_VALUE'),c=col('ASSESSMENT_CODE');
      for(const x of r){
        if(x[col('REF_AREA')]!=='SA'||x[col('ENERGY_PRODUCT')]!=='CRUDEOIL'||x[col('FLOW_BREAKDOWN')]!=='INDPROD'||x[col('UNIT_MEASURE')]!=='KBD'||String(x[c])==='4')continue;
        const amount=n(x[v]);if(amount>0)rows.push([excelDate(x[col('TIME_PERIOD')]),amount]);
      }
    }catch{}
  }
  return last(rows);
}
async function rigs({get}){
  // Both official summaries list a monthly International row beside US and Canadian weekly data.
  let failure;
  for(const url of ['https://rigcount.bakerhughes.com/','https://bakerhughesrigcount.gcs-web.com/rig-count-overview']){
    try{
      const html=await get(url);
      for(const row of html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]){
        const cells=Array.from(row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi),m=>m[1].replace(/<[^>]+>|&nbsp;|&#160;/gi,' ').trim());
        if(!/^International$/i.test(cells[0]))continue;
        const md=s=>{const m=s?.match(/([A-Za-z]{3})[a-z]*\s+(20\d{2})/i),i=m?march.indexOf(m[1].toUpperCase()):-1;return i>=0?month(m[2],i+1):''};
        const count=n(cells[2]),change=n(cells[3]?.replace(/\s+/g,'').replace(/−/g,'-'));
        if(!Number.isSafeInteger(count)||count<=0||!md(cells[1]))continue;
        const result=[[md(cells[1]),count]];
        if(Number.isSafeInteger(change)&&count-change>0&&md(cells[4])<md(cells[1]))result.push([md(cells[4]),count-change]);
        return last(result);
      }
    }catch(error){failure=error}
  }
  throw failure||Error('nodata');
}
async function suez({get,csv}){
  try{
    const d=parse(await get(q('https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query',{where:"portid='chokepoint1'",outFields:'year,month,day,n_total',orderByFields:'date DESC',resultRecordCount:100,returnGeometry:false,f:'json'})));
    if(d.error?.code===429)throw Error('HTTP 429');
    const rows=last(d.features.map(({attributes:a})=>[month(a.year,a.month,a.day),n(a.n_total)]).filter(([,v])=>Number.isSafeInteger(v)&&v>=0));
    if(rows.length)return rows;
  }catch{}
  // PortWatch also publishes this exact dataset as an ArcGIS Hub CSV. Rows are not sorted.
  const text=await get('https://hub.arcgis.com/api/v3/datasets/3da2b9ca97684916b75c4013f95d18ab_0/downloads/data?format=csv&spatialRefId=4326&where=1%3D1',
    {linesMatching:line=>line.includes('chokepoint1,'),timeoutMs:35000});
  const [head,...rows]=csv(text);
  const [id,y,m,d,total]=['portid','year','month','day','n_total'].map(k=>field(head,k));
  if(Math.min(id,y,m,d,total)<0)throw Error('nodata');
  return last(rows.filter(r=>r[id]==='chokepoint1'&&Number.isSafeInteger(n(r[total]))&&n(r[total])>=0)
    .map(r=>[month(r[y],r[m],r[d]),n(r[total])]),100);
}
async function pink({get,excel}){
  let url='https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx';
  try{
    const html=await get('https://www.worldbank.org/en/research/commodity-markets');
    const match=html.match(/https:\/\/thedocs\.worldbank\.org\/en\/doc\/[\w/-]+\/CMO-Historical-Data-Monthly\.xlsx/i);if(match)url=match[0];
  }catch{}
  const table=excel(await get(url,bin),'Monthly Prices');
  for(const h of table.slice(0,15)){
    const col=h.findIndex(s=>/^gold$/i.test(String(s).trim()));if(col<0)continue;
    return last(table.slice(-160).map(r=>[excelDate(r[0]),n(r[col])]));
  }
  return [];
}
async function entsoe({get,key}){
  const zone='10YDK-1--------W';
  const result=await get(q('https://web-api.tp.entsoe.eu/api',{securityToken:key,documentType:'A44',in_Domain:zone,out_Domain:zone,periodStart:compact(3)+'0000',periodEnd:compact(-1)+'0000'}));
  const rows=[];
  for(const block of result.match(/<Period>[\s\S]*?<\/Period>/gi)||[]){
    const start=Date.parse(block.match(/<start>([^<]+)<\/start>/i)?.[1]);
    const resolution=block.match(/<resolution>PT(\d+)(M|H)<\/resolution>/i);
    if(!resolution||!Number.isFinite(start))continue;
    const dt=n(resolution[1])*(resolution[2]==='H'?60:1)*60000;
    for(const m of block.matchAll(/<Point>\s*<position>(\d+)<\/position>\s*<price\.amount>([^<]+)<\/price\.amount>/gi)){
      rows.push([iso(start+(n(m[1])-1)*dt),n(m[2])]);
    }
  }
  return last(rows);
}
async function wiki({get}){
  const url='https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/user/Bitcoin/daily/'+compact(90)+'/'+compact(1);
  const json=parse(await get(url,{headers:{'User-Agent':'QuantAtlas/1.0 (https://quant-atlas-dk.doriansorian.chatgpt.site/)'}}));
  return last(json.items.map(x=>[month(x.timestamp.slice(0,4),x.timestamp.slice(4,6),x.timestamp.slice(6,8)),n(x.views)]));
}
export const alt={
  9:gdelt,
  11:{label:'WTI-spotpris i Cushing',unit:'USD/tønde',ttl:360,maxAge:spotMaxAge,run:oil,
    attribution:'U.S. Energy Information Administration (EIA). Daglig spotpris for WTI i Cushing, Oklahoma (RWTC).',
    sourceUrl:wtiSourceURL},
  21:{label:'Største søgetrend i USA · nedre skøn',unit:'søgninger',ttl:60,maxAge:1,run:async({get})=>{
    const rss=await get('https://trends.google.com/trending/rss?geo=US');
    const counts=Array.from(rss.matchAll(/<ht:approx_traffic>\s*([\d,.]+)\s*([KMB]?)\+?\s*<\/ht:approx_traffic>/gi),m=>n(m[1])*({K:1e3,M:1e6,B:1e9}[m[2].toUpperCase()]||1)).filter(Number.isFinite);
    if(!counts.length)return [];
    // One aggregate snapshot per hour, not the volume for a fixed search term.
    return [[iso(Math.floor(Date.now()/3600000)*3600000),Math.max(...counts)]];
  }},
  23:{label:'Elspot i Vestdanmark · DK1',unit:'DKK/MWh',ttl:15,maxAge:1,
  attribution:'Energinet, Energi Data Service. DayAheadPriceDKK for DK1 pr. MWh, dateret ved starten af leveringskvarteret i UTC.',
  sourceUrl:'https://www.energidataservice.dk/tso-electricity/DayAheadPrices',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
  run:async({get})=>{
    const now=Date.now(),zones=await fetchQuarterPower(get,now)
    return zones.find(zone=>zone.id==='DK1')?.points.filter(([t])=>t<=now).slice(-120)||[]
  }},
  70:{label:'Elspot i Vestdanmark · DK1',unit:'EUR/MWh',ttl:15,maxAge:1,secret:'ENTSOE_TOKEN',run:entsoe},
  71:{label:'Amerikansk majs · producentpris',unit:'USD/bushel',ttl:1440,maxAge:110,secret:'USDA_API_KEY',run:async({get,key})=>{
    const data=parse(await get(q('https://quickstats.nass.usda.gov/api/api_GET/',{key,source_desc:'SURVEY',sector_desc:'CROPS',commodity_desc:'CORN',agg_level_desc:'NATIONAL',domain_desc:'TOTAL',freq_desc:'MONTHLY',short_desc:'CORN, GRAIN - PRICE RECEIVED, MEASURED IN $ / BU',year__GE:new Date().getUTCFullYear()-5,format:'JSON'})));
    return last(data.data.map(r=>[month(r.year,march.indexOf(r.reference_period_desc)+1),n(r.Value)]));
  }},
  72:{label:'Saudi-Arabiens råolieproduktion',unit:'1.000 tønder/dag',ttl:1440,maxAge:130,run:jodi},
  73:{label:'Borerigge uden for USA og Canada',unit:'rigge',ttl:1440,maxAge:85,run:rigs,
    attribution:'Baker Hughes Rig Count, International. Månedlige borerigge uden for USA og Canada.',sourceUrl:'https://rigcount.bakerhughes.com/'},
  74:{label:'Guld · månedsgennemsnit',unit:'USD/troy ounce',ttl:1440,maxAge:85,run:pink},
  78:{label:'Geopolitisk risiko · GPR',unit:'indeks',ttl:1440,maxAge:80,run:async({get,excel})=>{
    const rows=excel(await get('https://www.matteoiacoviello.com/gpr_files/data_gpr_export.xls',bin));
    const header=rows.find(r=>field(r,'GPR')!==-1&&field(r,'month')!==-1);if(!header)return [];
    const v=field(header,'GPR'),t=field(header,'month');
    return last(rows.slice(-160).map(r=>[excelDate(r[t]),n(r[v])]));
  }},
  79:{label:'Daglige skibspassager i Suezkanalen',unit:'skibe',ttl:720,maxAge:21,run:suez},
  83:{label:'New York · højeste døgntemperatur',unit:'°C',ttl:720,maxAge:15,run:async({get})=>{
    const d=parse(await get(q('https://www.ncei.noaa.gov/access/services/data/v1',{dataset:'daily-summaries',stations:'USW00094728',dataTypes:'TMAX',startDate:ago(95),endDate:ago(1),units:'metric',format:'json'})));
    return last(d.map(r=>[r.DATE,n(r.TMAX)]));
  }},
  86:{label:'Sentinel-2 · skydække på billeder ved Rotterdam',unit:'%',ttl:360,maxAge:14,run:async({get})=>{
    const d=parse(await get(q('https://stac.dataspace.copernicus.eu/v1/collections/sentinel-2-l2a/items',{bbox:'4.04,51.92,4.05,51.93',datetime:ago(90)+'T00:00:00Z/..',limit:80})));
    return last(d.features.map(({properties:p})=>[p.datetime||p.start_datetime,n(p['eo:cloud_cover'])]).filter(([,v])=>v>=0&&v<=100));
  }},
  87:{label:'Wikipedia · Bitcoin på engelsk',unit:'visninger/dag',ttl:720,maxAge:6,run:wiki},
  98:{label:'USA · økonomisk-politisk usikkerhed',unit:'indeks',ttl:720,maxAge:10,run:async({get,csv})=>{
    const [h,...rows]=csv(await get('https://www.policyuncertainty.com/media/All_Daily_Policy_Data.csv'));
    const [y,m,d,j]=['year','month','day','daily_policy_index'].map(k=>field(h,k));
    if(Math.min(y,m,d,j)<0)return [];
    return last(rows.slice(-180).map(r=>[month(r[y],r[m],r[d]),n(r[j])]));
  }}
};
