// Journey E. Use the repository snapshot, intercept external navigation and
// live quotes, and check the same series reaches the local backtest.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'

const server=process.env.ATLAS_URL?null:await servePublic()
const base=server?.base||process.env.ATLAS_URL
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname))
const snapshot=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
const btc=snapshot.feeds.find(row=>row.id===15)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500})
  const errors=[]
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  await context.route('**/status.json',r=>r.fulfill({json:snapshot}))
  const page=await context.newPage()
  page.setDefaultTimeout(20000)
  page.on('pageerror',error=>errors.push(error.message))
  const modal=page.locator('#modal[open]')
  const fits=async()=>{
   assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1),width+'px overflow')
  }
  await page.goto(base+'#marked/signaler')
  await page.locator('#feedTable .mRow').first().waitFor()
  const quote=page.locator('.quote[data-market="15"]')
  await quote.press('Enter')
  await modal.locator('.priceBasis').waitFor()
  assert.ok(await modal.locator('.mPlot .chart').isVisible())
  assert.equal(await modal.locator('.unitText').innerText(),btc.unit)
  const stamp=t=>new Date(t).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
  assert.equal(await modal.locator('.priceBasis').innerText(),'Historisk timeluk · '+stamp(btc.points.at(-1)[0])+' DK')
  assert.equal(await modal.locator('.seriesFetched').innerText(),'Senest hentet · '+stamp(btc.success)+' DK')
  const source=modal.getByRole('link',{name:/Åbn datakilde/})
  const external=new URL(await source.getAttribute('href'))
  assert.equal(external.hostname,'docs.cdp.coinbase.com')
  assert.match(external.pathname,/get-product-candles$/)
  assert.equal(external.protocol,'https:')
  assert.ok((await source.innerText()).includes(external.hostname))
  assert.equal(await source.getAttribute('target'),'_blank')
  assert.match(await source.getAttribute('rel'),/noopener noreferrer/)
  // Only test routing to the source. Never contact an external service.
  await context.route(external.href,r=>r.fulfill({contentType:'text/plain',body:'Local routing check'}))
  const [popup]=await Promise.all([page.waitForEvent('popup'),source.press('Enter')])
  await popup.waitForURL(external.href)
  await popup.close()
  const lab=modal.getByRole('link',{name:'Test i Quant Lab'})
  assert.equal(await lab.getAttribute('href'),'#lab/15')
  const offsets=await modal.evaluate(d=>[...d.querySelectorAll('.seriesActions a')].map(a=>Math.round(a.getBoundingClientRect().bottom-d.getBoundingClientRect().bottom)))
  assert.ok(offsets.length===2&&offsets.every(x=>x<=0),'Actions below the fold at '+width+'px')
  await fits()
  await modal.locator('.seriesTable summary').press('Enter')
  const table=modal.getByRole('table')
  await table.waitFor()
  assert.equal(await table.locator('tbody tr').count(),btc.points.length)
  assert.deepEqual(await table.locator('tbody tr').evaluateAll(rows=>rows.map(tr=>[Date.parse(tr.querySelector('time').dateTime),Number(tr.querySelector('td').textContent.replace(',','.'))])),btc.points.slice().reverse())
  await fits()
  await modal.locator('.seriesTable summary').press('Enter')
  await page.keyboard.press('Escape')
  await quote.click()
  await lab.press('Enter')
  await page.locator('#labPanel').waitFor()
  assert.equal(await page.locator('#labAsset').inputValue(),'15')
  assert.equal(await page.locator('#pointSource').getAttribute('href'),'#marked/kildestatus/15')
  assert.ok(await page.locator('#labBenchmark').isVisible())
  await page.goBack()
  await page.locator('#feedTable .mRow').first().waitFor()
  for(const id of [52,73,17]){
   const row=snapshot.feeds.find(s=>s.id===id)
   await page.locator('#feedTable [data-market="'+id+'"]').click()
   await modal.locator('.seriesDetail').waitFor()
   await fits()
   assert.equal(await lab.count(),0)
   if(id!==17){
    assert.match(await modal.innerText(),/sat på pause/)
    assert.equal(await modal.locator('.seriesTerms').getAttribute('href'),row.licenseUrl)
    assert.ok((await modal.innerText()).includes(row.sourceLimitation))
   }else assert.match(await modal.innerText(),/Referencedata/)
   assert.equal(await modal.locator('#getPoints').count(),Number(row.points.length>0))
   if(!row.points.length)assert.equal(await modal.locator('.bigPrice').innerText(),'Ingen måling')
   await modal.locator('.seriesMethod summary').press('Enter')
   assert.equal(await modal.locator('.seriesMethod dd').first().innerText(),'–')
   await page.keyboard.press('Escape')
  }
  assert.deepEqual(errors,[])
  console.log(width+'px PASS · source and Lab button bottom offsets (px)',offsets)
  await context.close()
 }
}finally{await browser.close();await server?.close()}
