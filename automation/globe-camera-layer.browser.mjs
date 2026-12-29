import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const hash=k=>k==='marked'?'#marked':'#marked/'+k
const layers=['skibsruter','centralbanker','forsyning','energi','afvigelser','geopolitik','marked']
const vec=(lat,lon,zoom)=>[lat,lon,zoom]
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  const canvas=page.locator('#earth'),box=page.locator('#globeBox'),search=page.locator('#pointSearch')
  const ready=()=>page.waitForFunction(()=>document.querySelector('#detailCue')?.textContent?.includes('markører'))
  const view=async()=>{
   await search.click();await page.locator('#placesSearch').waitFor()
   await page.locator('#placeShare').click();await page.locator('#placeLink').waitFor()
   const url=new URL(await page.locator('#placeLink').inputValue())
   const xyz=url.searchParams.get('globe').split(',').slice(0,3).map(Number)
   await page.locator('#placesClose').click()
   return xyz
  }
  const eq=async(expected,msg)=>assert.deepEqual(await view(),expected,msg)
  const switchLayer=async(k,expanded=false)=>{
   const before=await page.locator('#mapLayers').inputValue()
   if(before===k)return
   if(expanded)await page.locator('#mapLayers').selectOption(k)
   else await page.locator('#layers [data-layer="'+k+'"]').click()
   await page.waitForFunction(h=>location.hash===h,hash(k))
   await page.waitForFunction(k=>document.querySelector('#layers [data-layer="'+k+'"]')?.getAttribute('aria-current')==='true',k)
  }
  const locationSearch=async text=>{
   await search.click();await page.locator('#placesSearch').fill(text);await page.locator('#placesSearch').press('Enter')
   if(await page.locator('#globeCountry').isVisible())await page.locator('[data-gc-close]').click()
   await canvas.focus()
  }
  const openList=async()=>{if(!await page.locator('#geoList').isVisible())await page.locator('#togglePlaces').click()}
  const closeList=async()=>{if(await page.locator('#geoList').isVisible())await page.locator('#geoDismiss').click()}
  const home=()=>canvas.press('Home')
  // An initial direct layer link without a camera still opens its layer default.
  await page.goto(base+'#marked/skibsruter');await ready();await eq(vec(17,45,1),'initial direct layer default')
  await page.goto(base+'?globe=55.68,12.57,12,atlas#marked/centralbanker');await ready()
  await eq(vec(55.68,12.57,12),'explicit shared camera wins over initial layer default')
  // Use real named coordinates, keyboard pan across the date line and zoom.
  await locationSearch('2,179.5')
  await canvas.press('ArrowRight');await canvas.press('+')
  const moved=await view()
  assert.deepEqual(moved,vec(2,-179.5,15))
  // No pins: normal layer navigation preserves camera, but updates selected
  // layer (and its data/list) and browser back/forward history as before.
  for(const k of layers){
   await switchLayer(k);await eq(moved,'normal layer '+k)
   assert.equal(await page.locator('#exchangePanel').evaluate(el=>el.hidden),k!=='marked')
  }
  await page.goBack();await page.waitForFunction(()=>location.hash==='#marked/geopolitik');await eq(moved,'back')
  await page.goForward();await page.waitForFunction(()=>location.hash==='#marked');await eq(moved,'forward')
  // Data-only filters must not recenter; region changes only Home target.
  await openList();await page.locator('#venueRegion').selectOption('Europa');await closeList();await eq(moved,'exchange region filter')
  await openList();await page.locator('#venueSwitch [data-status=open]').click();await closeList();await eq(moved,'open exchanges filter')
  await openList();assert.equal(await page.locator('#venueSwitch [data-status=open]').getAttribute('aria-pressed'),'true')
  await closeList();await home();await eq(vec(53,14,1),'explicit region Home')
  await locationSearch('2,179.5')
  await canvas.press('ArrowRight');await canvas.press('+')
  await switchLayer('energi');await openList();await page.locator('#layerFilters [data-choice="2"]').click();await closeList();await eq(moved,'EU energy filter')
  await openList();assert.equal(await page.locator('#layerFilters [data-choice="2"]').getAttribute('aria-pressed'),'true')
  await closeList();await home();await eq(vec(50,12,2.1),'explicit selected energy Home')
  await locationSearch('2,179.5');await canvas.press('ArrowRight');await canvas.press('+')
  await switchLayer('skibsruter');await openList();await page.locator('#layerFilters [data-choice="1"]').click();await closeList();await eq(moved,'passage direction/change filter')
  await closeList()
  // Fullscreen dropdown and manual layers both retain exact camera with no pin.
  await page.locator('#expandEarth').click()
  assert.equal(await box.evaluate(el=>el.classList.contains('enlarged')),true)
  for(const k of ['centralbanker','skibsruter','marked']){await switchLayer(k,true);await eq(moved,'fullscreen '+k)}
  // Pause automatic rotation rather than continue drifting on a layer switch.
  await canvas.press('Space');assert.equal(await page.locator('#globeSpin').getAttribute('aria-pressed'),'true')
  await switchLayer('centralbanker',true)
  assert.equal(await page.locator('#globeSpin').getAttribute('aria-pressed'),'false')
  const stopped=await view();await page.waitForTimeout(150);await eq(stopped,'camera remains stopped after switch')
  // Preservation must be independent of pin state, including existing A–B
  // measurement. The test receives only tab-local points, not user data.
  await locationSearch('55.68,12.57');await canvas.press('p')
  await eq(vec(55.68,12.57,12),'pinned Copenhagen')
  await switchLayer('skibsruter',true);await eq(vec(55.68,12.57,12),'one pin')
  if(await page.locator('#dockToggle').getAttribute('aria-expanded')==='false')await page.locator('#dockToggle').click()
  await page.locator('#pinMeasure').click();await locationSearch('55.68,13.57');await canvas.press('p')
  await switchLayer('centralbanker',true);await eq(vec(55.68,13.57,12),'two pins')
  assert.equal(await page.locator('#pinList button').count(),2)
  // Save a view on one layer, then restore it from another. Explicit
  // saved layer/camera restoration wins over passive preservation.
  await search.click();await page.locator('#placeName').fill('Regression view');await page.locator('#placeSave').click()
  await page.waitForFunction(()=>document.querySelector('#placeSaved').textContent.includes('Regression view'))
  await page.locator('#placesClose').click()
  await switchLayer('skibsruter',true);await home();await eq(vec(17,45,1),'explicit layer Home with pins')
  await search.click();await page.locator('#placeSaved [data-place-open]').click()
  await page.waitForFunction(()=>location.hash==='#marked/centralbanker')
  await eq(vec(55.68,13.57,12),'saved view cross-layer restore')
  // Explicit search of a different layer's data point moves as requested.
  await search.click();await page.locator('#placesSearch').fill('Tokyo JPX')
  await page.locator('#placesResults button').filter({hasText:'Tokyo'}).first().click()
  await page.waitForFunction(()=>location.hash==='#marked')
  await page.locator('#modal').waitFor()
  await page.locator('#modal').press('Escape')
  const tokyo=await view()
  assert.ok(Math.abs(tokyo[0]-35.7)<1&&Math.abs(tokyo[1]-139.8)<1,'explicit marker search should still move camera: '+tokyo)
  assert.equal(tokyo[2],12)
  assert.deepEqual(errors,[])
  console.log(width+'px camera preserved across seven normal layers, fullscreen dropdown, history, filters, spin stop, pin states, Home and saved/shared/point navigation PASS')
  await context.close()
 }
}finally{await browser.close()}
