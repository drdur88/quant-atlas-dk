// Synthetic checks on a fresh context. No remote page, telemetry or source fetch.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'

const server=await servePublic()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const [width,height] of [[1440,900],[390,844],[320,568]]){
    const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<500})
    const errors=[]
    await c.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
    await c.routeWebSocket('**/*',ws=>ws.close())
    const p=await c.newPage()
    p.on('pageerror',err=>errors.push(err.message))
    const el=s=>p.locator(s)
    const ready=()=>p.waitForFunction(()=>document.querySelector('#detailCue')?.textContent.includes('markører'))
    await p.goto(server.base)
    await ready()
    const frame=await p.evaluate(()=>{
      const view=document.querySelector('#earth').getBoundingClientRect()
      const dock=innerWidth<=1100?document.querySelector('header nav').getBoundingClientRect().top:innerHeight
      const fits=selector=>{
        const el=document.querySelector(selector),r=el.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=dock+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }
      return {overflow:document.documentElement.scrollWidth-innerWidth,diameter:Math.round(Math.min(view.height*.934,view.width*.94)),
        obscured:['#openPlaces','#openTools','#togglePlaces','#detailToggle','#zoomOut','#zoomIn','#homeEarth',innerWidth<500?'#openLayers':'#layers [data-layer=nyhedskort]'].filter(s=>!fits(s))}
    })
    assert.deepEqual(frame.obscured,[],JSON.stringify(frame))
    assert.equal(frame.overflow,0)
    assert.ok(frame.diameter>=({1440:680,390:350,320:250})[width])
    await el('#openTools').press('Enter')
    assert.equal(await el('#drawerResults [type=button]').count(),12)
    await el('#drawerSearch').fill('umuligt søgeresultat')
    assert.match(await el('#drawerMessage').innerText(),/Ingen resultater/)
    await el('#drawerSearch').fill('dækning')
    await el('#drawerSearch').press('ArrowDown')
    assert.match(await p.evaluate(()=>document.activeElement.textContent),/Dækning/)
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'openTools')
    const rowCount=await el('#venueRows button').count()
    assert.ok(rowCount>0)
    await el('#detailToggle').click()
    for(const preset of ['light','research','auto']){
      await el('[data-preset='+preset+']').click()
      assert.equal(await el('#venueRows button').count(),rowCount)
      assert.equal(await el('#zoomValue').textContent(),'1×')
    }
    await p.keyboard.press('Escape')
    await el('#openPlaces').click()
    await el('#placesSearch').fill('Danmark')
    await el('#placesSearch').press('Enter')
    await el('#gcTitle').waitFor()
    assert.equal(await el('#gcTitle').textContent(),'Danmark')
    await el('[data-gc-close]').click()
    // A missing archive is recoverable without a page reload or live call.
    await c.route('**/history/coverage.json*',r=>r.abort())
    await el('#openTools').click()
    await el('#drawerSearch').fill('Dækning')
    await el('#drawerSearch').press('Enter')
    await el('#geoContent .gs-action').first().waitFor()
    assert.match(await el('#geoContent').innerText(),/kunne ikke|utilgængelig|ingen gemte/i)
    await c.unroute('**/history/coverage.json*')
    await el('#geoContent').getByRole('button',{name:'Prøv igen'}).click()
    await el('[data-cov=area]').waitFor()
    await el('#geoExit').click()
    assert.equal(await p.evaluate(()=>document.activeElement.id),'openTools')
    assert.deepEqual(errors,[])
    console.log(width+'px',frame,'Drawer, search, data invariants, keyboard and archive recovery PASS')
    await c.close()
  }
}finally{await browser.close();await server.close()}
