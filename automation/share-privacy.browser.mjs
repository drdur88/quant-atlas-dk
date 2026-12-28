// Actual local site against synthetic providers; no external request is sent.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {analysisLink} from '../geo-share.mjs'
const server=await servePublic(),browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const view={lat:55.85,lon:12.75,zoom:1,mode:'earth',layer:'#marked',detail:'1111141'}
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),hits=[]
  await context.route('**/*',r=>{
   const url=r.request().url();if(url.startsWith(server.base))return r.continue()
   hits.push(url)
   if(url.startsWith('https://ais.openwaters.io/v1/vessels?'))return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{type:'FeatureCollection',features:[{geometry:{type:'Point',coordinates:[12.75,55.85]},properties:{kind:'vessel',source:'station:synthetic',mmsi:230000101,sog:14,cog:26,position_at:new Date().toISOString()}}]}})
   return r.abort()
  })
  await context.routeWebSocket('**/*',ws=>{hits.push(ws.url());ws.close()})
  const page=await context.newPage();page.setDefaultTimeout(15000)
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.base+'?detail=1111141#marked')
  await page.locator('#earth').waitFor()
  // Existing local source and historical research tools do not call providers.
  for(const [tool,marker] of [['time','#gsReading'],['coverage','[data-cov=area]'],['xai','#gsExplanation']]){
   await page.locator('#geoTools [data-tool='+tool+']').click();await page.locator(marker).waitFor({state:'visible'})
   await page.locator('#geoExit').click()
  }
  await page.goto(server.base+'#marked/kildestatus');await page.locator('#sourceAudit').waitFor({state:'visible'})
  assert.deepEqual(hits,[])
  console.log(`Local research tools ${width}px: zero outbound requests with imagery disabled PASS`)
  for(const malformed of [server.base+'?globe=91,12,1,earth&detail=1111141&tool=traffic&qa=%7B%7D#marked',server.base+'?globe=55.85,12.75,1,earth&detail=1111141&tool=weather&qa=null#marked',server.base+'?globe=55.85,12.75,1,earth&detail=1111141&tool=weather&qa='+encodeURIComponent(JSON.stringify({layer:'wind',lat:91,lon:0}))+'#marked']){
   await page.goto(malformed)
   await page.waitForFunction(()=>document.querySelector('#toast')?.textContent?.includes('Analyselinket er ufuldstændigt'))
   assert.equal(await page.locator('#geoStation').isVisible(),false)
   assert.equal(new URL(page.url()).searchParams.has('tool'),false)
   assert.deepEqual(hits,[])
  }
  console.log(`Malformed analysis links ${width}px: no default traffic/weather requests PASS`)
  await page.goto(analysisLink(server.base,view,'traffic',{kind:'ship',hub:'centre',lat:55.85,lon:12.75}))
  await page.locator('[data-track="s230000101"]').click()
  await page.locator('#geoShare').click()
  const link=await page.locator('#geoSharing input').inputValue(),params=JSON.parse(new URL(link).searchParams.get('qa'))
  assert.equal(new URL(link).searchParams.get('tool'),'traffic');assert.ok(!('track' in params));assert.doesNotMatch(link,/230000101/)
  assert.match(await page.locator('#geoSharing p').innerText(),/Valgte fartøjs-id’er/)
  assert.ok(hits.some(url=>url.includes('ais.openwaters.io')));assert.ok(hits.every(url=>url.startsWith('https://ais.openwaters.io/v1/vessels?')))
  assert.deepEqual(errors,[]);await context.close()
  console.log(`Selected synthetic vessel remains local when sharing (${width}px) PASS`)
 }
}finally{await browser.close();await server.close()}
