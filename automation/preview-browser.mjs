// Exercise the actual self-contained local-file preview, not the online app.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const supplied=process.env.ATLAS_PREVIEW_DIR
const dir=supplied?resolve(supplied):mkdtempSync(join(tmpdir(),'quantatlas-offline-'))
let browser
try {
 if(!supplied)execFileSync(process.execPath,['automation/preview.mjs',dir],{stdio:'inherit'})
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 const base=pathToFileURL(join(dir,'index.html')).href
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  const errors=[],external=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/https?:\/\//,r=>{external.push(r.request().url());return r.abort()})
  await page.goto(base+'#marked')
  if(width===1440){
    const desk=page.locator('#pulseStrip.qa-terminal')
    await desk.locator('#termChart path.term-line').first().waitFor()
    assert.equal(await desk.locator('.pulseItem').count(),5)
  }else assert.equal(await page.locator('#pulseStrip.qa-terminal').count(),0)
  await page.locator('#detailToggle').waitFor({state:'visible'})
  await page.locator('#detailToggle').click()
  await page.locator('#detailPanel').waitFor({state:'visible'})
  await page.goto(base+'#marked/nyheder')
  await page.locator('#globalNewsSummary').filter({hasText:'overskrifter'}).waitFor()
  assert.match(await page.locator('#worldDate').textContent(),/Nyhedskilder/)
  await page.goto(base+'#radar/overblik')
  await page.locator('#rdDate').filter({hasText:'Dataudtræk'}).waitFor()
  await page.locator('#radar').getByText('Mit overblik',{exact:true}).waitFor()
  assert.doesNotMatch(await page.locator('#radar').textContent(),/Kunne ikke åbne Mit dashboard/)
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  await page.close()
  console.log('Offline file preview: globe detail, news and dynamic dashboard, '+width+'px PASS (no external HTTP requests)')
 }
} finally {await browser?.close();if(!supplied)rmSync(dir,{recursive:true,force:true})}
