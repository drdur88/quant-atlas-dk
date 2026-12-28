// BLS Table A-1 is a release, not a vintage history. The comparison columns
// may have been revised, so emit only the reference month in the release title.
export const unemploymentSource={
  sourceUrl:'https://www.bls.gov/news.release/empsit.t01.htm',
  attribution:'U.S. Bureau of Labor Statistics · The Employment Situation, tabel A-1 · Sæsonkorrigeret ledighed ved månedens første udgivelse'
}

const fail=()=>{throw Error('Uklart udgivelsestidspunkt eller ledighedstal i BLS A-1')}
function unique(items){
  if(items.length!==1)fail()
  return items[0]
}
const plain=s=>s.replace(/<[^>]*>|&nbsp;/gi,' ').replace(/\s+/g,' ').trim()
const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']

export async function unemployment({get}){
  const html=await get(unemploymentSource.sourceUrl)
  const title=plain(unique([...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)])[1])
  const release=title.match(/^Table A-1\. Employment status of the civilian population by sex and age - (\d{4}) M(0?[1-9]|1[0-2]) Results$/i)
  if(!release||/\b(?:reissued|corrected|correction notice|revised release)\b/i.test(plain(html)))fail()
  const [,year,month]=release
  const table=unique([...html.matchAll(/<table\b[^>]*\bid=["']cps_empsit_a01["'][^>]*>([\s\S]*?)<\/table>/gi)])[1]
  const cells=[...table.matchAll(/<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi)].map(([,tag,attrs,body])=>({
    tag:tag.toLowerCase(),id:attrs.match(/\bid=["']([^"']+)["']/i)?.[1],
    headers:attrs.match(/\bheaders=["']([^"']+)["']/i)?.[1]?.trim().split(/\s+/)||[],
    text:plain(body)
  }))
  const header=id=>unique(cells.filter(c=>c.tag==='th'&&c.id===id))
  const total='cps_empsit_a01.r.1',rate='cps_empsit_a01.r.2.1.3.1',adjusted='cps_empsit_a01.h.1.5'
  if(header(total).text!=='TOTAL'||header(rate).text!=='Unemployment rate'||
    !/^Seasonally adjusted(?:\s*\(\s*1\s*\))?$/i.test(header(adjusted).text))fail()
  const dates=cells.filter(c=>c.tag==='th'&&c.headers.includes(adjusted))
  const period=unique(dates.filter(c=>{
    const d=c.text.match(/^([a-z]+)\.?\s+(\d{4})$/i)
    return d&&d[2]===year&&d[1].slice(0,3).toLowerCase()===months[+month-1]
  }))
  if(!period.id||period!==dates.at(-1))fail()
  const {text}=unique(cells.filter(c=>c.tag==='td'&&[rate,adjusted,period.id].every(id=>c.headers.includes(id))))
  if(!/^\d{1,3}\.\d$/.test(text)||Number(text)>100)fail()
  return [[year+'-'+month.padStart(2,'0')+'-01',Number(text)]]
}
