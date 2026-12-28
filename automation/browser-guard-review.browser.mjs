// Harmless inert formatting and mismatched provider names only. No script,
// navigation to fixture URLs, or external provider traffic.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {servePublic} from './product/usability-agent.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)))
const server=await servePublic(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const energy=read('energy.json'),world=read('world.json'),status=read('status.json')
const marker='<b data-fixture="inert">Local fixture text</b>'
const dk=energy.groups.energyPower.items.find(a=>a.id==='DK1');dk.name=marker;dk.url='https://unrelated.example.test/source'
const bank=world.banks.items.find(a=>a.id==='fed');bank.detail=marker;bank.url='https://unrelated.example.test/source'
const feed=status.feeds.find(a=>a.id===15);feed.label=marker;feed.sourceUrl='https://fixture-name.example.test/?token=synthetic-fixture';feed.licenseUrl='https://fixture-name.example.test/#session=synthetic-fixture'
const now=Date.now(),source='globalNews_gv_es';world[source]={success:now,attempted:now,items:[{sourceId:'gv_es',lang:'es',title:marker,time:now-1,timeKind:'published',author:'Fixture',regions:['Europa'],regionBasis:'publisher-category',url:'https://es.globalvoices.org/fixture/'},{sourceId:'gv_es',lang:'es',title:'Unrelated host fixture',time:now-1,timeKind:'published',author:'Fixture',regions:['Europa'],regionBasis:'publisher-category',url:'https://unrelated.example.test/fixture/'}]}
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),hits=[]
  await context.route('**/*',r=>{if(r.request().url().startsWith(server.base))return r.continue();hits.push(r.request().url());return r.abort()})
  await context.routeWebSocket('**/*',ws=>{hits.push(ws.url());ws.close()})
  await context.route('**/energy.json',r=>r.fulfill({json:energy}));await context.route('**/world.json',r=>r.fulfill({json:world}));await context.route('**/status.json',r=>r.fulfill({json:status}))
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.base+'?detail=1111141#energi/el/DK1')
  await page.locator('#enLower h2').filter({hasText:marker}).waitFor();assert.equal(await page.locator('#energy [data-fixture]').count(),0)
  assert.match(await page.locator('.enOrigin').innerText(),/kildelink ikke valideret/);assert.equal(await page.locator('.enOrigin a[href*="unrelated.example.test"]').count(),0)
  console.log(`Energy provider text rendered literally and wrong-host link omitted ${width}px PASS`)
  await page.goto(server.base+'?detail=1111141#marked/centralbanker')
  if(!await page.locator('#layerList').isVisible())await page.locator('#togglePlaces').click()
  await page.locator('#layerList [data-globe-id=fed]').click()
  await page.getByText('Kildelinket kunne ikke valideres.',{exact:true}).waitFor()
  assert.equal(await page.locator('dialog[open] [data-fixture]').count(),0);assert.equal(await page.locator('dialog[open] a[href*="unrelated.example.test"]').count(),0)
  assert.ok((await page.locator('dialog[open]').innerText()).includes(marker))
  console.log(`Globe layer plain-text detail and rejected wrong-host source ${width}px PASS`)
  await page.goto(server.base+'?detail=1111141#marked/kildestatus/15')
  await page.locator('#sourceStatus tbody tr').filter({hasText:marker}).waitFor()
  const row=page.locator('#sourceStatus tbody tr').filter({hasText:marker})
  assert.equal(await row.locator('[data-fixture]').count(),0);assert.equal(await row.locator('a[href*="synthetic-fixture"]').count(),0)
  const sourceLink=row.getByRole('link',{name:/Besøg Coinbase/});assert.ok(await sourceLink.count())
  assert.ok((await row.innerText()).includes(new URL(await sourceLink.getAttribute('href')).hostname))
  console.log(`Source status rejected credential-like metadata and labels visible host ${width}px PASS`)
  await page.goto(server.base+'?detail=1111141#marked/nyheder')
  await page.locator('#globalNewsList article').filter({hasText:marker}).waitFor()
  assert.equal(await page.locator('#globalNewsList [data-fixture]').count(),0);assert.equal(await page.getByText('Unrelated host fixture').count(),0)
  assert.deepEqual(errors,[]);assert.ok(!hits.some(u=>u.includes('example.test')));await context.close()
  console.log(`Existing global news literal text and host check ${width}px PASS`)
 }
}finally{await browser.close();await server.close()}
