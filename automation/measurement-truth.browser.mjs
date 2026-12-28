// Real local Chromium against archived snapshots, no external traffic.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {analysisLink} from '../geo-share.mjs'
const server=await servePublic(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const view={lat:55,lon:12,zoom:1.55,mode:'earth',layer:'#marked'}
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  await context.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
  const coverageFixture=JSON.parse(readFileSync(new URL('../history/coverage.json',import.meta.url)))
  const deadline=Date.now()+3600000
  await context.route('**/history/coverage.json',r=>r.fulfill({json:{...coverageFixture,retryUntil:{ship:deadline}}}))
  await context.routeWebSocket('**/*',ws=>ws.close())
  const page=await context.newPage();page.setDefaultTimeout(10000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  for(const tool of ['time','coverage']){
   const doc=JSON.parse(readFileSync(new URL('../history/'+(tool==='time'?'globe':'coverage')+'.json',import.meta.url)))
   const at=doc.frames[0].at-1,indicator=page.locator(tool==='time'?'#gsReplacement':'[data-cov=replacement]')
   await page.goto(analysisLink(server.base,view,tool,{at,id:tool==='coverage'?'sound':undefined}))
   await indicator.waitFor({state:'visible'})
   const notice=await indicator.innerText()
   assert.ok(notice.includes(new Date(at).toISOString()));assert.match(notice,/senest gemte/)
   const slider=page.locator(tool==='time'?'#gsDay':'[data-cov=time]')
   assert.equal(Number(await slider.inputValue()),doc.frames.length-1)
   if(doc.frames.length>1){
    await slider.evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))})
    assert.equal(await indicator.isVisible(),false)
   }
   await page.goto(analysisLink(server.base,view,tool,{at:doc.frames[0].at,id:tool==='coverage'?'sound':undefined}))
   await slider.waitFor({state:'attached'})
   assert.equal(Number(await slider.inputValue()),0)
   assert.equal(await indicator.isVisible(),false)
   if(tool==='coverage'){
    assert.match(await page.locator('[data-cov=check]').textContent(),/Kildebegrænsning: Skibe tidligst nyt forsøg/)
    assert.doesNotMatch(await page.locator('[data-cov=check]').textContent(),/Fly tidligst nyt forsøg/)
   }
   console.log(`${tool}, ${width}px: missing and exact archive links PASS`)
  }
  assert.deepEqual(errors,[]);await context.close()
 }
}finally{await browser.close();await server.close()}
