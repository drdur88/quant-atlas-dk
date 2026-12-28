// Reviewed, forward-only publication holds. Do not infer permission from a
// public web page, an existing credential, or a previously published value.
const held=Object.freeze({
 52:Object.freeze({
  status:'key',
  reason:'FINRA kræver godkendt adgang til TRACE og har særlige vilkår for deling. Åbn kilden for at se mulighederne.',
  limitation:'Hentning og ny deling sat på pause. Målingen er TRACE Corporate Debt (All Securities): antal obligationsudstedelser med højere minus lavere dagslukkekurs end forrige lukkekurs. Ingen gratis, nøglefri og delingsgodkendt ækvivalent er verificeret.',
  licenseUrl:'https://developer.finra.org/specific-terms-fixed-income-data',
  action:'Afklar FINRA TRACE-adgang og efterlevelse af delingsvilkår for offentlig JSON/CSV i automation/feeds/derivs.mjs. Tilføj ikke adgangsnøgle før dette er afklaret.'
 }),
 73:Object.freeze({
  status:'error',
  reason:'Hentning sat på pause under gennemgang af brugsvilkår.',
  limitation:'Hentning og ny deling sat på pause: seneste dokumenterede forsøg 28.12.2026 blev afvist (HTTP 403); udgivernes genbrugsvilkår er ikke entydigt afklaret. Måneds-gennemsnit uden for USA/Canada med geografiske undtagelser og særdefinition for Saudi-Arabien. Daterede tidligere tal er ikke ny tilladelse. Udbyderens kalender kontrolleret 28.12.2026: decembertallet planlagt 8. januar 2027.',
  licenseUrl:'https://rigcount.bakerhughes.com/static-files/95be6073-f5ad-464d-96aa-68748f7ae4ff',
  action:'Afklar Baker Hughes’ gældende genbrugsvilkår før ny hentning i automation/feeds/alt.mjs. Bevar de daterede observationer og undgå alternative adgangsveje ved afvisning.'
 })
})
export function marketSourceHold(id){return Object.hasOwn(held,id)?held[id]:null}
// Keep point values, timestamp and last error unchanged. Disable the future
// schedule and signal; a hold is never an improved source status.
export function applyMarketSourceHold(feed){
 const hold=marketSourceHold(feed?.id)
 if(!hold)return feed
 return {...feed,status:hold.status,reason:feed.reason||hold.reason,due:null,insight:{state:hold.status},refreshHeld:true,
  sourceLimitation:hold.limitation,licenseUrl:hold.licenseUrl}
}
// Export only vetted static public explanation and a recognized HTTP code.
// Never pass arbitrary provider error text through to a public CSV.
export function heldSourceReason(feed){
 const hold=marketSourceHold(feed?.id)
 if(!hold)return ''
 return typeof feed.reason==='string'&&/^HTTP [1-5]\d\d$/.test(feed.reason)?feed.reason:hold.reason
}
