import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newsMapPoints} from '../news-map.mjs'
import {countryNews,cityNewsFromCountry,countryNewsGroups} from '../country-news.mjs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const world=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
const points=newsMapPoints(world),hel=points.find(p=>p.id==='news-city-FI-Helsinki')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
 for(const [width,height] of [[1440,900],[390,844],[320,568]].filter(([w])=>!process.env.ATLAS_NEWS_WIDTH||w===Number(process.env.ATLAS_NEWS_WIDTH))){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),errors=[]
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
  const ready=()=>page.waitForFunction(()=>document.querySelector('#detailCue')?.textContent?.includes('markører'))
  const canvas=page.locator('#earth'),panel=page.locator('#globeCountry'),title=panel.locator('#gcTitle')
  const close=()=>panel.locator('[data-gc-close]').click()
  const view=async()=>{
   await page.locator('#openPlaces').click();await page.locator('#placeShare').click();const u=new URL(await page.locator('#placeLink').inputValue());await page.locator('#placesClose').click();return u.searchParams.get('globe')
  }
  await page.goto(base+`?globe=${hel.lat},${hel.lon},12,atlas#marked/nyhedskort`)
  await ready();await page.waitForFunction(()=>document.querySelector('#mapLayers')?.value==='nyhedskort'&&document.querySelector('#layerCount')?.textContent?.includes('udgiversteder'))
  assert.equal(await page.locator('#layers [data-layer=nyhedskort]').getAttribute('aria-current'),'true')
  await page.waitForTimeout(500)
  const b=await canvas.boundingBox();await canvas.click({position:{x:b.width*.5,y:b.height*.49}})
  await title.waitFor();assert.equal(await title.textContent(),'Helsinki')
  assert.equal(await panel.locator('[data-gc-tab=nyt]').getAttribute('aria-pressed'),'true')
  assert.equal(await panel.locator('[data-gc-scope=city]').first().getAttribute('aria-pressed'),'true')
  const city=cityNewsFromCountry(countryNews(world,'FI'),'FI','Helsinki');assert.equal(await panel.locator('[data-gc-tab=nyt] span').textContent(),String(city.stories.length))
  const local=panel.locator('[data-gc-news-group=city-local]')
  const group=countryNewsGroups(city.stories).find(g=>g.kind==='city-local');if(group?.total){assert.ok(await local.count());assert.match(await local.locator('summary').textContent(),new RegExp(group.publishers+' udgiver'+(group.publishers===1?'':'e')+' · '+group.editions+' udgave'+(group.editions===1?'':'r')))}
  const before=await view();assert.match(before,/^60\.17751,24\.93218,12,atlas$/)
  await panel.locator('[data-gc-scope=country]').first().click();assert.equal(await panel.locator('[data-gc-scope=country]').first().getAttribute('aria-pressed'),'true')
  assert.equal(await view(),before)
  assert.ok(await title.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),'heading unobscured')
  assert.equal(await panel.locator('#gcBody').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
  await panel.locator('[data-gc-scope=city]').first().click()
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/news-map-'+width+'.png'})
  if(city.stories.length){const positions=await panel.locator('.gc-news-section[open] .gc-item b').first().evaluate(el=>{const r=el.getBoundingClientRect(),body=el.closest('.gc-scroll').getBoundingClientRect();return {titleTop:r.top,titleBottom:r.bottom,bodyTop:body.top,bodyBottom:body.bottom}});console.log(width+'px headline '+JSON.stringify(positions));assert.ok(Math.min(positions.titleBottom,positions.bodyBottom)-Math.max(positions.titleTop,positions.bodyTop)>=16,'First local headline should be visible before scrolling')}
  await close()
  // Use the keyboard-accessible marker list for the French municipality.
  await page.locator('#togglePlaces').click();await page.locator('#layerFilters [data-choice="2"]').click()
  assert.equal(await page.locator('#layerList [data-globe-id]').count(),points.filter(p=>p.newsPlace==='city').length)
  await page.locator('#layerList [data-globe-id="news-city-FR-Bar-le-Duc"]').click()
  await title.waitFor();assert.equal(await title.textContent(),'Bar-le-Duc');assert.equal(await panel.locator('[data-gc-scope=city]').first().getAttribute('aria-pressed'),'true')
  await close()
  // A city without a reviewed local publisher is reachable through Find sted,
  // and a country fallback remains a separate explicit choice.
  await page.locator('#openPlaces').click();await page.locator('#placesSearch').fill('København');await page.locator('#placesSearch').press('Enter')
  await title.waitFor();assert.equal(await title.textContent(),'København');assert.equal(await panel.locator('[data-gc-scope=city]').first().getAttribute('aria-pressed'),'true')
  const dk=cityNewsFromCountry(countryNews(world,'DK'),'DK','København');assert.equal(await panel.locator('[data-gc-tab=nyt] span').textContent(),String(dk.stories.length))
  if(!dk.stories.length)assert.match(await panel.locator('#gcBody').textContent(),/Ingen validerede lokale overskrifter eller bynavnematch/)
  await panel.locator('[data-gc-scope=country]').first().click();assert.equal(await panel.locator('[data-gc-scope=country]').first().getAttribute('aria-pressed'),'true')
  await close();const camera=await view()
  await page.locator('#layers [data-layer=centralbanker]').click();await page.waitForFunction(()=>location.hash==='#marked/centralbanker');assert.equal(await view(),camera)
  await page.locator('#layers [data-layer=nyhedskort]').click();await page.waitForFunction(()=>location.hash==='#marked/nyhedskort');assert.equal(await view(),camera)
  // Tap ordinary land where no publisher marker exists.
  await page.goto(base+'?globe=56.1,9.5,12,atlas#marked/nyhedskort');await ready();await page.waitForTimeout(500)
  const countryBox=await canvas.boundingBox();await canvas.click({position:{x:countryBox.width*.5,y:countryBox.height*.49}})
  await title.waitFor();assert.equal(await title.textContent(),'Danmark');assert.equal(await panel.locator('[data-gc-tab=nyt]').getAttribute('aria-pressed'),'true');assert.equal(await panel.locator('[data-gc-scope=city]').count(),0)
  assert.deepEqual(errors,[])
  console.log(width+'px news map city marker click, local source scope, two municipality choices, city search fallback and camera persistence PASS')
  await context.close()
 }
}finally{await browser.close()}
