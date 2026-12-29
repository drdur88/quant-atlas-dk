// A source link is navigation, never an executable or credential-bearing URL.
// A known provider contract uses exact hosts, not suffix or substring matches.
const credential=/(?:api.?key|access.?key|token|secret|password|auth|credential|signature|session)/i
// URLSearchParams decodes query labels once. Normalize additional percent
// escapes (and fragment labels) conservatively before checking their meaning.
function decodedLabel(value){
 for(let i=0;i<3;i++){try{const next=decodeURIComponent(value);if(next===value)break;value=next}catch{break}}
 return value
}
export function publicSourceURL(value,hosts){
 if(typeof value!=='string'||value.length>2048||value!==value.trim()||/[\u0000-\u0020\u007f]/.test(value))return ''
 try{
  const u=new URL(value)
  if(u.protocol!=='https:'||u.username||u.password||u.port||(hosts&&!hosts.includes(u.hostname)))return ''
  const fragment=decodedLabel(u.hash)
  if([...u.searchParams.keys()].some(k=>credential.test(decodedLabel(k)))||credential.test(fragment)&&fragment.includes('='))return ''
  return u.href
 }catch{return ''}
}
const layerHosts={passages:['portwatch.imf.org'],ports:['portwatch.imf.org'],gas:['ir.eia.gov'],oil:['ir.eia.gov'],euGas:['gas.kyos.com']}
const bankHosts={fed:'www.federalreserve.gov',ecb:'www.ecb.europa.eu',boe:'www.bankofengland.co.uk',rba:'www.rba.gov.au',boc:'www.bankofcanada.ca'}
export function layerSourceURL(group,id,value){
 const hosts=group==='banks'&&Object.hasOwn(bankHosts,id)?[bankHosts[id]]:Object.hasOwn(layerHosts,group)?layerHosts[group]:null
 return hosts?publicSourceURL(value,hosts):''
}
const energyHosts={energySpot:['www.eia.gov'],energyFutures:['finance.yahoo.com'],energyPower:['www.energidataservice.dk'],energyGrid:['www.energidataservice.dk'],energyMonthly:['www.worldbank.org'],vol:['finance.yahoo.com']}
export function energySourceURL(series){
 const hosts=series?.group==='supply'?(series.id==='SA'?['www.jodidata.org']:series.id==='RIG'?['rigcount.bakerhughes.com']:null):Object.hasOwn(energyHosts,series?.group)?energyHosts[series.group]:null
 return hosts?publicSourceURL(series.url,hosts):''
}
