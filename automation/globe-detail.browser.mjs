import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
 for(const width of [1440,390,320]){
   const context=await browser.newContext({viewport:{width,height:width>500?900:844},reducedMotion:'reduce'})
   await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
   const page=await context.newPage()
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(base+'#marked')
   const toggle=page.locator('#detailToggle'),panel=page.locator('#detailPanel'),count=page.locator('#detailCount')
   await toggle.waitFor()
   assert.ok(await toggle.evaluate(el=>{
     const a=el.getBoundingClientRect(),b=document.querySelector('#earthControls').getBoundingClientRect()
     return a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom
   }),'Detail control must not cover the zoom rail')
   await toggle.click()
   await panel.waitFor()
   assert.equal(await panel.locator('[data-detail]').count(),7)
   assert.equal(await panel.locator('[data-preset=auto]').getAttribute('aria-pressed'),'true')
   assert.ok(await panel.evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>0}))
   await panel.locator('[data-preset=research]').click()
   assert.equal(await panel.locator('[data-detail=labels]').inputValue(),'high')
   await panel.locator('[data-detail=points]').selectOption('off')
   await page.waitForFunction(()=>document.querySelector('#detailCount')?.textContent?.startsWith('0 /'))
   assert.match(await count.textContent(),/markører i udsnittet/)
   await panel.locator('[data-detail=labels]').selectOption('off')
   await panel.locator('[data-detail=grid]').selectOption('off')
   await page.keyboard.press('Escape')
   assert.equal(await panel.isVisible(),false)
   await page.reload()
   await toggle.click()
   assert.equal(await panel.locator('[data-detail=labels]').inputValue(),'off')
   assert.equal(await panel.locator('[data-detail=points]').inputValue(),'off')
   await panel.locator('#detailReset').click()
   assert.equal(await panel.locator('[data-preset=auto]').getAttribute('aria-pressed'),'true')
   await panel.locator('#detailClose').click()
   assert.ok(await page.locator('#detailScale').isVisible())
   await page.goto(base+'?globe=55.675,12.569,12,earth&detail=4424444#marked')
   await toggle.click()
   assert.equal(await panel.locator('[data-detail=points]').inputValue(),'off')
   assert.equal(await panel.locator('[data-detail=labels]').inputValue(),'off')
   await page.waitForFunction(()=>document.querySelector('#zoomValue')?.textContent?.includes('12'))
   await panel.locator('#detailClose').click()
   assert.deepEqual(errors,[])
   console.log('Globe details, persistence, keyboard, shared view and bounds: '+width+'px PASS')
   await context.close()
 }
}finally{await browser.close()}
