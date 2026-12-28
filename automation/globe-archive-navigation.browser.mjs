import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const audit=process.env.ATLAS_AUDIT==='1'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
  await page.goto(base+'#marked')
  await page.locator('#earth').waitFor()
  const sample=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#336688';ctx.fillRect(0,0,512,512);return c.toDataURL('image/jpeg').split(',')[1]})
  const valid='2023-08-01',missing='2023-08-02',other='2023-08-03'
  await page.route('https://gibs.earthdata.nasa.gov/**',route=>{
   const url=route.request().url(),date=[valid,missing,other].find(d=>url.includes(d))
   // Simulate NASA telling the client it returned a different day. No live request.
   return route.fulfill({status:200,body:Buffer.from(sample,'base64'),contentType:'image/jpeg',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'layer-time-actual','layer-time-actual':date===missing||date===other?valid:date||''}})
  })
  // Search from the real fullscreen controls; check the selected country and camera.
  await page.locator('#expandEarth').click()
  await page.locator('#pointSearch').click()
  await page.locator('#placesSearch').fill('Danmark')
  await page.locator('#placesSearch').press('Enter')
  await page.locator('#globeCountry .gc-title').filter({hasText:'Danmark'}).waitFor()
  await page.waitForFunction(()=>document.querySelector('#zoomValue').textContent==='8×')
  await page.locator('[data-gc-close]').click()
  // Compare a valid fixture with a wrong-date response. Keep selected country camera.
  await page.locator('#openArchiveFull').click()
  await page.locator('#satDateA').fill(valid)
  await page.locator('#satCompare').check()
  await page.locator('#satDateB').fill(missing)
  await page.locator('#archiveDialog [type=submit]').click()
  await page.waitForFunction(()=>/Intet billede|Ingen billeddata/.test(document.querySelector('#satStatus')?.textContent||''))
  const status=await page.locator('#satStatus').textContent(),split=await page.locator('#satSplit').isVisible(),source=await page.locator('#earthSource a').textContent()
  console.log(width+'px partial comparison '+JSON.stringify({status,split,source,zoom:await page.locator('#zoomValue').textContent()}))
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/archive-'+width+'.png'})
  if(!audit){
   assert.ok(split,'Retain comparison when exactly one day has data')
   assert.match(status,new RegExp(missing));assert.match(source,/VIIRS/)
   assert.equal(await page.locator('#zoomValue').textContent(),'8×')
   assert.equal(await page.locator('#satLeft').textContent(),valid)
   assert.equal(await page.locator('#satRight').textContent(),missing)
   // Wait for paint then verify the valid side is the fixture color and the
   // missing side is neutral, not the valid date or the static relief.
   const pixels=()=>page.locator('#earth').evaluate(c=>{
    const ctx=c.getContext('2d'),median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
    return [[.14,.36],[.64,.86]].map(([left,right])=>{
     const channels=[[],[],[]]
     for(let x=left;x<right;x+=.04)for(let y=.32;y<.68;y+=.04){
      const p=ctx.getImageData(Math.floor(c.width*x),Math.floor(c.height*y),1,1).data
      for(let k=0;k<3;k++)channels[k].push(p[k])
     }
     return channels.map(median)
    })
   })
   const isDark=p=>Math.abs(p[0]-13)<=3&&Math.abs(p[1]-24)<=3&&Math.abs(p[2]-36)<=3
   const isValid=p=>Math.abs(p[0]-51)<=5&&Math.abs(p[1]-102)<=5&&Math.abs(p[2]-136)<=5
   await page.waitForTimeout(300)
   const colors=await pixels();assert.ok(isValid(colors[0])&&isDark(colors[1]),JSON.stringify(colors))
   await page.locator('#satDivider').press('Home');assert.equal(await page.locator('#satDivider').inputValue(),'0')
   await page.locator('#satDivider').press('End');assert.equal(await page.locator('#satDivider').inputValue(),'100')
   // A small nudge must keep the requested dates and divider, not switch dates or reset view.
   await page.locator('#earth').focus();await page.keyboard.press('ArrowRight')
   await page.waitForTimeout(400);await page.locator('#satSplit').waitFor()
   assert.equal(await page.locator('#satDivider').inputValue(),'100')
   assert.match(await page.locator('#satStatus').textContent(),new RegExp(missing))
   // Open full-screen search to share; exact two dates retained, no invalid replacement.
   await page.locator('#pointSearch').click();await page.locator('#placeShare').click()
   const url=new URL(await page.locator('#placeLink').inputValue())
   assert.equal(url.searchParams.get('sat'),valid+','+missing)
   await page.locator('#placesClose').click()
   // Reverse the comparison. The missing side must follow its date.
   await page.locator('#openArchiveFull').click()
   await page.locator('#satDateA').fill(missing);await page.locator('#satDateB').fill(valid)
   await page.locator('#archiveDialog [type=submit]').click()
   await page.locator('#satSplit').waitFor()
   assert.equal(await page.locator('#satLeft').textContent(),missing)
   await page.waitForTimeout(300)
   const reversed=await pixels();assert.ok(isDark(reversed[0])&&isValid(reversed[1]),JSON.stringify(reversed))
   // Both days missing: do not claim a VIIRS observation or enable comparison.
   await page.locator('#openArchiveFull').click()
   await page.locator('#satDateB').fill(other)
   await page.locator('#archiveDialog [type=submit]').click()
   await page.locator('#satStatus').filter({hasText:'Intet billede'}).waitFor()
   assert.equal(await page.locator('#satSplit').isVisible(),false)
   assert.match(await page.locator('#earthSource a').textContent(),/2004/)
  }
  await page.locator('#satEnd').click()
  await page.locator('#earth').focus();await page.keyboard.press('Escape')
  // Wrong archive links must not quietly appear to be a successfully restored view.
  await page.goto(base+'?globe=55.68,12.57,12,earth&sat=2017-01-01#marked')
  await page.waitForFunction(()=>document.querySelector('#detailCue')?.textContent?.includes('markører'))
  const reported=await page.evaluate(()=>({zoom:document.querySelector('#zoomValue').textContent,bar:!document.querySelector('#satBar').hidden,text:document.querySelector('#toast')?.textContent?.includes('Kontrollér linket')}))
  console.log(width+'px invalid date link '+JSON.stringify(reported))
  if(!audit){assert.equal(reported.zoom,'1×');assert.equal(reported.bar,false);assert.equal(reported.text,true);assert.deepEqual(errors,[])}
  await context.close()
 }
}finally{await browser.close()}
