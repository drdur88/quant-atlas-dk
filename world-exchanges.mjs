// Scheduled regular cash-equity sessions. Calendar dates derived from exchange_calendars 4.13.4
// https://github.com/gerrymanoim/exchange_calendars and exchange notices at the venue links.
// Corrections include Singapore lunch, seasonal Mexico/Brazil hours and half days.
export const exchanges=[
  {"id":"XCSE","name":"Nasdaq Copenhagen","city":"København","lat":55.6761,"lon":12.5683,"region":"Europa","url":"https://www.nasdaq.com/european-market-activity/trading-hours","zone":"Europe/Copenhagen"},
  {"id":"XSTO","name":"Nasdaq Stockholm","city":"Stockholm","lat":59.3293,"lon":18.0686,"region":"Europa","url":"https://www.nasdaq.com/european-market-activity/trading-hours","zone":"Europe/Stockholm"},
  {"id":"XHEL","name":"Nasdaq Helsinki","city":"Helsinki","lat":60.1699,"lon":24.9384,"region":"Europa","url":"https://www.nasdaq.com/european-market-activity/trading-hours","zone":"Europe/Helsinki"},
  {"id":"XOSL","name":"Oslo Børs","city":"Oslo","lat":59.9139,"lon":10.7522,"region":"Europa","url":"https://live.euronext.com/en/resources/trading-hours-holidays","zone":"Europe/Oslo"},
  {"id":"XLON","name":"London Stock Exchange","city":"London","lat":51.5145,"lon":-0.099,"region":"Europa","url":"https://www.londonstockexchange.com/en/resources/markets-products/business-days","zone":"Europe/London"},
  {"id":"XETR","name":"Xetra","city":"Frankfurt","lat":50.115,"lon":8.678,"region":"Europa","url":"https://www.cashmarket.deutsche-boerse.com/cash-en/trading/trading-calendar-and-trading-hours","zone":"Europe/Berlin"},
  {"id":"XPAR","name":"Euronext Paris","city":"Paris","lat":48.8566,"lon":2.3522,"region":"Europa","url":"https://live.euronext.com/en/resources/trading-hours-holidays","zone":"Europe/Paris"},
  {"id":"XSWX","name":"SIX Swiss Exchange","city":"Zürich","lat":47.3769,"lon":8.5417,"region":"Europa","url":"https://www.six-group.com/en/products-services/the-swiss-stock-exchange/trading/trading-provisions/trading-hours.html","zone":"Europe/Zurich"},
  {"id":"XNYS","name":"New York Stock Exchange","city":"New York","lat":40.7069,"lon":-74.0113,"region":"Amerika","url":"https://www.nyse.com/trade/hours-calendars","zone":"America/New_York"},
  {"id":"XNAS","name":"Nasdaq","city":"New York","lat":40.7564,"lon":-73.9862,"region":"Amerika","url":"https://www.nasdaq.com/market-activity/stock-market-holiday-schedule","zone":"America/New_York"},
  {"id":"XTSE","name":"Toronto Stock Exchange","city":"Toronto","lat":43.648,"lon":-79.381,"region":"Amerika","url":"https://www.tsx.com/en/trading/calendars-and-trading-hours/calendar?lang=en","zone":"America/Toronto"},
  {"id":"XMEX","name":"Bolsa Mexicana de Valores","city":"Mexico City","lat":19.428,"lon":-99.166,"region":"Amerika","url":"https://www.bmv.com.mx/","zone":"America/Mexico_City"},
  {"id":"BVMF","name":"B3","city":"São Paulo","lat":-23.545,"lon":-46.634,"region":"Amerika","url":"https://www.b3.com.br/en_us/","zone":"America/Sao_Paulo"},
  {"id":"XJSE","name":"Johannesburg Stock Exchange","city":"Johannesburg","lat":-26.107,"lon":28.056,"region":"Afrika","url":"https://www.jse.co.za/","zone":"Africa/Johannesburg"},
  {"id":"XSAU","name":"Saudi Exchange","city":"Riyadh","lat":24.7136,"lon":46.6753,"region":"Mellemøsten","url":"https://www.saudiexchange.sa/","zone":"Asia/Riyadh"},
  {"id":"XDFM","name":"Dubai Financial Market","city":"Dubai","lat":25.2048,"lon":55.2708,"region":"Mellemøsten","url":"https://www.dfm.ae/","zone":"Asia/Dubai"},
  {"id":"XBOM","name":"Bombay Stock Exchange","city":"Mumbai","lat":18.929,"lon":72.833,"region":"Asien","url":"https://www.bseindia.com/","zone":"Asia/Kolkata"},
  {"id":"XSES","name":"Singapore Exchange","city":"Singapore","lat":1.278,"lon":103.85,"region":"Asien","url":"https://www.sgx.com/securities/trading","zone":"Asia/Singapore"},
  {"id":"XSHG","name":"Shanghai Stock Exchange","city":"Shanghai","lat":31.233,"lon":121.515,"region":"Asien","url":"https://english.sse.com.cn/start/trading/schedule/","zone":"Asia/Shanghai"},
  {"id":"XHKG","name":"Hong Kong Exchanges","city":"Hongkong","lat":22.285,"lon":114.158,"region":"Asien","url":"https://www.hkex.com.hk/Services/Trading/Securities/Overview/Trading-Hours?sc_lang=en","zone":"Asia/Hong_Kong"},
  {"id":"XTKS","name":"Tokyo Stock Exchange","city":"Tokyo","lat":35.682,"lon":139.778,"region":"Asien","url":"https://www.jpx.co.jp/english/equities/trading/domestic/01.html","zone":"Asia/Tokyo"},
  {"id":"XKRX","name":"Korea Exchange","city":"Seoul","lat":37.521,"lon":126.929,"region":"Asien","url":"https://global.krx.co.kr/","zone":"Asia/Seoul"},
  {"id":"XASX","name":"Australian Securities Exchange","city":"Sydney","lat":-33.8688,"lon":151.2093,"region":"Oceanien","url":"https://www.asx.com.au/markets/market-resources/trading-hours-calendar/cash-market-trading-hours/trading-calendar","zone":"Australia/Sydney"},
  {"id":"XNZE","name":"NZX","city":"Wellington","lat":-41.29,"lon":174.78,"region":"Oceanien","url":"https://www.nzx.com/learning/issuer-participant-resources/nzx-trading/anatomy-of-a-trading-day","zone":"Pacific/Auckland"}
]
// Last covered year, local minutes, full-day closures, exceptional intervals.
const rules={
  XCSE:[2027,[540,1020],"20260101 20260402 20260403 20260406 20260514 20260515 20260525 20260605 20261224 20261225 20261231 20270101 20270325 20270326 20270329 20270506 20270507 20270517 20271224 20271231",{}],
  XSTO:[2027,[540,1050],"20260101 20260106 20260403 20260406 20260501 20260514 20260619 20261224 20261225 20261231 20270101 20270106 20270326 20270329 20270506 20270625 20271224 20271231",{"20260105":[540,780],"20260402":[540,780],"20260430":[540,780],"20260513":[540,780],"20261030":[540,780],"20270105":[540,780],"20270325":[540,780],"20270430":[540,780],"20270505":[540,780],"20271105":[540,780]}],
  XHEL:[2027,[600,1110],"20260101 20260106 20260403 20260406 20260501 20260514 20260619 20261224 20261225 20261231 20270101 20270106 20270326 20270329 20270506 20270625 20271206 20271224 20271231",{}],
  XOSL:[2027,[540,980],"20260101 20260402 20260403 20260406 20260501 20260514 20260525 20261224 20261225 20261231 20270101 20270325 20270326 20270329 20270506 20270517 20271224 20271231",{"20260401":[540,790],"20270324":[540,790]}],
  XLON:[2027,[480,990],"20260101 20260403 20260406 20260504 20260525 20260831 20261225 20261228 20270101 20270326 20270329 20270503 20270531 20270830 20271227 20271228",{"20261224":[480,750],"20261231":[480,750],"20271224":[480,750],"20271231":[480,750]}],
  XETR:[2027,[540,1050],"20260101 20260403 20260406 20260501 20261224 20261225 20261231 20270101 20270326 20270329 20271224 20271231",{"20261230":[540,840],"20271230":[540,840]}],
  XPAR:[2027,[540,1050],"20260101 20260403 20260406 20260501 20261225 20270101 20270326 20270329",{"20261224":[540,815],"20261231":[540,815],"20271224":[540,815],"20271231":[540,815]}],
  XSWX:[2027,[540,1050],"20260101 20260102 20260403 20260406 20260501 20260514 20260525 20261224 20261225 20261231 20270101 20270326 20270329 20270506 20270517 20271224 20271231",{}],
  XNYS:[2027,[570,960],"20260101 20260119 20260216 20260403 20260525 20260619 20260703 20260907 20261126 20261225 20270101 20270118 20270215 20270326 20270531 20270618 20270705 20270906 20271125 20271224",{"20261127":[570,780],"20261224":[570,780],"20271126":[570,780]}],
  XNAS:[2027,[570,960],"20260101 20260119 20260216 20260403 20260525 20260619 20260703 20260907 20261126 20261225 20270101 20270118 20270215 20270326 20270531 20270618 20270705 20270906 20271125 20271224",{"20261127":[570,780],"20261224":[570,780],"20271126":[570,780]}],
  XTSE:[2027,[570,960],"20260101 20260216 20260403 20260518 20260701 20260803 20260907 20261012 20261225 20261228 20270101 20270215 20270326 20270524 20270701 20270802 20270906 20271011 20271227 20271228",{"20261224":[570,780],"20271224":[570,780]}],
  XMEX:[2027,[510,900],"20260101 20260202 20260316 20260402 20260403 20260501 20260916 20261102 20261116 20261225 20270101 20270201 20270315 20270325 20270326 20270916 20271102 20271115",{}],
  BVMF:[2027,[600,1080],"20260101 20260216 20260217 20260403 20260421 20260501 20260604 20260907 20261012 20261102 20261120 20261224 20261225 20261231 20270101 20270208 20270209 20270326 20270421 20270527 20270907 20271012 20271102 20271115 20271224 20271231",{"20260218":[780,1080],"20270210":[780,1080]}],
  XJSE:[2027,[540,1020],"20260101 20260403 20260406 20260427 20260501 20260616 20260810 20260924 20261216 20261225 20270101 20270322 20270326 20270329 20270427 20270616 20270809 20270924 20271216 20271227",{"20261224":[540,720],"20261231":[540,720],"20271224":[540,720],"20271231":[540,720]}],
  XSAU:[2027,[600,900],"20260222 20260317 20260318 20260319 20260322 20260323 20260524 20260525 20260526 20260527 20260528 20260923 20270222 20270307 20270308 20270309 20270310 20270311 20270516 20270517 20270518 20270519 20270520 20270923",{}],
  XDFM:[2026,[600,900],"20260101 20260319 20260320 20260526 20260527 20260528 20260529 20260616 20260825 20261202 20261203",{}],
  XBOM:[2026,[555,930],"20260115 20260126 20260303 20260326 20260331 20260403 20260414 20260501 20260528 20260626 20260914 20261002 20261020 20261110 20261124 20261225",{"20261108":[860,930],"20260201":[555,930]}],
  XSES:[2026,[540,720,780,1020],"20260101 20260217 20260218 20260403 20260501 20260527 20260601 20260810 20261109 20261225",{"20260216":[540,720],"20261224":[540,720],"20261231":[540,720]}],
  XSHG:[2026,[570,690,780,900],"20260101 20260102 20260216 20260217 20260218 20260219 20260220 20260223 20260406 20260501 20260504 20260505 20260619 20260925 20261001 20261002 20261005 20261006 20261007",{}],
  XHKG:[2027,[570,720,780,960],"20260101 20260217 20260218 20260219 20260403 20260406 20260407 20260501 20260525 20260619 20260701 20261001 20261019 20261225 20270101 20270208 20270209 20270326 20270329 20270405 20270513 20270609 20270701 20270916 20271001 20271008 20271227",{"20260216":[570,720],"20261224":[570,720],"20261231":[570,720],"20270205":[570,720],"20271224":[570,720],"20271231":[570,720]}],
  XTKS:[2027,[540,690,750,930],"20260101 20260102 20260112 20260211 20260223 20260320 20260429 20260504 20260505 20260506 20260720 20260811 20260921 20260922 20260923 20261012 20261103 20261123 20261231 20270101 20270111 20270211 20270223 20270322 20270429 20270503 20270504 20270505 20270719 20270811 20270920 20270923 20271011 20271103 20271123 20271231",{}],
  XKRX:[2027,[540,930],"20260101 20260216 20260217 20260218 20260302 20260501 20260505 20260525 20260603 20260817 20260924 20260925 20261005 20261009 20261225 20261231 20270101 20270208 20270209 20270301 20270503 20270505 20270513 20270816 20270914 20270915 20270916 20271004 20271011 20271227 20271231",{"20260102":[600,930],"20270104":[600,930],"20261119":[600,990]}],
  XASX:[2027,[600,960],"20260101 20260126 20260403 20260406 20260608 20261225 20261228 20270101 20270126 20270326 20270329 20270614 20271227 20271228",{"20261224":[600,850],"20261231":[600,850],"20271224":[600,850],"20271231":[600,850]}],
  XNZE:[2027,[600,1005],"20260101 20260102 20260206 20260403 20260406 20260427 20260601 20260710 20261026 20261225 20261228 20270101 20270104 20270208 20270326 20270329 20270426 20270607 20270625 20271025 20271227 20271228",{"20261224":[600,765],"20261231":[600,765],"20271224":[600,765],"20271231":[600,765]}]
}
const DAY=86400000, MINUTE=60000, clocks=new Map()
for (const rule of Object.values(rules)) rule[2]=new Set(rule[2].split(' '))

// Treat local date/time fields as UTC temporarily. This makes civil-day arithmetic
// independent of the viewer's zone, including around daylight saving transitions.
function localMinute(zone, ms) {
  if (!clocks.has(zone)) clocks.set(zone,new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'
  }))
  const p={}
  for(const {type,value} of clocks.get(zone).formatToParts(ms)) if(type!=='literal') p[type]=Number(value)
  return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)
}
function instant(zone,day,mins){
  const wall=day+mins*MINUTE
  let t=wall
  for(let i=0;i<3;i++){
    const correction=wall-localMinute(zone,t)
    if(!correction)break
    t+=correction
  }
  return t
}
const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
const format=hours=>hours.map((v,i)=>(i%2?'–':i?' / ':'')+fmt(v)).join('')
function plan(id,day){
  const date=new Date(day), dow=date.getUTCDay(), year=date.getUTCFullYear()
  const key=date.toISOString().slice(0,10).replaceAll('-','')
  const [end,regular,closed,special]=rules[id]
  const estimated=year<2026||year>end
  const weekend=id==='XSAU'?dow===5||dow===6:dow===0||dow===6
  const holiday=closed.has(key)||(estimated&&key.endsWith('0101')&&id!=='XSAU'&&id!=='XBOM')
  let usual=regular
  if(id==='BVMF'||id==='XMEX'){
    // The cash sessions follow changes in US daylight saving time.
    const noon=day+12*60*MINUTE
    if(localMinute('America/New_York',noon)===noon-240*MINUTE) usual=id==='BVMF'?[600,1020]:[450,840]
  }
  const times=special[key]??(holiday||weekend?[]:usual)
  return {times,estimated,holiday,hours:format(times.length?times:usual)}
}

// "next" is always UTC milliseconds, with close and lunch boundaries exclusive.
// After the calendar horizon only ordinary weekdays/hours are projections.
export function session(exchange,nowMs=Date.now()){
  const {id,zone}=exchange
  const local=localMinute(zone,nowMs), day=Math.floor(local/DAY)*DAY
  const {times,estimated,holiday,hours}=plan(id,day)
  for(let k=0;k<times.length;k++){
    if(local>=day+times[k]*MINUTE)continue
    const state=k===0?'closed':k%2?'open':'break'
    const nextType=k%2===0?'open':k===times.length-1?'close':'break'
    return {state,next:instant(zone,day,times[k]),nextType,estimated,hours,holiday}
  }
  for(let k=1;k<=31;k++){
    const nextDay=day+k*DAY,p=plan(id,nextDay)
    if(p.times.length)return {state:'closed',next:instant(zone,nextDay,p.times[0]),nextType:'open',
      estimated:estimated||p.estimated,hours,holiday}
  }
  throw Error('Ingen fremtidig handelsdag fundet for '+id)
}
