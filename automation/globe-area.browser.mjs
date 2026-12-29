import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {sphericalArea} from '../globe-area.mjs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<551})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await page.goto(base+'?globe=0,0,12,atlas#marked')
  const globe=page.locator('#earth'),list=page.locator('#pinList button'),info=page.locator('#pinInfo'),dock=page.locator('#dockToggle'),area=page.locator('#pathArea')
  await globe.waitFor();await page.locator('#expandEarth').click()
  const go=async text=>{await page.locator('#pointSearch').click();await page.locator('#placesSearch').fill(text);await page.locator('#placesSearch').press('Enter');await globe.focus()}
  const showDock=async()=>{if(await dock.getAttribute('aria-expanded')==='false')await dock.click()}
  const count=async n=>page.waitForFunction(n=>document.querySelectorAll('#pinList button').length===n,n)
  const add=async text=>{await go(text);await globe.press('p')}
  const before=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))
  await globe.press('p');await count(1);await page.locator('#pinMeasure').click()
  await add('0,1');await count(2)
  const pair=await info.textContent();assert.match(pair,/111,2 km/)
  await page.locator('#pinPath').click();await add('1,0');await count(3)
  await showDock();assert.equal(await area.isVisible(),false)
  await page.locator('#pathAdd').click()
  const open=await info.textContent();assert.match(open,/2 delstrækninger/)
  await area.click();assert.equal(await area.getAttribute('aria-pressed'),'true')
  const r=sphericalArea([{lon:0,lat:0},{lon:1,lat:0},{lon:0,lat:1}])
  const fmt=v=>(Math.round(v*10)/10).toLocaleString('da-DK',{maximumFractionDigits:2})
  assert.match(await info.textContent(),/Storcirkelstrækning.*Lukket polygon.*omkreds.*ikke landmåling/)
  assert.ok((await info.textContent()).includes(fmt(r.km2)+' km²'))
  assert.ok((await info.textContent()).includes(fmt(r.perimeter)+' km'))
  assert.ok((await info.textContent()).includes('lukning 3 → 1 ca. 111,2 km'))
  assert.deepEqual(await list.locator('b').allTextContents(),['1','2','3'])
  const metrics=await page.evaluate(()=>{
   const box=document.querySelector('#globeDock'),info=document.querySelector('#pinInfo'),button=document.querySelector('#pathArea')
   const rect=e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]}
   return {dock:rect(box),info:rect(info),button:rect(button),scrollHeight:box.scrollHeight,height:box.clientHeight,overflow:document.documentElement.scrollWidth-innerWidth,focus:document.activeElement?.id}
  })
  console.log(width+'px area '+JSON.stringify(metrics))
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/area-'+width+'.png'})
  assert.equal(metrics.overflow,0)
  assert.ok(metrics.button[1]-metrics.button[0]>=44)
  assert.ok(metrics.button[0]>=metrics.dock[0]&&metrics.button[1]<=metrics.dock[1]+1,'Area action must remain visible after its result expands')
  assert.ok(metrics.info[0]>=metrics.dock[0]&&metrics.info[1]<=metrics.dock[1]+1,'Result must remain visible with the area action')
  await dock.click();assert.ok((await dock.textContent()).includes('Areal ca. '+fmt(r.km2)+' km²'));await showDock()
  await area.focus();await area.press('Enter');assert.equal(await area.getAttribute('aria-pressed'),'false');assert.equal(await info.textContent(),open)
  await area.press('Enter')
  // Undo reverts the closed result, and adding a duplicate is rejected,
  // not rendered as a zero-area polygon.
  await page.locator('#pathUndo').click();await count(2);assert.equal(await area.isVisible(),false)
  await add('0,0');await count(3);await showDock();await area.click()
  assert.match(await info.textContent(),/Areal ikke beregnet: To punkter/)
  assert.doesNotMatch(await info.textContent(),/Lukket polygon|0 km²/)
  await page.locator('#pathUndo').click();await add('1,0');await count(3);await showDock();await area.click()
  assert.match(await info.textContent(),/Lukket polygon/)
  // No local polygon storage and no extra shared parameters.
  await page.locator('#pointSearch').click();await page.locator('#placeShare').click();await page.locator('#placeLink').waitFor()
  const shared=new URL(await page.locator('#placeLink').inputValue())
  assert.deepEqual([...shared.searchParams.keys()].sort(),['detail','globe'])
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before)
  await page.locator('#placesClose').click();await page.locator('#pathBack').click();await count(2);assert.equal(await info.textContent(),pair)
  await page.goto(shared.href);await globe.waitFor();assert.equal(await page.locator('#pinPanel').isVisible(),false)
  assert.deepEqual(errors,[]);await context.close()
 }
}finally{await browser.close()}
