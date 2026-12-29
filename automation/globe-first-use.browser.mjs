import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<551}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const modeModules=new Set();page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/map-modes.mjs'))modeModules.add(r.url())})
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await page.goto(base+'#marked')
  await page.waitForFunction(()=>document.querySelector('#detailCue')?.textContent?.includes('markører'))
  await page.waitForTimeout(300)
  const metrics=await page.evaluate(()=>{
   const canvas=document.querySelector('#earth').getBoundingClientRect(),dock=document.querySelector('header nav').getBoundingClientRect()
   const radius=Math.min(canvas.height*.467,canvas.width*.47),centerY=canvas.top+canvas.height*.49
   const bottom=innerWidth<1101?Math.min(innerHeight,dock.top):innerHeight
   const after=!!(document.querySelector('#geoField').compareDocumentPosition(document.querySelector('#geoTools'))&Node.DOCUMENT_POSITION_FOLLOWING)
   const controlIds=['pointSearch','expandEarth','zoomIn','zoomLevel','zoomOut','homeEarth','foldTools','detailToggle']
   const controls=Object.fromEntries(controlIds.map(id=>{const el=document.getElementById(id),r=el.getBoundingClientRect();return [id,{w:r.width,h:r.height,visible:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}]}))
   return {diameter:Math.round(2*radius),clipped:Math.max(0,centerY+radius-bottom),overflow:document.documentElement.scrollWidth-innerWidth,after,controls,cue:document.querySelector('#detailCue').textContent}
  })
  assert.equal(metrics.overflow,0);assert.ok(metrics.clipped<=1,JSON.stringify(metrics))
  assert.match(metrics.cue,/markører/)
  assert.equal(metrics.after,width===320,'Short-screen visual and DOM toolbar order must agree')
  assert.ok(Object.values(metrics.controls).every(c=>c.visible),'Initial controls must not be obscured')
  if(width<551){
   for(const id of ['pointSearch','expandEarth','zoomIn','zoomOut','homeEarth'])assert.ok(metrics.controls[id].w>=40&&metrics.controls[id].h>=40,id)
   assert.ok(metrics.controls.zoomLevel.w>=50)
  }
  if(width===320){assert.ok(metrics.diameter>=250);assert.ok(await page.locator('#geoBelowHint').isVisible())}
  console.log(width+'px first-use '+JSON.stringify(metrics))
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/first-final-'+width+'.png'})
  await page.locator('#detailToggle').click();await page.locator('#detailPanel').waitFor()
  if(width===320)assert.ok(await page.locator('#detailPanel').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('header nav').getBoundingClientRect().top+1),'Detail panel must not sit behind bottom navigation')
  await page.keyboard.press('Escape');assert.equal(await page.locator('#detailPanel').isVisible(),false)
  await page.locator('#foldTools').click();assert.equal(await page.locator('#zoomLevel').isVisible(),false);assert.ok(await page.locator('#detailToggle').isVisible())
  await page.locator('#foldTools').click();assert.ok(await page.locator('#zoomLevel').isVisible())
  await page.locator('#expandEarth').click();await page.locator('#earth').focus()
  for(let i=0;i<18;i++){
   assert.ok(await page.evaluate(()=>document.querySelector('#globeBox').contains(document.activeElement)))
   await page.keyboard.press('Tab')
  }
  await page.locator('#earth').focus();await page.keyboard.press('Escape')
  assert.equal(await page.locator('#globeBox').evaluate(el=>el.classList.contains('enlarged')),false)
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'expandEarth')
  if(width===320){
   // The existing analysis workflow must still open above its panel, then
   // return to the globe-first order with the same button focus on close.
   const coverage=page.locator('#geoTools [data-tool=coverage]')
   await coverage.click();await page.locator('#geoStation').waitFor()
   await page.waitForFunction(()=>document.querySelector('#geoTools').nextElementSibling===document.querySelector('#geoField'))
   await page.locator('[data-cov=area]').waitFor();await page.locator('[data-cov=measures]').waitFor()
   await page.locator('#geoExit').click();await page.waitForFunction(()=>document.querySelector('#geoField').parentElement.lastElementChild===document.querySelector('#geoTools'))
   assert.equal(await page.evaluate(()=>document.activeElement?.dataset.tool),'coverage')
   assert.ok(await coverage.evaluate(el=>{const r=el.getBoundingClientRect(),dock=document.querySelector('header nav').getBoundingClientRect();return r.top>=50&&r.bottom<=dock.top+1}),'Restored keyboard focus must stay visible')
   // Resize without losing the source controls or their keyboard focus.
   await page.setViewportSize({width:320,height:800});await page.waitForFunction(()=>document.querySelector('#geoTools').nextElementSibling===document.querySelector('#geoField'))
   assert.equal(await page.evaluate(()=>document.activeElement?.dataset.tool),'coverage')
   assert.ok(await coverage.evaluate(el=>{const r=el.getBoundingClientRect(),dock=document.querySelector('header nav').getBoundingClientRect();return r.top>=50&&r.bottom<=dock.top+1}),'Restored keyboard focus must stay visible')
   await page.setViewportSize({width:320,height:568});await page.waitForFunction(()=>document.querySelector('#geoField').parentElement.lastElementChild===document.querySelector('#geoTools'))
   assert.equal(await page.evaluate(()=>document.activeElement?.dataset.tool),'coverage')
   assert.ok(await coverage.evaluate(el=>{const r=el.getBoundingClientRect(),dock=document.querySelector('header nav').getBoundingClientRect();return r.top>=50&&r.bottom<=dock.top+1}),'Restored keyboard focus must stay visible')
  }
  assert.equal(modeModules.size,1,'Map layer and globe must share one stateful map-mode module')
  assert.deepEqual(errors,[])
  await context.close()
 }
}finally{await browser.close()}
