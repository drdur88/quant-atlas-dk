// Download one selected country's already displayed series in real Chromium.
// Synthetic snapshots are intercepted before any external network request.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {csv as parse} from './feeds/engine.mjs'
import {countrySeriesColumns} from '../free-data-export.mjs'

const now=Date.UTC(2026,11,28),hour=3600000,day=24*hour
const specs=new Map([[23,[hour/4,-2.5]],[70,[hour/4,3]],[84,[hour,0]],[85,[day,4]],[88,[hour,8]],[27,[day,7]],[52,[day,12345]],[14,[day,5]],[33,[day,160]]])
const status=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
status.now=now
status.feeds=status.feeds.filter(f=>specs.has(f.id)).map(f=>{
 const [step,last]=specs.get(f.id)
 return {...f,status:f.id===27?'stale':'ok',
  attempted:f.id===27?undefined:now,success:f.id===27?undefined:now-hour,
  insight:{state:'normal',z:null},points:Array.from({length:30},(_,i)=>[now-(30-i)*step,last+(i-29)*.01])}
})
const base=process.env.ATLAS_URL,server=base?null:await servePublic(),url=base||server.base
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width>500?900:width<360?568:844},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce',acceptDownloads:true})
  try{
   await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
   await context.route('**/status.json',r=>r.fulfill({json:status}))
   await context.routeWebSocket('**/*',ws=>ws.close())
   const page=await context.newPage();page.setDefaultTimeout(15000)
   await page.clock.setFixedTime(new Date(now))
   const errors=[];page.on('pageerror',e=>errors.push(e.message))
   const country=page.locator('#globeCountry'),control=country.locator('[data-gc-export]')
   const selectCountry=async(name)=>{
    await page.goto(url+'#marked')
    await page.locator('#openPlaces').click()
    await page.locator('#placesSearch').fill(name)
    await page.locator('#placesSearch').press('Enter')
    await country.locator('.gc-title').filter({hasText:name}).waitFor()
    assert.equal(await control.count(),0)
    await country.locator('[data-gc-tab=maalinger]').click()
   }
   const download=async(code)=>{
    await control.waitFor()
    assert.equal(await control.evaluate(el=>{const r=el.getBoundingClientRect(),c=document.querySelector('#gcBody').getBoundingClientRect();return r.left>=c.left-1&&r.right<=c.right+1&&r.top>=c.top-1&&r.bottom<=c.bottom+1}),true)
    const pending=page.waitForEvent('download');await control.click()
    const dl=await pending,raw=readFileSync(await dl.path(),'utf8');await dl.delete()
    assert.equal(dl.suggestedFilename(),'QuantAtlas-land-'+code+'-2026-12-28.csv')
    const rows=parse(raw,';');assert.deepEqual(rows[0],countrySeriesColumns)
    const data=rows.slice(1).map(row=>Object.fromEntries(rows[0].map((k,i)=>[k,row[i]])))
    assert.equal(data.length,await country.locator('.gc-measure').count())
    assert.ok(data.every(r=>r.land_iso2===code&&r.snapshot_utc===new Date(now).toISOString()))
    return data
   }
   await selectCountry('Danmark')
   const dk=await download('DK')
   assert.deepEqual(dk.map(r=>+r.kilde_id).sort((a,b)=>a-b),[23,27,70,84,85,88])
   const d=id=>dk.find(r=>+r.kilde_id===id)
   assert.equal(d(23).seneste_gemte_vaerdi,'-2.5')
   assert.equal(d(23).tidsnoegle_type,'leveringsstart_utc')
   assert.equal(d(23).udgiver,'Energinet')
   assert.match(d(23).kilde_url,/^https:\/\/www\.energidataservice\.dk\//)
   assert.equal(d(84).seneste_gemte_vaerdi,'0')
   assert.match(d(84).geografisk_afgraensning,/ikke observeret vind/)
   assert.equal(d(84).tidsnoegle_type,'prognosens_gyldighedstid_utc')
   assert.equal(d(84).seneste_gemte_tidsnoegle_utc,new Date(now-hour).toISOString())
   assert.equal(d(84).seneste_vellykket_hentning_utc,new Date(now-hour).toISOString())
   assert.match(d(85).punkt_type,/reanalyseret/)
   assert.match(d(70).geografisk_afgraensning,/samme prisområde i EUR/)
   assert.equal(d(27).kvalitetsstatus,'Forældet')
   assert.equal(d(27).seneste_vellykket_hentning_utc,'')
   assert.equal(d(27).brugsbetingelser_status,'ikke_dokumenteret')
   await country.locator('[data-gc-close]').click()
   await selectCountry('USA')
   const us=await download('US')
   const held=us.find(r=>r.kilde_id==='52')
   assert.equal(held.eksport_status,'vaerdi_tilbageholdt')
   assert.equal(held.seneste_gemte_vaerdi,'')
   assert.equal(held.seneste_gemte_tidsnoegle_utc,'')
   assert.equal(held.brugsbetingelser_url,'https://developer.finra.org/specific-terms-fixed-income-data')
   assert.ok(us.every(r=>r.kilde_id!=='23'))
   await country.locator('[data-gc-close]').click()
   await selectCountry('Tyskland')
   await country.getByText('Ingen måleserier for dette område i det aktuelle udtræk.').waitFor()
   assert.equal(await control.count(),0)
   assert.deepEqual(errors,[])
   console.log(width+'px selected country CSV, exact numeric/date/source/scope, held metadata and empty-state PASS')
  }finally{await context.close()}
 }
}finally{if(browser)await browser.close();if(server)await server.close()}
