// Real Chromium with local synthetic image fixtures; no live tile traffic.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
const server=await servePublic(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  await context.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  const page=await context.newPage();page.setDefaultTimeout(15000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.base+'#marked')
  await page.locator('#geoTools [data-tool=terrain]').click()
  await page.locator('#terrainDialog .gt-status button').waitFor({state:'visible'})
  const credit=page.locator('#terrainDialog .gt-credit-text')
  assert.match(await credit.innerText(),/2016 & 2017/)
  assert.match(await credit.innerText(),/OpenStreetMap contributors/)
  for(const a of await credit.locator('a').all())assert.equal(await a.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1}),true)
  await page.locator('#terrainDialog details summary').click()
  assert.match(await page.locator('#terrainDialog details').innerText(),/ikke aktuelle satellitfotos/)
  assert.match(await page.locator('#terrainDialog details').innerText(),/Zoom over 14/)
  await page.locator('#terrainDialog [data-gt-close]').click()
  await page.locator('#terrainDialog').waitFor({state:'hidden'})
  assert.deepEqual(errors,[]);await context.close()
  console.log(`3D credit visible (${width}x${height}) and failed engine fallback PASS`)
 }
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
 await context.routeWebSocket('**/*',ws=>ws.close())
 const page=await context.newPage();page.setDefaultTimeout(15000)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(server.base+'#marked')
 const image=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#336688';ctx.fillRect(0,0,512,512);const jpeg=c.toDataURL('image/jpeg').split(',')[1];ctx.fillStyle='#008800';ctx.fillRect(0,0,512,512);return {jpeg,png:c.toDataURL('image/png').split(',')[1]}})
 let calls=0,mode='noheader'
 await page.route('https://gibs.earthdata.nasa.gov/**',r=>{
  const u=r.request().url(),cloud=u.includes('Cloud_Fraction'),relief=u.includes('Bathymetry')
  if(relief&&mode==='partial'&&++calls===1)return r.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'}})
  if(!relief&&mode==='noheader')calls++
  return r.fulfill({status:200,body:Buffer.from(cloud?image.png:image.jpeg,'base64'),contentType:cloud?'image/png':'image/jpeg',headers:{'Access-Control-Allow-Origin':'*'}})
 })
 await page.goto(server.base+'?globe=55.68,12.57,12,earth&sat=2023-08-01#marked')
 await page.locator('#satStatus').filter({hasText:'uden læsbar svardato'}).waitFor()
 assert.ok(calls>0&&calls<=14);assert.match(await page.locator('#satStatus').innerText(),/Valgt UTC-dato 2023-08-01/)
 console.log('Daily GIBS unavailable date response header is disclosed; 14-tile bound PASS')
 mode='partial';calls=0
 await page.goto(server.base+'?globe=55.68,12.57,12,earth#marked')
 await page.locator('#satStatus').filter({hasText:'kortfelter kunne ikke hentes'}).waitFor()
 assert.match(await page.locator('#satStatus').innerText(),/Blue Marble/);assert.ok(calls>1&&calls<=14)
 console.log('Partial static relief is not labelled complete; 14-tile bound PASS')
 mode='noheader';calls=0
 await page.goto(server.base+'?tool=weather#marked')
 await page.locator('[data-wx=status]').filter({hasText:'uden læsbar svardato'}).waitFor()
 assert.match(await page.locator('[data-wx=status]').innerText(),/6 kortfelter/)
 assert.equal(calls,6)
 assert.deepEqual(errors,[]);await context.close()
 console.log('Cloud GIBS date uncertainty and six-tile bound PASS')
}finally{await browser.close();await server.close()}
