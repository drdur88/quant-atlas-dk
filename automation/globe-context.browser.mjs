// Real controls, local site and a fresh browser context per viewport.
// Only the checked-out snapshots can resolve, never a live provider.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {findPlaces,sharedPlace} from '../globe-places.mjs'
import {sharedAnalysis} from '../geo-share.mjs'

const server=process.env.ATLAS_URL?null:await servePublic()
const base=process.env.ATLAS_URL||server.base
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const helsinki=findPlaces('Helsinki')[0]
const bookmark='Lokal testvisning'
try{
  for(const [width,height] of [[1440,900],[390,844],[320,568]]){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<500})
    const errors=[]
    await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
    await context.routeWebSocket('**/*',ws=>ws.close())
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror',error=>errors.push(error.message))
    const el=selector=>page.locator(selector)
    const click=selector=>el(selector).click()
    const title=el('#gcTitle')
    const samePlace=async()=>{
      await title.waitFor()
      assert.equal(await title.textContent(),'Helsinki')
      assert.equal(await el('[data-gc-tab=nyt]').getAttribute('aria-pressed'),'true')
    }
    const camera=async()=>{
      await click('#openPlaces')
      await click('#placeShare')
      const link=await el('#placeLink').inputValue()
      await click('#placesClose')
      assert.ok(!link.includes('Lokal')&&!link.includes('Helsinki'))
      assert.ok(!new URL(link).searchParams.has('point'))
      return sharedPlace(link)
    }
    const layer=async(label,key)=>{
      if(width>=1000)await click('#layers [data-layer='+key+']')
      else{
        await click('#openLayers')
        await el('#drawerResults').getByRole('button',{name:label,exact:true}).click()
      }
      await page.waitForFunction(k=>document.querySelector('#mapLayers').value===k,key)
      await samePlace()
    }
    const tool=async(label,id,ready)=>{
      await click('#openTools')
      await el('#drawerSearch').fill(label)
      await el('#drawerResults').getByRole('button',{name:new RegExp('^'+label+'\\b')}).press('Enter')
      await el(ready).waitFor()
      assert.equal(await el('#globeCountry').isVisible(),false)
      assert.equal(await title.textContent(),'Helsinki')
      await click('#geoShare')
      const shared=sharedAnalysis(await el('#geoSharing input').inputValue())
      await page.keyboard.press('Escape')
      assert.equal(shared.tool,id)
      assert.deepEqual(shared.view,expected,'Camera moved on opening '+id)
    }
    await page.goto(base+'?detail=1111141#marked/nyhedskort')
    await page.waitForFunction(()=>document.querySelector('#detailCue')?.textContent?.includes('markører'))
    await el('#earth').press('f')
    await el('#placesSearch').fill('Helsinki')
    await el('#placesSearch').press('Enter')
    await samePlace()
    // The camera is deliberately off-centre. Restoring only the camera or
    // inferring the selected place from its centre would lose the city.
    await el('#earth').press('ArrowRight')
    const saved=await camera()
    assert.equal(saved.lat,helsinki.lat)
    assert.equal(saved.lon,helsinki.lon+1)
    assert.equal(saved.zoom,12)
    await click('#openPlaces')
    await el('#placeName').fill(bookmark)
    await click('#placeSave')
    await click('#placesClose')
    await layer('Skibsruter','skibsruter')
    const ships={...saved,layer:'#marked/skibsruter'}
    assert.deepEqual(await camera(),ships)
    await layer('Centralbanker','centralbanker')
    const expected={...saved,layer:'#marked/centralbanker'}
    assert.deepEqual(await camera(),expected)
    await page.goBack()
    await samePlace()
    assert.deepEqual(await camera(),ships)
    await page.goForward()
    await samePlace()
    assert.deepEqual(await camera(),expected)
    await click('#togglePlaces')
    assert.equal(await el('#globeCountry').isVisible(),false)
    await click('#geoDismiss')
    await samePlace()
    await tool('Tidsmaskine','time','#gsReading')
    await el('#gsLayer').selectOption('ports')
    await tool('Handel','flows','[data-gf=group]')
    await el('[data-gf=group]').selectOption('33')
    await click('[data-gf-tab=passages]')
    await tool('Scenarier','scenario','[data-gf-center]')
    await click('[data-gf-reset]')
    await tool('Dækning','coverage','[data-cov=area]')
    await el('[data-cov=area]').selectOption('suez')
    await tool('Trafikanalyse','impact','[data-gi=site]')
    await tool('Forklar AI','xai','#gsExplanation')
    await tool('Georadar','radar','#gsEvidence')
    await tool('Vejr','weather','[data-wx=retry]')
    await click('[data-wx-layer=rain]')
    await el('[data-wx=retry]').waitFor()
    await tool('Trafik','traffic','[data-tr-start]')
    await click('#geoExit')
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'openTools')
    await samePlace()
    assert.deepEqual(await camera(),expected)
    await el('#earth').press('Home')
    assert.equal(await el('#globeCountry').isVisible(),false)
    await click('#openPlaces')
    await click('[data-place-open]')
    await samePlace()
    assert.deepEqual(await camera(),saved)
    assert.ok(!page.url().includes('Lokal')&&!page.url().includes('Helsinki'))
    // A failed polygon download cannot identify coordinates, but it does
    // not invalidate country codes from a known gazetteer result.
    await page.route('**/world-50m.json',r=>r.abort())
    await page.reload()
    await page.waitForFunction(()=>document.querySelector('#earth')?.getAttribute('aria-label')?.includes('kunne ikke hentes'))
    await click('#openPlaces')
    await click('[data-place-open]')
    await samePlace()
    assert.deepEqual(await camera(),saved)
    assert.deepEqual(errors,[])
    console.log(width+'px selected city, camera, layers, history, list, nine tools, offline providers and local restoration PASS')
    await context.close()
  }
}finally{
  await browser.close()
  await server?.close()
}
