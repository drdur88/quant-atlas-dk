// Real Chromium interaction on the local, tracked public preview. All external
// requests are blocked; downloads are checked against saved source snapshots.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {csv as parse} from './feeds/engine.mjs'
import {sourceColumns,coverageColumns,impactColumns,coverageRows,impactWeekRows,csv as serialize} from '../free-data-export.mjs'
import {duration,firstIndex,day,dayKey,parseDate} from '../geo-impact-model.mjs'
const base=process.env.ATLAS_URL,server=base?null:await servePublic()
const url=base||server.base
const sourceDoc=JSON.parse(readFileSync(new URL('../status.json',import.meta.url)))
const coverageDoc=JSON.parse(readFileSync(new URL('../history/coverage.json',import.meta.url)))
const impactDoc=JSON.parse(readFileSync(new URL('../history/impact.json',import.meta.url)))
const worldDoc=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
let browser
let scenarios=0,heldDownloads=0
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width>500?900:844},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500,acceptDownloads:true})
  const page=await context.newPage();page.setDefaultTimeout(10000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  const bounds=async control=>assert.equal(await control.evaluate(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=innerWidth+1}),true)
  const download=async button=>{
   const pending=page.waitForEvent('download');await button.click();const d=await pending
   const content=readFileSync(await d.path(),'utf8');await d.delete();return {filename:d.suggestedFilename(),content,rows:parse(content,';')}
  }
  await page.goto(url+'#marked/kildestatus')
  const panel=page.locator('#sourceStatus'),button=panel.locator('#sourceDownload')
  await panel.locator('#sourceCount').filter({hasText:'Viser 100 af 100 kilder'}).waitFor()
  await panel.locator('input').fill('Coinbase');await panel.locator('#sourceCount').filter({hasText:'Viser 1 af 100 kilder'}).waitFor()
  await bounds(button);assert.match(await panel.locator('#sourceAudit').innerText(),/Dataudtræk:.*(?:dansk tid)/s)
  const source=await download(button),id=sourceDoc.feeds.find(f=>f.id===15)
  assert.deepEqual(source.rows[0],sourceColumns);assert.equal(source.rows.length,2)
  assert.equal(source.rows[1][0],'15');assert.equal(source.rows[1][sourceColumns.indexOf('seneste_vaerdi')],String(id.points.at(-1)[1]))
  assert.equal(source.rows[1][sourceColumns.indexOf('snapshot_utc')],new Date(sourceDoc.now).toISOString())
  for(const [query,id,expectedStatus] of [['TRACE Fixed Income',52,'key'],['Worldwide Rig Count',73,'error']]){
   const held=sourceDoc.feeds.find(f=>f.id===id)
   assert.equal(held.refreshHeld,true)
   await panel.locator('input').fill(query);await panel.locator('#sourceCount').filter({hasText:'Viser 1 af 100 kilder'}).waitFor()
   const row=panel.locator('tbody tr:has(th)')
   assert.match(await row.textContent(),/Hentning og ny deling sat på pause/)
   assert.ok(await row.getByRole('link',{name:'Brugsvilkår'}).count())
   const csv=await download(button),cells=csv.rows[1]
   assert.equal(cells[sourceColumns.indexOf('kilde_id')],String(id))
   assert.equal(cells[sourceColumns.indexOf('kildestatus')],expectedStatus)
   assert.equal(cells[sourceColumns.indexOf('automatisk_hentning_paa_pause')],'ja')
   assert.equal(cells[sourceColumns.indexOf('seneste_vaerdi')],held.points.length?String(held.points.at(-1)[1]):'');heldDownloads++
  }
  await panel.locator('input').fill('No-source-match-abcdef');assert.equal(await button.isDisabled(),true)
  await panel.locator('input').fill('');assert.equal(await button.isEnabled(),true)
  scenarios++
  await page.goto(url+'?tool=coverage#marked')
  const area=page.locator('[data-cov=area]');await area.waitFor();await area.selectOption('sound')
  await page.locator('[data-cov=archive] summary').click();const areaButton=page.locator('[data-cov=exportArea]')
  await bounds(areaButton)
  const region=await download(areaButton);assert.equal(region.content,serialize(coverageRows(coverageDoc,'sound')));assert.deepEqual(region.rows[0],coverageColumns)
  const all=await download(page.locator('[data-cov=exportAll]'));assert.equal(all.content,serialize(coverageRows(coverageDoc,'all')))
  assert.match(await page.locator('[data-cov=archiveSummary]').innerText(),/uden valideret måling/)
  scenarios++
  await page.goto(url+'?tool=impact#marked')
  const siteField=page.locator('[data-gi=site]');await siteField.waitFor();await siteField.selectOption('chokepoint1')
  await page.locator('[data-gi=back]').click();await page.locator('[data-gi=explanation] summary').click()
  const exportControl=page.locator('[data-gi=export]');await bounds(exportControl)
  const evidence=await download(exportControl),index=Number(await page.locator('[data-gi=day]').inputValue()),site=worldDoc.passages.items.find(p=>p.id==='chokepoint1')
  assert.ok(index>=firstIndex&&index<duration);assert.deepEqual(evidence.rows[0],impactColumns)
  assert.equal(evidence.content,serialize(impactWeekRows(impactDoc,site,index)))
  assert.equal(evidence.rows.length,14);assert.ok(evidence.filename.includes(dayKey(parseDate(impactDoc.end)-(duration-1-index)*day)))
  assert.deepEqual(errors,[]);scenarios++
  console.log('Free data tools: source, coverage and impact CSV checked at '+width+'px PASS')
  await context.close()
 }
 console.log('Verified '+scenarios+'/6 download journeys and '+heldDownloads+'/4 held-source CSV checks against local saved data.')
}finally{if(browser)await browser.close();if(server)await server.close()}
