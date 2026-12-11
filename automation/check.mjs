import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
const base=process.env.ATLAS_URL || 'http://127.0.0.1:8123/quant-atlas-dk/'
const root=existsSync('site/quant-atlas-dk/index.html')?'site/quant-atlas-dk':'.'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.url().startsWith(base) && r.status()>=400) errors.push(r.status()+' '+r.url())})
  for(const file of readdirSync(root).filter(x=>x.endsWith('.html'))){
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
      const catalogueRows=sourcePanel.locator('tbody tr:has(th)')
      assert.equal(await catalogueRows.count(),100)
      const {feeds}=JSON.parse(readFileSync(root+'/status.json','utf8'))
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
      const routes=await page.locator('header [data-nav]').evaluateAll(nodes=>nodes.map(a=>a.href))
      assert.ok(routes.some(href=>href.endsWith('/investorer.html')))
      for(const url of routes){
        await page.goto(url)
        await page.locator('main h1:visible,main h2:visible').first().waitFor()
        assert.equal(await page.locator('header [aria-current="page"]').count(),1,url)
      }

      // Changing globe mode used to overwrite the catalogue's layout.
      await page.goto(base+'#katalog')
      await page.locator('#view [data-view="list"]').click()
      await page.locator('header [data-nav="marked"]').click()
      await page.locator('#viewModes [data-view="atlas"]').click()
      await page.locator('#pulseEdit').click()
      await page.locator('[data-choose][aria-pressed="true"]').first().click()
      await page.locator('#pulseApply').click()
      await page.reload()
      await page.locator('#pulseEdit').waitFor()
      assert.equal(await page.locator('.pulseItem').count(),4)
      await page.locator('header [data-nav="katalog"]').click()
      await page.locator('#results.list').waitFor()
      assert.equal(await page.locator('#viewModes [data-view="atlas"]').getAttribute('aria-pressed'),'true')

      await page.goto(base+'index.html#katalog/kilde/15')
      await page.getByRole('dialog',{name:'Coinbase Exchange'}).waitFor()
      if(feeds.find(f=>f.id===15)?.points.length)await page.locator('.openMeasure').waitFor()
      await page.locator('#saveDetail').click()
      await page.keyboard.press('Escape')
      await page.goto(base+'#viden/sharpe')
      await page.locator('[data-mark="sharpe"]').first().click()
      await page.locator('header [data-nav="gemte"]').click()
      await page.locator('#savedDesk a[href="#viden/sharpe"]').waitFor()
      await page.locator('#results [data-detail="15"]').waitFor()

      await page.goto(base+'#samlinger/5')
      await page.locator('#collectionIntro a[href*="DK1"]').click()
      await page.locator('#enCompare').waitFor()
      assert.equal(await page.locator('#enSeries').inputValue(),'DK1')
      assert.equal(await page.locator('#enCompare').inputValue(),'DK2')
      await page.reload()
      await page.locator('#enCompare').waitFor()
      assert.equal(await page.locator('#enCompare').inputValue(),'DK2')

      await page.setViewportSize({width:375,height:812})
      await page.locator('#omni').click()
      await page.locator('#findTerm').fill('Howard Marks')
      await page.locator('#searchGroups').getByText('People',{exact:true}).click()
      await page.locator('#findResults [data-result]').filter({hasText:'Howard Marks'}).first().waitFor()
      await page.locator('#findTerm').press('Enter')
      await page.waitForURL(/investorer\.html#profil\/Howard%20Marks$/)
      await page.locator('#sample').click()
      await page.locator('#omni').click()
      await page.locator('#findTerm').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('header [data-nav="gemte"]').click()
      await page.locator('#savedDesk a[href*="Howard%20Marks"]').waitFor()
      for(const hash of ['#gemte','#samlinger','#marked','#energi/el','#lab','#viden','#katalog']){
        await page.goto(base+hash)
        await page.locator('main h1:visible').first().waitFor()
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),hash)
      }
    }
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}

