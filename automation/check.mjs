import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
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
      const routes=await page.locator('nav[aria-label="Hovedmenu"] a').evaluateAll(nodes=>nodes.map(a=>a.hash))
      for(const hash of routes){await page.goto(base+hash);assert.ok(await page.locator('main h1:visible,main h2:visible').count(),hash)}
    }
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}

