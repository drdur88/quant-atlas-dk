import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
const base='http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:8123/') && r.status()>=400) errors.push(r.status()+' '+r.url())})
  for(const file of readdirSync('site/quant-atlas-dk').filter(x=>x.endsWith('.html'))){
    await page.goto(base+file)
    await page.evaluate(()=>document.fonts.ready)
    assert.match(await page.locator('body').evaluate(el=>getComputedStyle(el).fontFamily),/Inter/i)
    if(file==='investorer.html'){
      await page.locator('#q').fill('Howard Marks')
      assert.equal(await page.locator('#count').innerText(),'2 profiler')
      assert.equal(await page.getByRole('heading',{name:'Howard Marks',exact:true}).isVisible(),true)
    } else if(file==='index.html'){
      await page.locator('#worldDate').filter({hasText:'Dataudtræk'}).waitFor()
      await page.getByRole('link',{name:'Kildestatus',exact:true}).click()
      const sourcePanel=page.locator('#sourceStatus')
      await sourcePanel.getByRole('status').filter({hasText:'Viser 100 af 100 kilder'}).waitFor()
      const catalogueRows=sourcePanel.locator('tbody tr')
      assert.equal(await catalogueRows.count(),100)
      const {feeds}=JSON.parse(readFileSync('site/quant-atlas-dk/status.json','utf8'))
      await sourcePanel.getByRole('combobox').selectOption('reference')
      assert.equal(await catalogueRows.count(),feeds.filter(f=>f.seriesType==='reference').length)
      await sourcePanel.getByRole('combobox').selectOption('missing')
      assert.equal(await catalogueRows.count(),100-feeds.length)
      await sourcePanel.getByRole('combobox').selectOption('')
      await sourcePanel.getByRole('searchbox').fill('Coinbase')
      assert.equal(await catalogueRows.count(),1)
      await catalogueRows.getByRole('button').click()
      await page.getByRole('dialog',{name:'Coinbase Exchange'}).waitFor()
      await page.keyboard.press('Escape')
      const routes=await page.locator('nav[aria-label="Hovedmenu"] a').evaluateAll(nodes=>nodes.map(a=>a.hash))
      for(const hash of routes){await page.goto(base+hash);assert.ok(await page.locator('main h1:visible,main h2:visible').count(),hash)}
    }
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}

