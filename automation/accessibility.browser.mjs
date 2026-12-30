// Local axe-core audit of real globe UI states; no network to providers.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
const require=createRequire(import.meta.url),axePath=require.resolve('axe-core/axe.min.js')
const server=await servePublic();let browser,violations=0,needsReview=0
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  await context.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  const page=await context.newPage();page.setDefaultTimeout(15000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.base+'?detail=1111141#marked')
  await page.locator('#earth').waitFor({state:'visible'})
  await page.addScriptTag({path:axePath})
  async function audit(state){
   const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}))
   violations+=result.violations.length;needsReview+=result.incomplete.length
   console.log(JSON.stringify({width,state,version:result.testEngine.version,violations:result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})),manualReview:result.incomplete.map(v=>({id:v.id,nodes:v.nodes.length}))}))
  }
  await audit('initial-globe')
  if(width===1440){
    await page.locator('#termExpand').click()
    await page.locator('#termFocus[open]').waitFor()
    await audit('terminal-chart')
    await page.keyboard.press('Escape')
    await page.locator('#pulseStrip #termExpand').waitFor()
  }
  await page.locator('#openTools').click();await audit('tools');await page.keyboard.press('Escape')
  await page.locator('#openPlaces').click();await page.locator('#placesSearch').fill('Helsinki');await page.locator('#placesSearch').press('Enter')
  await page.locator('[data-gc-tab=nyt]').click();await audit('city-news');await page.locator('[data-gc-close]').click()
  await page.locator('#detailToggle').click();await page.locator('#detailPanel').waitFor({state:'visible'});await audit('detail-controls');await page.locator('#detailClose').click()
  await page.locator('#openPlaces').click();await page.locator('#placesSearch').fill('Danmark');await page.locator('#placesResults').waitFor({state:'visible'});await audit('location-search');await page.locator('#placesClose').click()
  await page.locator('#geoTools [data-tool=coverage]').click();await page.locator('[data-cov=area]').waitFor({state:'visible'});await audit('coverage-archive')
  assert.deepEqual(errors,[]);await context.close()
 }
 console.log(JSON.stringify({violations,needsReview,states:19}));if(violations)process.exitCode=1
}finally{await browser?.close();await server.close()}
