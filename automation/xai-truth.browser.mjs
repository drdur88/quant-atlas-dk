// Local browser: saved globe sources and synthetic fixture for a tiny signal.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {runLab} from '../lab-engine.mjs'
import {signedReturn} from '../xai-display.mjs'
const server=await servePublic(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const status=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
const points=Array.from({length:85},(_,i)=>[status.now-(85-i)*3600000,100*(1+1e-8*i)])
const fixture=structuredClone(status);fixture.feeds.find(r=>r.id===93).points=points
const row=runLab(points,{strategy:'ridge'}).rows[1]
assert.ok(row.signal>0&&row.signal<5e-6&&row.position===1)
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  let synthetic=false
  await context.route('**/*',r=>!r.request().url().startsWith(server.base)?r.abort():synthetic&&r.request().url()===server.base+'status.json'?r.fulfill({json:fixture}):r.continue())
  await context.routeWebSocket('**/*',ws=>ws.close())
  const page=await context.newPage();page.setDefaultTimeout(10000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.base+'?tool=xai#marked')
  const panel=page.locator('#gsExplanation');await panel.waitFor({state:'visible'})
  const message=await panel.innerText()
  assert.match(message,/Observation:.*Dataudtræk:/s);assert.match(message,/Modelindeks, ikke sandsynlighed eller prognose/)
  assert.match(message,/ikke årsager i verden/);assert.match(message,/grænse 65 før afrunding/)
  const select=page.locator('#gsExplain'),ids=await select.locator('option').evaluateAll(options=>options.map(o=>o.value))
  assert.ok(ids.length>1);await select.selectOption(ids[1]);assert.equal(await panel.locator('a').last().getAttribute('href'),'#marked/kildestatus/'+ids[1])
  console.log(`Globe XAI source and attribution semantics ${width}px PASS`)
  synthetic=true
  await page.goto(server.base+'#lab/forklaring/93/ridge/20/10/100/0/'+row.time)
  await page.locator('#xSummary .x-value').waitFor({state:'visible'})
  assert.equal((await page.locator('#xSummary .x-value').innerText()).replace(/\s/g,''),signedReturn(row.signal).replace(/\s/g,''))
  assert.match(await page.locator('#xSummary').innerText(),/Eksponering\s+100,0\s*%/)
  assert.match(await page.locator('#xSummary').innerText(),/positive signal/)
  assert.match(await page.locator('#xFoot').innerText(),/kan ikke fastslå årsager/)
  assert.deepEqual(errors,[])
  console.log(`Quant Lab tiny positive signal with 100% simulated exposure ${width}px PASS`)
  await context.close()
 }
}finally{await browser.close();await server.close()}
