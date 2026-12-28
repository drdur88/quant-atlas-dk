import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {REVIEWED_NEWS_REGIME} from '../legacy-news-rights.mjs'
import {geography} from '../geo-history.mjs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const world=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
const history=JSON.parse(readFileSync(new URL('../history/globe.json',import.meta.url)))
const at=history.frames.at(-1).at
const newFrame={...history.frames.at(-1),at:at+86400000,news:{total:10,success:at+86400000,groups:Object.fromEntries(Object.keys(geography).map(k=>[k,[0,0]])),regime:REVIEWED_NEWS_REGIME,geoComparable:false}}
const oldFixture={source:'BBC World',title:'Unreviewed fixture headline',url:'https://bbc.com/news/test',topic:'Verden',region:'Europa',time:Date.now()-1000,lang:'en'}
world.news={items:[oldFixture],attempted:Date.now(),success:Date.now()}
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
 await page.route('**/world.json',r=>r.fulfill({json:world}))
 await page.route('**/history/globe.json',r=>r.fulfill({json:{...history,frames:[...history.frames,newFrame]}}))
 await page.goto(base+'#marked/nyheder')
 await page.waitForFunction(()=>document.querySelector('#newsNote')?.textContent?.includes('Begrænset kildedækning'))
 assert.equal(await page.locator('#newsList').getByText(oldFixture.title).count(),0)
 assert.ok(await page.locator('#globalNews').isVisible())
 await page.goto(base+'#marked/geopolitik')
 await page.waitForFunction(()=>document.querySelector('#layerSummary')?.textContent?.includes('Begrænset kildedækning'))
 assert.match(await page.locator('#layerList').textContent(),/sat på pause/)
 assert.equal(await page.locator('#layerList [data-point]').count(),0)
 await page.goto(base+'#marked')
 await page.locator('#geoTools [data-tool="radar"]').click()
 await page.locator('#gsEvidence').waitFor()
 await page.locator('#gsNewsDate').selectOption(String(newFrame.at))
 assert.match(await page.locator('#gsEvidence').textContent(),/Ikke generelle verdensnyheder/)
 assert.equal(await page.locator('#gsNewsList button').count(),0)
 await page.locator('#gsNewsDate').selectOption(String(at))
 assert.equal(await page.locator('#gsNewsList button').count(),6)
 assert.deepEqual(errors,[])
 console.log('Legacy headline filtering, live geopolitical pause, distinct new/historical Georadar frames PASS')
}finally{await browser.close()}
