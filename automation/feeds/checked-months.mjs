// Verified directly in the linked public releases. These are historical
// observations, never a successful network check or an input to a live alert.
const month=Date.UTC(2026,10,1)
const checked='28. december 2026'
const records=new Map([
  [13,{value:102.83,source:'Danmarks Statistik',url:'https://www.dst.dk/da/Statistik/emner/oekonomi/prisindeks/forbrugerprisindeks'}],
  [24,{value:4,source:'Bureau of Labor Statistics',url:'https://alfred.stlouisfed.org/graph/alfredgraph.csv?id=UNRATE&vintage_date=2026-12-04'}],
  [73,{value:1131,source:'Baker Hughes Rig Count',url:'https://rigcount.bakerhughes.com/'}]
])
export function addCheckedMonth(feed){
  if(feed.status!=='error'||feed.attempted<Date.UTC(2026,11,28))return feed
  const row=records.get(feed.id)
  if(!row)return feed
  const last=feed.points.at(-1)
  // The held rig-count source preserves an existing November observation,
  // never supplements missing history after the rights review.
  if(feed.id===73&&!(last?.[0]===month&&last[1]===row.value))return feed
  if(last&&(last[0]>month||(last[0]===month&&last[1]!==row.value)))return feed
  const points=last?.[0]===month?feed.points:[...feed.points,[month,row.value]].slice(-150)
  // Do not change attempted, success, reason or status. On the next refresh
  // the normal source logic takes over, including its original error handling.
  return {...feed,points,sourceUrl:row.url,
    checkedMonth:'November 2026 · manuelt kontrolleret hos '+row.source+' den '+checked+'.'}
}
