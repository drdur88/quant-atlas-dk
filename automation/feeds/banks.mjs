// Source dates are release dates, not the dates of rate changes.
const plain = s => (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const tag = (s,k) => plain(s.match(new RegExp('<'+k+'\\b[^>]*>([\\s\\S]*?)</'+k+'>','i'))?.[1])
function item(xml, pattern) {
  return (xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi)||[]).find(i=>pattern.test(tag(i,'title'))) || ''
}
function record(id,name,lat,lon,date,url,title,detail) {
  const ms=Date.parse(date+'T00:00:00Z')
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date||ms>Date.now()+12*3600000||!url) return
  return {id,name,lat,lon,date,url,title,detail:detail||'Læs centralbankens officielle meddelelse.'}
}
const dk = n => n.replace('.',',')
async function fed(get){
  const row=item(await get('https://www.federalreserve.gov/feeds/press_monetary.xml'),/^Federal Reserve issues FOMC statement$/i)
  const url=tag(row,'link'), m=url.match(/^https:\/\/www\.federalreserve\.gov\/newsevents\/pressreleases\/monetary(\d{4})(\d{2})(\d{2})a\.htm$/)
  if(!m)return
  const body=plain(await get(url).catch(()=>''))
  const hit=body.match(/Committee decided to (maintain|raise|lower) the target range for the federal funds rate (?:by [^,.]{1,35} )?(?:at|to) ([\d./-]+) to ([\d./-]+) percent/i)
  const rate=s=>dk(s.replace(/(\d+)-(\d+)\/(\d+)/,(_,a,b,c)=>String(+a+b/c)))
  const action={maintain:'fastholdt',raise:'hævet',lower:'sænket'}
  return record('fed','Federal Reserve',38.893,-77.045,m.slice(1).join('-'),url,'FOMC’s rentebeslutning',hit && 'Målinterval '+action[hit[1].toLowerCase()]+' på '+rate(hit[2])+'–'+rate(hit[3])+' %.')
}
async function ecb(get){
  const year=new Date().getUTCFullYear()
  for(const y of [year,year-1]){
    const raw=await get('https://www.ecb.europa.eu/press/govcdec/mopo/'+y+'/html/index_include.en.html').catch(()=>'')
    const m=raw.match(/<dt\s+isoDate="(\d{4}-\d\d-\d\d)"[^>]*>[\s\S]{0,300}?href="(\/press\/pr\/date\/\d{4}\/html\/ecb\.mp\d{6}~[a-z0-9]+\.en\.html)"/i)
    if(!m){if(new Date().getUTCMonth()>1)break;continue}
    const url='https://www.ecb.europa.eu'+m[2],body=plain(await get(url).catch(()=>''))
    const change=body.match(/Governing Council (?:today )?decided to (keep|raise|lower|increase|reduce|cut) the three key ECB interest rates/i)
    const rate=body.match(/interest rates on the deposit facility, the main refinancing operations and the marginal lending facility [^%]{0,90}?(?:at|to) (\d+(?:\.\d+)?)%/i)
    const action={keep:'fastholdt',raise:'hævet',increase:'hævet',lower:'sænket',reduce:'sænket',cut:'sænket'}
    return record('ecb','Den Europæiske Centralbank',50.109,8.703,m[1],url,'ECB’s rentebeslutning',[change&&'Styringsrenterne er '+action[change[1].toLowerCase()]+'.',rate&&'Indlånsrente '+dk(rate[1])+' %.'].filter(Boolean).join(' '))
  }
}
async function boe(get){
  const home=await get('https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate')
  const a=home.match(/<a href="(\/monetary-policy-summary-and-minutes\/\d{4}\/[a-z]+-\d{4})"[^>]*class="release [^"]*"[^>]*>([\s\S]*?)<\/a>/i)
  if(!a)return
  const date=a[2].match(/datetime="(\d{4}-\d\d-\d\d)/)?.[1],hit=plain(a[2]).match(/Bank Rate (increased|held|maintained|reduced|cut|raised|kept) (?:at|to) ([\d.]+)%/i)
  const action={increased:'hævet til',raised:'hævet til',held:'fastholdt på',kept:'fastholdt på',maintained:'fastholdt på',reduced:'sænket til',cut:'sænket til'}
  return record('boe','Bank of England',51.514,-0.089,date,'https://www.bankofengland.co.uk'+a[1],'MPC’s rentebeslutning',hit&&'Bank Rate er '+action[hit[1].toLowerCase()]+' '+dk(hit[2])+' %.')
}
async function rba(get){
  const row=item(await get('https://www.rba.gov.au/rss/rss-cb-media-releases.xml'),/Monetary Policy Decision$/i)
  const url=tag(row,'link')
  if(!/^https:\/\/www\.rba\.gov\.au\/media-releases\/\d{4}\/mr-\d+-\d+\.html$/.test(url))return
  const hit=tag(row,'description').match(/cash rate target [^,.]{0,60}?(at|to) ([\d.]+) per cent/i)
  return record('rba','Reserve Bank of Australia',-33.865,151.211,tag(row,'dc:date').slice(0,10),url,'Australiens rentebeslutning',hit&&'Mål for dag til dag-renten '+dk(hit[2])+' %.')
}
async function boc(get){
  const row=item(await get('https://www.bankofcanada.ca/content_type/press-releases/feed/'),/^Bank of Canada (?:raises|maintains|holds|lowers|cuts|increases|reduces) (?:the |its )?(?:policy rate|target for the overnight rate)/i)
  const url=tag(row,'link')
  if(!/^https:\/\/www\.bankofcanada\.ca\/\d{4}\/\d{2}\/fad-press-release-\d{4}-\d{2}-\d{2}\/$/.test(url))return
  const hit=tag(row,'description').match(/target for the overnight rate [^,]{0,60}?(at|to) ([\d.]+)%/i)
  return record('boc','Bank of Canada',45.421,-75.704,tag(row,'dc:date').slice(0,10),url,'Canadas rentebeslutning',hit&&'Mål for dag til dag-renten '+dk(hit[2])+' %.')
}
export async function fetchBanks(get) {
  const results=await Promise.allSettled([fed,ecb,boe,rba,boc].map(fn=>fn(get)))
  return results.map(r=>r.value).filter(Boolean)
}
