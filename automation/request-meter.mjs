// Aggregate transport attempts for one refresh process. Never log request
// paths, query strings, headers, bodies, credentials, response bodies or IPs.
// Exact public-provider allowlist: unexpected hosts (including token-bearing
// subdomains, IPs, local/private hosts) are aggregated as 'other'.
const publicProviderHosts=new Set('ais.openwaters.io alfred.stlouisfed.org api.adsb.lol api.bls.gov api.census.gov api.company-information.service.gov.uk api.crossref.org api.energidataservice.dk api.exchange.coinbase.com api.finra.org api.gleif.org api.kraken.com api.open-meteo.com api.openalex.org api.openfigi.com api.riksbank.se api.statbank.dk api.stlouisfed.org api.worldbank.org apps.bea.gov archive-api.open-meteo.com arxiv.org bakerhughesrigcount.gcs-web.com beehive.govt.nz blog.gdeltproject.org cdn.cboe.com cdn.finra.org community-api.coinmetrics.io data-api.binance.vision data-api.ecb.europa.eu data.bis.org data.brreg.no data.jkpfactors.com data.norges-bank.no data.sec.gov datagrundlag.dk datagrundlag.s3.eu-west-1.amazonaws.com datasets-server.huggingface.co ec.europa.eu export.arxiv.org filings.xbrl.org finance.yahoo.com fred.stlouisfed.org gas.kyos.com globalvoices.org es.globalvoices.org fr.globalvoices.org ar.globalvoices.org pt.globalvoices.org jp.globalvoices.org zhs.globalvoices.org bn.globalvoices.org home.treasury.gov hub.arcgis.com ir.eia.gov jkpfactors.com marketdata.theocc.com markets.newyorkfed.org mba.tuck.dartmouth.edu open-meteo.com pages.stern.nyu.edu portwatch.imf.org previous-runs-api.open-meteo.com publicreporting.cftc.gov quickstats.nass.usda.gov raw.githubusercontent.com reference-data-api.kaiko.io rigcount.bakerhughes.com rss.arxiv.org sdmx.oecd.org services9.arcgis.com stac.dataspace.copernicus.eu stats.bis.org storage.googleapis.com thedocs.worldbank.org tokens.coingecko.com trends.google.com web-api.tp.entsoe.eu www.aqr.com www.atlantafed.org www.bankofcanada.ca www.bankofengland.co.uk www.bls.gov www.cboe.com www.cftc.gov www.consilium.europa.eu www.deribit.com www.dst.dk www.ecb.europa.eu www.eia.gov www.elprisenligenu.dk www.energidataservice.dk www.ers.usda.gov www.federalreserve.gov www.financialresearch.gov www.gdeltproject.org www.imf.org www.jodidata.org www.matteoiacoviello.com www.mof.go.jp www.nationalbanken.dk www.ncei.noaa.gov www.opdi.aero www.philadelphiafed.org www.policyuncertainty.com www.rba.gov.au www.sanews.gov.za www.sciencebase.gov www.sec.gov www.stat-search.boj.or.jp www.statistikbanken.dk www.usgs.gov www.worldbank.org'.split(' '))
export function createFetchMeter(original,known=publicProviderHosts){
 const hosts=new Map()
 const hostName=input=>{
  try{
   const u=new URL(input instanceof Request?input.url:input)
   return u.protocol==='https:'&&known.has(u.hostname)?u.hostname:'other'
  }catch{return 'other'}
 }
 const fetch=async(...args)=>{
  const host=hostName(args[0]),record=hosts.get(host)||{attempts:0,limited:0,transportErrors:0}
  hosts.set(host,record);record.attempts++
  try{
   const response=await original(...args)
   if(response?.status===429)record.limited++
   return response
  }catch(e){record.transportErrors++;throw e}
 }
 function summary(){
  const providers=Object.fromEntries([...hosts].sort(([a],[b])=>a.localeCompare(b)).map(([host,row])=>[host,{...row}]))
  return {attempts:Object.values(providers).reduce((n,r)=>n+r.attempts,0),providers}
 }
 return {fetch,summary}
}
