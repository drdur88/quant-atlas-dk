// QuantAtlas: US derivatives and public market data. Every point is dated by
// the source's observation date. COT & swaps observations predate publication.
const day = ms => new Date(ms).toISOString().slice(0,10);
const recent = n => {
  const days=[];
  // Avoid unpublished US sessions. US DST does not affect the date after 23:00 UTC.
  for(let ms=Date.now()-23*3600000;days.length<n;ms-=86400000) {
    if(![0,6].includes(new Date(ms).getUTCDay())) days.push(day(ms));
  }
  return days;
};
const usDate = val => {
  let m=String(val??'').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? m[3]+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0') : '';
};
const number = x => {
  const v=String(x??'').trim().replaceAll(',','');
  return /^-?\d+(?:\.\d+)?$/.test(v)?Number(v):NaN;
};
async function windows(items,read) {
  // Bound parallelism and preserve any valid session if one is a holiday.
  let result=[],error;
  for(let i=0;i<items.length;i+=2){
    let part=await Promise.allSettled(items.slice(i,i+2).map(read));
    for(const p of part) if(p.status==='fulfilled') result.push(...p.value); else error=p.reason;
  }
  if(!result.length && error) throw error;
  return result.sort((a,b)=>a[0].localeCompare(b[0]));
}
function swaps(html) {
  const plain=t=>t.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;|\s+/gi,' ').replace(/\s+/g,' ').trim();
  const end=usDate(plain(html).match(/Gross Notional Outstanding by Cleared Status.{0,180}?(\d{1,2}\/\d{1,2}\/\d{4})/i)?.[1]);
  if(!end) return [];
  const rows=[...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(x=>plain(x[1])));
  const idx=rows.findIndex(r=>/^Total Interest Rate/i.test(r[0]));
  if(idx<1) return [];
  const dateRow=rows[idx-1].filter(s=>/^[A-Za-z]+\s+\d{1,2}$/.test(s));
  const nums=rows[idx].slice(1).map(number);
  if(dateRow.length!==nums.length||!nums.length) return [];
  let result=[];
  dateRow.forEach((s,i)=>{
    let ms=Date.parse(s+' '+end.slice(0,4)+' 00:00:00 GMT');
    if(ms>Date.parse(end)) ms=Date.parse(s+' '+(Number(end.slice(0,4))-1)+' 00:00:00 GMT');
    if(Number.isFinite(ms)&&ms<=Date.parse(end)&&ms>=Date.parse(end)-40*86400000&&nums[i]>0) result.push([day(ms),nums[i]/1000]);
  });
  return result.at(-1)?.[0]===end ? result : [];
}
export const derivs = {
  14: { label:'VIX · lukkekurs',unit:'point',ttl:180,maxAge:6,run:async({get,csv})=>{
    const text=await get('https://cdn.cboe.com/api/global/us_indices/daily_prices/VIX_History.csv');
    const [header,...rows]=csv(text);
    const ix=header?.findIndex(s=>s.trim().toUpperCase()==='CLOSE');
    if(!(ix>=1))return [];
    return rows.slice(-260).map(r=>[usDate(r[0]),number(r[ix])]).filter(([d,n])=>d&&n>0);
  }},
  19: { label:'SPX-optioner · dagsvolumen på Cboe',unit:'kontrakter',ttl:360,maxAge:7,run:async({get,csv})=>{
    // Cboe Historical Options Data Download. SPX and SPXW are separate class rows.
    const final=recent(1)[0], now=new Date(final);
    const months=[final.slice(0,7)];
    if(now.getUTCDate()<15) months.push(day(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),0)).slice(0,7));
    return windows(months,async month=>{
      const [y,m]=month.split('-');
      const text=await get('https://www.cboe.com/us/options/market_statistics/historical_data/download/all_symbols/?reportType=volume&month='+Number(m)+'&year='+y+'&volumeType=sum&volumeAggType=daily&exchanges=CBOE');
      const lines=text.split(/\r?\n/);
      if(!/Trade Date/i.test(lines[0])||!/Underlying/i.test(lines[0])||!/Volume/i.test(lines[0])) return [];
      const totals=new Map(),seen=new Set();
      for(const row of csv(lines.filter(l=>l.includes('SPX')).join('\n'))){
        const [date,cls,underlying,type,exchange,vol]=row.map(s=>s.trim());
        if(underlying!=='SPX'||type!=='I'||exchange!=='CBOE')continue;
        const d=date.replaceAll('/','-'),v=number(vol);
        if(!/^\d{4}-\d\d-\d\d$/.test(d)||!d.startsWith(month)||d>final) continue;
        if(!(v>=0)||seen.has(d+cls)) throw Error('Ugyldig Cboe-volumen');
        seen.add(d+cls);totals.set(d,(totals.get(d)||0)+v);
      }
      return [...totals].filter(([,v])=>v>0);
    });
  }},
  44: { label:'SPY · shortandel hos FINRA',unit:'%',ttl:360,maxAge:6,run:async({get})=>{
    // Consolidated NMS (not short interest). ShortVolume includes exempt trades.
    return windows(recent(4),async date=>{
      const compact=date.replaceAll('-','');
      const text=await get('https://cdn.finra.org/equity/regsho/daily/CNMSshvol'+compact+'.txt');
      const row=text.split(/\r?\n/).find(s=>s.startsWith(compact+'|SPY|'));
      if(!row||!/^Date\|Symbol\|ShortVolume\|ShortExemptVolume\|TotalVolume/im.test(text))return [];
      const [, ,short,,total]=row.split('|');
      return number(total)>0&&number(short)>=0&&number(short)<=number(total)?[[date,100*number(short)/number(total)]]:[];
    });
  }},
  46: { label:'Guld · nettokontrakter for ikke-kommercielle aktører',unit:'kontrakter',ttl:720,maxAge:16,run:async({get})=>{
    // CFTC Legacy Futures Only, COMEX gold, observation dates (usually Tuesdays).
    const qs=new URLSearchParams({cftc_contract_market_code:'088691','$order':'report_date_as_yyyy_mm_dd DESC','$limit':'104','$select':'report_date_as_yyyy_mm_dd,noncomm_positions_long_all,noncomm_positions_short_all'});
    const rows=JSON.parse(await get('https://publicreporting.cftc.gov/resource/6dca-aqww.json?'+qs));
    return rows.map(r=>[String(r.report_date_as_yyyy_mm_dd).slice(0,10),number(r.noncomm_positions_long_all)-number(r.noncomm_positions_short_all)]).filter(([d,n])=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(n)).reverse();
  }},
  47: { label:'SPY · put/call efter handelsvolumen',unit:'forhold',ttl:360,maxAge:6,run:async({get,csv})=>{
    // OCC Volume Query Batch Processing, columns per Options Volume Query Record Layout.
    return windows(recent(4),async date=>{
      const url='https://marketdata.theocc.com/volume-query?reportDate='+date.replaceAll('-','')+'&format=csv&volumeQueryType=O&symbolType=O&symbol=SPY&reportType=D&accountType=ALL&productKind=OSTK&porc=BOTH';
      let P=0,C=0;
      for(const row of csv(await get(url))){
        const [volume,,symbol,,side,,tradeDate]=row.map(s=>s.trim());
        if(symbol!=='SPY'||usDate(tradeDate)!==date)continue;
        const qty=number(volume);
        if(!(qty>=0))throw Error('Ugyldig OCC-volumen');
        if(side==='P')P+=qty;else if(side==='C')C+=qty;
      }
      return C>0&&P>0?[[date,P/C]]:[];
    });
  }},
  52: { label:'Amerikanske virksomhedsobligationer · stigende minus faldende',unit:'papirer',ttl:360,maxAge:6,secret:'FINRA_CLIENT_PAIR',
    sourceUrl:'https://developer.finra.org/docs',licenseUrl:'https://developer.finra.org/specific-terms-fixed-income-data',
    attribution:'FINRA · TRACE Corporate Debt Market Breadth',run:async({get,key})=>{
    // Public API credential from FINRA API Console in clientId:clientSecret format.
    const auth=JSON.parse(await get('https://ews.fip.finra.org/fip/rest/ews/oauth2/access_token?grant_type=client_credentials',{method:'POST',headers:{Authorization:'Basic '+btoa(key),Accept:'application/json'},redirect:'manual'}));
    if(!auth.access_token) throw Error('FINRA afviste adgang');
    const body={fields:['tradeReportDate','productCategory','advances','declines'],dateRangeFilters:[{fieldName:'tradeReportDate',startDate:day(Date.now()-90*86400000),endDate:day(Date.now())}],limit:500};
    const rows=JSON.parse(await get('https://api.finra.org/data/group/fixedIncomeMarket/name/corporateMarketBreadth',{method:'POST',headers:{Authorization:'Bearer '+auth.access_token,Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(body),redirect:'manual'}));
    return rows.filter(r=>r.productCategory?.toLowerCase()==='all securities').map(r=>[r.tradeReportDate,number(r.advances)-number(r.declines)]).filter(([,v])=>Number.isFinite(v)).sort((a,b)=>a[0].localeCompare(b[0]));
  }},
  97: { label:'Renteswaps · udestående nominelt beløb',unit:'mia. USD',ttl:720,maxAge:35,run:async({get})=>swaps(await get('https://www.cftc.gov/MarketReports/SwapsReports/L1GrossExpCS.html')) }
};
