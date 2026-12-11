const hour=3600000;
function closes(points) {
 const t=Date.now();
 return points.filter(([start,price])=>start+hour<=t&&+price>0).map(([start,price])=>[new Date(start+hour).toISOString(),Number(price)]);
}
const common={ttl:15,maxAge:2.1/24,kind:'close',unit:'USD'};
export const cryptoFeeds={
 15:{...common,label:'BTC/USD · Coinbase',run:async({get})=>closes(JSON.parse(await get('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600')).map(r=>[r[0]*1000,r[4]]))},
 92:{...common,label:'ETH/USD · Kraken',run:async({get})=>{
 const result=JSON.parse(await get('https://api.kraken.com/0/public/OHLC?pair=ETHUSD&interval=60')).result;
 return closes(Object.values(result).find(Array.isArray).map(r=>[r[0]*1000,r[4]]));
 }},
 93:{...common,label:'SOL/USDT · Binance',unit:'USDT',run:async({get})=>closes(JSON.parse(await get('https://data-api.binance.vision/api/v3/klines?symbol=SOLUSDT&interval=1h&limit=150')).map(r=>[+r[0],r[4]]))},
 94:{...common,label:'BTC-PERPETUAL · Deribit',run:async({get})=>{
 const now=Date.now(),r=JSON.parse(await get('https://www.deribit.com/api/v2/public/get_tradingview_chart_data?instrument_name=BTC-PERPETUAL&resolution=60&start_timestamp='+(now-150*hour)+'&end_timestamp='+now)).result;
 return closes(r.ticks.map((time,i)=>[+time,r.close[i]]))
 }}
}
