// Fixed source-regime boundary in actual local UI and CSV, no external calls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {csv as parse} from './feeds/engine.mjs'
import {AIS_CHANGE_AT,AIS_CHANGE_NOTICE,AIS_REGIME_BEFORE,AIS_REGIME_AFTER,sites} from '../coverage-model.mjs'

const before=AIS_CHANGE_AT-3600000,after=AIS_CHANGE_AT,later=after+3600000
const sample=(at,count)=>[count,count?20:null,at]
const frame=(at,ships,planes)=>({at,rows:Object.fromEntries(sites.map(s=>[s.id,[sample(at,ships),sample(at,planes)]]))})
const frames=[frame(before,4,3),frame(after,0,1),frame(later,2,0)]
frames[1].rows.shanghai[0]=null
const fixture={version:1,frames}
const base=process.env.ATLAS_URL,server=base?null:await servePublic(),url=base||server.base
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width>500?900:width<360?568:844},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce',acceptDownloads:true})
  try{
   await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
   await context.route('**/history/coverage.json',r=>r.fulfill({json:fixture}))
   await context.routeWebSocket('**/*',ws=>ws.close())
   const page=await context.newPage();page.setDefaultTimeout(15000)
   await page.clock.setFixedTime(new Date(later))
   const errors=[];page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url+'?tool=coverage#marked')
   const area=page.locator('[data-cov=area]'),measures=page.locator('[data-cov=measures]'),slider=page.locator('[data-cov=time]')
   await area.waitFor()
   const notice=page.locator('[data-cov=source-change]')
   assert.equal(await notice.locator('a').getAttribute('href'),AIS_CHANGE_NOTICE)
   // Keep the CSV disclosure ahead of the long notice, especially at 320px.
   assert.equal(await notice.evaluate(el=>Boolean(document.querySelector('[data-cov=archive]').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)),true)
   assert.match(await notice.innerText(),/faktisk ændring er ikke verificeret/)
   assert.match(await notice.innerText(),/00 UTC, ikke bekræftet skiftetid/)
   const selectFrame=async i=>slider.evaluate((el,i)=>{el.value=i;el.dispatchEvent(new Event('input',{bubbles:true}))},i)
   await selectFrame(0)
   assert.match(await measures.locator('div').first().innerText(),/Kilderegime før 1\. januar/)
   await selectFrame(1)
   const ship=measures.locator('div').first(),plane=measures.locator('div').last()
   assert.match(await ship.innerText(),/0 friske positioner modtaget · trafikniveau ukendt/)
   assert.match(await ship.innerText(),/Anmeldt kilderegime fra 1\. januar/)
   assert.match(await ship.innerText(),/Ingen ændring beregnet på tværs af kildeskiftet/)
   assert.doesNotMatch(await ship.innerText(),/-4 modtagne positioner/)
   assert.match(await plane.innerText(),/-2 modtagne positioner siden sidst/)
   await area.selectOption('shanghai')
   assert.match(await ship.innerText(),/Ingen måling.*trafikniveau ukendt/s)
   await area.selectOption('sound')
   await selectFrame(2)
   assert.match(await ship.innerText(),/\+2 modtagne positioner siden sidst/)
   assert.match(await plane.innerText(),/-1 modtagne positioner siden sidst/)
   await page.locator('[data-cov=archive] summary').click()
   assert.match(await page.locator('[data-cov=archiveSummary]').innerText(),/Arkivet spænder over det anmeldte skibskildeskift/)
   const pending=page.waitForEvent('download');await page.locator('[data-cov=exportArea]').click()
   const dl=await pending,rows=parse(readFileSync(await dl.path(),'utf8'),';');await dl.delete()
   const out=rows.slice(1).map(row=>Object.fromEntries(rows[0].map((k,i)=>[k,row[i]])))
   assert.equal(out[0].kilderegime,AIS_REGIME_BEFORE)
   assert.equal(out[2].kilderegime,AIS_REGIME_AFTER)
   assert.equal(out[2].antal_modtagne_friske_positioner,'0')
   assert.equal(out[2].aendring_modtagne_positioner,'')
   assert.equal(out[3].aendring_modtagne_positioner,'-2')
   assert.equal(out[4].aendring_modtagne_positioner,'2')
   // The other mode must keep the same evidence link and uncertainty note.
   // Network interception above aborts the four remote map tile requests.
   await page.locator('[data-cov=now]').click()
   await notice.waitFor()
   assert.equal(await notice.locator('a').getAttribute('href'),AIS_CHANGE_NOTICE)
   assert.match(await notice.innerText(),/faktisk ændring er ikke verificeret/)
   await page.locator('[data-cov=samples]').click()
   assert.equal(await notice.locator('a').getAttribute('href'),AIS_CHANGE_NOTICE)
   assert.deepEqual(errors,[])
   console.log(width+'px announced AIS transition, zero/missing, ship delta suppression and unaffected aircraft/CSV PASS')
  }finally{await context.close()}
 }
}finally{if(browser)await browser.close();if(server)await server.close()}
