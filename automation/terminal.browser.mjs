// Only the checked-out site and its local snapshots may load.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'

const server=await servePublic()
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const desktop={width:1440,height:900}
  const context=await browser.newContext({viewport:desktop,reducedMotion:'reduce'})
  await context.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>errors.push(e.message))
  const el=s=>page.locator(s)
  const panel=el('#pulseStrip.qa-terminal')
  const metrics=panel.locator('button.pulseItem[data-metric]')
  const toggle=el('header #termToggle')
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),
    'Horizontal overflow at '+page.viewportSize().width+'px')
  const camera=async()=>{
    await el('#openPlaces').click()
    await el('#placeShare').click()
    const view=new URL(await el('#placeLink').inputValue()).searchParams.get('globe')
    await el('#placesClose').click()
    assert.ok(view)
    return view
  }

  await page.goto(server.base)
  await metrics.first().waitFor()
  await toggle.waitFor()
  assert.equal(await metrics.count(),5)
  assert.equal(await metrics.first().getAttribute('aria-pressed'),'true')
  await fits()
  await panel.locator('[data-metric="15"]').click()
  await el('#termTitle').filter({hasText:'BTC/USD'}).waitFor()
  await el('#termChart svg').first().waitFor()
  assert.equal(await panel.locator('.pulseItem[aria-pressed=true]').getAttribute('data-metric'),'15')
  const cursor=el('#termChart input[type=range]')
  await cursor.press('Home')
  await el('#termReadout').waitFor()
  const first=(await el('#termReadout').innerText()).trim()
  assert.ok(first)
  await cursor.press('ArrowRight')
  await page.waitForFunction(old=>{
    const reading=document.querySelector('#termReadout')?.innerText.trim()
    return reading&&reading!==old
  },first)
  assert.match(await el('#termPeer option[value="92"]').textContent(),/ETH/i)
  await el('#termPeer').selectOption('92')
  const lines=el('#termChart path.term-line')
  await lines.nth(1).waitFor()
  const paths=await lines.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')))
  assert.equal(paths.length,2)
  assert.ok(paths.every(Boolean)&&paths[0]!==paths[1])
  await cursor.press('Home')
  assert.equal((await cursor.getAttribute('aria-valuetext')).match(/indeks 100/g)?.length,2)
  assert.deepEqual(await el('#termReadout i').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).borderTopStyle)),['solid','dashed'])

  // The timeline uses the same side of the screen and must receive clicks.
  await el('#geoTools [data-tool="time"]').click()
  await el('#gsReading').waitFor()
  await panel.waitFor({state:'hidden'})
  await toggle.waitFor({state:'hidden'})
  await el('#gsBack').click()
  await el('#geoExit').click()
  await panel.waitFor()
  assert.equal(await panel.locator('#termPeer').inputValue(),'92')

  // Both ways out of the expanded chart restore the same comparison and focus.
  for(const key of ['Escape','Enter']){
    await panel.locator('#termExpand').click()
    const dialog=el('#termFocus[open]')
    await dialog.locator('#termExpand:focus').waitFor()
    assert.equal(await dialog.locator('path.term-line').count(),2)
    await page.keyboard.press(key)
    await dialog.waitFor({state:'detached'})
    await panel.locator('#termExpand:focus').waitFor()
    assert.equal(await panel.locator('#termPeer').inputValue(),'92')
  }
  await el('#termSource').click()
  await el('#modal[open]').waitFor()
  await page.keyboard.press('Escape')

  // Follow in the terminal, then remove in a second Radar tab without reloading.
  const watch=el('#termWatch'),following=el('.term-heading [data-list=watch]')
  assert.equal(await watch.getAttribute('aria-pressed'),'false')
  await watch.click()
  assert.equal(await watch.getAttribute('aria-pressed'),'true')
  assert.equal(await following.locator('span').innerText(),'1')
  await following.click()
  assert.equal(await following.getAttribute('aria-pressed'),'true')
  assert.equal(await metrics.count(),1)
  assert.equal(await metrics.getAttribute('data-metric'),'15')
  const radar=await context.newPage()
  radar.on('pageerror',e=>errors.push(e.message))
  await radar.goto(server.base+'#radar/afvigelser')
  const tracked=radar.locator('#radar [data-watch="15"]')
  assert.equal(await tracked.getAttribute('aria-pressed'),'true')
  await tracked.click()
  await panel.locator('.term-empty').waitFor()
  assert.equal(await following.locator('span').innerText(),'0')
  await radar.close()
  await el('.term-heading [data-list=main]').click()
  await panel.locator('[data-metric="15"]').click()
  assert.equal(await watch.getAttribute('aria-pressed'),'false')
  // Removing the final watched series from the enlarged view must free the map.
  await watch.click()
  await following.click()
  await el('#termExpand').click()
  await el('#termFocus[open] #termWatch').click()
  await el('#termFocus[open]').waitFor({state:'detached'})
  await panel.locator('.term-empty').waitFor()
  await el('.term-heading [data-list=main]').click()
  await el('#pulseEdit').click()
  await el('#pulseChoices [aria-pressed=true]').first().click()
  await el('#pulseApply').click()
  assert.equal(await metrics.count(),4)

  // An off-centre view catches a reset to the initial camera on layout changes.
  await el('#earth').press('ArrowRight')
  const view=await camera()
  await toggle.click()
  await panel.waitFor({state:'detached'})
  assert.equal(await camera(),view)
  await toggle.click()
  await metrics.first().waitFor()
  assert.equal(await camera(),view)
  await toggle.click()
  await page.reload()
  await toggle.waitFor()
  assert.equal(await panel.count(),0,'Collapsed state must survive reload')
  await toggle.click()
  await metrics.first().waitFor()
  assert.equal(await metrics.count(),4)

  for(const [width,height] of [[390,844],[320,568]]){
    await page.setViewportSize({width,height})
    await panel.waitFor({state:'detached'})
    await toggle.waitFor({state:'hidden'})
    await fits()
  }
  await page.setViewportSize(desktop)
  await metrics.first().waitFor()
  await toggle.waitFor()
  await fits()

  await context.route('**/status.json*',r=>r.abort())
  await page.reload()
  await el('#pulseRetry').waitFor()
  await context.unroute('**/status.json*')
  await el('#pulseRetry').click()
  await metrics.first().waitFor()
  assert.equal(await el('#pulseRetry').count(),0)
  assert.equal(await metrics.count(),4)
  // A blocked module must still allow use of the original market overview.
  await context.route('**/terminal.mjs*',r=>r.abort())
  await page.reload()
  await el('#pulseStrip:not(.qa-terminal) .pulseItem').first().waitFor()
  assert.equal(await el('#pulseStrip .pulseItem').count(),4)
  await el('#pulseEdit').click()
  await el('#pulseChoices').waitFor()
  await page.keyboard.press('Escape')
  assert.deepEqual(errors,[])
  console.log('Desktop terminal: chart, comparison, focus, Radar sync, source, preferences, camera, responsive layout and retry PASS')
}finally{await browser?.close();await server.close()}
