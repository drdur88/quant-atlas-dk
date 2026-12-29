import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<551}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await page.goto(base+'?globe=0,0,12,atlas#marked')
  const globe=page.locator('#earth'),list=page.locator('#pinList button'),info=page.locator('#pinInfo'),dock=page.locator('#dockToggle')
  await globe.waitFor();await page.locator('#expandEarth').click()
  const go=async text=>{await page.locator('#pointSearch').click();await page.locator('#placesSearch').fill(text);await page.locator('#placesSearch').press('Enter');await globe.focus()}
  const showDock=async()=>{if(await dock.getAttribute('aria-expanded')==='false')await dock.click()}
  const count=async n=>page.waitForFunction(n=>document.querySelectorAll('#pinList button').length===n,n)
  // Existing two-point result remains valid and is kept separately.
  await globe.press('p');await count(1);await page.locator('#pinMeasure').click()
  await go('0,1');await globe.press('p');await count(2)
  assert.match(await info.textContent(),/111,2 km/)
  const pair=await info.textContent()
  const storageBefore=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)))
  await page.locator('#pinPath').click();assert.equal(await page.locator('#pinPanel').getAttribute('data-mode'),'path')
  await go('0,2');await globe.press('p');await count(3)
  assert.match(await dock.textContent(),/222,4 km/)
  await showDock()
  assert.match(await info.textContent(),/222,4 km · 2 delstrækninger/)
  assert.match(await info.textContent(),/Kuglemodel, ikke vej, sejlrute eller terræn/)
  assert.deepEqual(await list.locator('b').allTextContents(),['1','2','3'])
  assert.deepEqual(await list.locator('.pathSegment').allTextContents(),['1 → 2 · ca. 111,2 km','2 → 3 · ca. 111,2 km'])
  assert.equal(await page.locator('#pinPairTools').isVisible(),false)
  if(width<551){
   assert.ok(await page.locator('#pinPathTools').evaluate(el=>{const box=document.querySelector('#globeDock').getBoundingClientRect();return [...el.querySelectorAll('button:not([hidden])')].every(b=>{const r=b.getBoundingClientRect();return r.top>=box.top&&r.bottom<=box.bottom+1&&r.height>=44})}),'All four path actions should fit in the mobile dock')
   assert.equal(await page.locator('#detailScale').evaluate(el=>getComputedStyle(el).visibility),'hidden')
  }
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/path-'+width+'.png'})
  // A real pointer/touch tap on the map adds another point while collecting.
  // Undo must recover the exact analytic path without changing the pair.
  await dock.click()
  const rect=await globe.boundingBox(),x=rect.x+rect.width*.5,y=rect.y+rect.height*.49
  if(width<551)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
  await count(4);await showDock();await page.locator('#pathUndo').click();await count(3)
  assert.match(await info.textContent(),/222,4 km/)
  await page.locator('#pathUndo').click();await count(2);assert.match(await info.textContent(),/111,2 km/)
  await go('0,2');await globe.press('p');await count(3);await showDock()
  await page.locator('#pathAdd').click();assert.equal(await page.locator('#pathAdd').getAttribute('aria-pressed'),'false')
  assert.equal(await page.locator('#globeBox').evaluate(el=>el.classList.contains('measuring')),false)
  await page.locator('#pathBack').click();await count(2)
  assert.equal(await info.textContent(),pair);assert.deepEqual(await list.locator('b').allTextContents(),['A','B'])
  await page.locator('#pinPath').click();await count(3);assert.match(await info.textContent(),/222,4 km/)
  // Start another local path without changing the saved pair, then add with
  // the actual camera keys. Escape stops collecting before exiting fullscreen.
  await page.locator('#pathAdd').click();await globe.press('Escape');assert.equal(await page.locator('#globeBox').evaluate(el=>el.classList.contains('enlarged')),true)
  assert.equal(await page.locator('#pathAdd').getAttribute('aria-pressed'),'false')
  await page.locator('#pathReset').click();await count(0);assert.equal(await page.locator('#pathAdd').getAttribute('aria-pressed'),'true')
  await go('0,0');await globe.press('p')
  for(let i=1;i<12;i++){await globe.press('ArrowRight');await globe.press('p')}
  await count(12);await showDock()
  assert.match(await info.textContent(),/11 delstrækninger.*Maks. 12 punkter/)
  assert.equal(await page.locator('#pathAdd').isDisabled(),true)
  assert.equal(await page.locator('#globePin').isDisabled(),true)
  await globe.press('p');await count(12)
  await page.locator('#pathBack').click();await count(2);assert.equal(await info.textContent(),pair)
  // The multi-point path stays local to the tab, independent of saved views.
  // Sharing the camera exposes only the pre-existing public camera/detail keys.
  await page.locator('#pinPath').click();await count(12)
  await page.locator('#pointSearch').click();await page.locator('#placeShare').click()
  await page.locator('#placeLink').waitFor()
  const shared=new URL(await page.locator('#placeLink').inputValue())
  assert.deepEqual([...shared.searchParams.keys()].sort(),['detail','globe'])
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),storageBefore)
  await page.locator('#placesClose').click()
  await page.locator('#pathBack').click();await count(2)
  await page.locator('#pinClear').click();assert.equal(await page.locator('#pinPanel').isVisible(),false)
  await globe.press('Escape');assert.equal(await page.locator('#globeBox').evaluate(el=>el.classList.contains('enlarged')),false)
  await page.goto(shared.href);await globe.waitFor()
  assert.equal(await page.locator('#pinPanel').isVisible(),false);await count(0)
  assert.deepEqual(errors,[])
  console.log('Multi-point globe measurement, pair retention, analytic distances, limits and keyboard recovery: '+width+'px PASS')
  await context.close()
 }
}finally{await browser.close()}
