// Fixed local market series, no live market or map calls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {csv as parse} from './feeds/engine.mjs'

const now=Date.UTC(2026,11,28),day=86400000,hour=3600000
const specs=new Map([[27,[day,7]],[33,[day,160]],[23,[hour/4,300]],[70,[hour/4,40]],[84,[hour,5]],[85,[day,8]],[88,[hour,4]]])
const status=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
status.now=now
status.feeds=status.feeds.filter(f=>specs.has(f.id)).map(f=>{
 const [step,start]=specs.get(f.id)
 return {...f,status:'ok',attempted:now,success:now,insight:{state:'normal',z:null},points:Array.from({length:30},(_,i)=>[now-(29-i)*step,start+i*(f.id===33?.2:.01)])}
})
const energy={now,groups:{}}
const base=process.env.ATLAS_URL,server=base?null:await servePublic(),url=base||server.base
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width>500?900:844},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce',acceptDownloads:true})
  try{
   await context.addInitScript(()=>localStorage.setItem('qa-display-v2',JSON.stringify({level:'quant',theme:'dark',start:'marked',version:3})))
   await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
   await context.route('**/status.json',r=>r.fulfill({json:status}))
   await context.route('**/energy.json',r=>r.fulfill({json:energy}))
   await context.routeWebSocket('**/*',ws=>ws.close())
   const page=await context.newPage();page.setDefaultTimeout(15000)
   await page.clock.setFixedTime(new Date(now))
   const errors=[];page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url+'#marked')
   await page.locator('#openPlaces').click()
   await page.locator('#placesSearch').fill('Danmark')
   await page.locator('#placesSearch').press('Enter')
   const country=page.locator('#globeCountry')
   await country.locator('.gc-title').filter({hasText:'Danmark'}).waitFor()
   await country.locator('[data-gc-tab=maalinger]').click()
   await country.getByText('København · modelprognose, gyldighedstid; ikke observeret vind',{exact:false}).waitFor()
   assert.match(await country.innerText(),/samme prisområde i EUR; ikke en ekstra geografisk måling/)
   assert.match(await country.innerText(),/ikke en samlet national måling/)
   await page.goto(url+'#radar/sammenlign/33/27')
   const chart=page.locator('.sc-plot')
   await chart.waitFor()
   const notes=page.locator('.sc-notes')
   assert.match(await notes.innerText(),/Samme registrerede dato\/periode er ikke nødvendigvis samme klokkeslæt/)
   assert.match(await notes.innerText(),/ikke et investeringsafkast eller en prisforskel i fælles valuta/)
   assert.match(await notes.innerText(),/Tokyo · USD\/JPY kl\. 17 lokal tid/)
   await chart.press('Home')
   assert.match(await page.locator('.sc-time span').innerText(),/0,?0* procentpoint/)
   await page.locator('[data-scale=raw]').click()
   assert.match(await notes.innerText(),/Graferne har hver sin skala/)
   const pending=page.waitForEvent('download')
   await page.locator('.sc-view [data-csv]').click()
   const dl=await pending,rows=parse(readFileSync(await dl.path(),'utf8'));await dl.delete()
   assert.deepEqual(rows[0],['UTC','USD/JPY (JPY)','USD/DKK (DKK)','tidsnoegle_type'])
   assert.equal(rows[1][3],'registreret_dato_ikke_samtidig_kurs')
   assert.equal(rows[1][1],'160');assert.equal(rows[1][2],'7')
   assert.equal(rows.length,31)
   assert.deepEqual(errors,[])
   console.log(width+'px country forecast/area scope and comparison date keys/units/CSV PASS')
  }finally{await context.close()}
 }
}finally{if(browser)await browser.close();if(server)await server.close()}
