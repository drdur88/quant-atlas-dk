// Fixed synthetic snapshots through the real Chromium UI and downloaded CSV.
// No dependence on changing published observation values or external providers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'
import {csv as parse} from './feeds/engine.mjs'
import {sites} from '../coverage-model.mjs'

const snapshotAt=Date.UTC(2026,11,28,22,35),viewAt=snapshotAt+7*3600000,quarter=900000
const publishedStart=Date.UTC(2026,11,28,22,45)
const frame=at=>({at,rows:Object.fromEntries(sites.map(s=>[s.id,[[3,12,at],[2,20,at]]]))})
const previous=frame(snapshotAt-3*3600000),latest=frame(snapshotAt)
latest.rows.suez=[[0,null,snapshotAt],[2,20,snapshotAt]]
latest.rows.shanghai=[[3,12,snapshotAt],null]
const coverage={version:1,frames:[previous,latest]}
const complete=Array.from({length:96},(_,i)=>[publishedStart+i*quarter,i===29?0:i===30?-2.5:i])
const peer=complete.filter((_,i)=>i!==30)
const grid=[[snapshotAt-65*60000,0],[snapshotAt-50*60000,2],[snapshotAt-20*60000,4]]
const item=(id,name,unit,points)=>({id,name,source:'Synthetic test fixture',unit,intervalMs:quarter,points,url:'https://example.invalid/'})
const group=items=>({success:snapshotAt,attempted:snapshotAt,items})
const oilDay=Date.UTC(2026,10,27),oilSuccess=Date.UTC(2026,11,9,12,14)
const energy={now:snapshotAt,groups:{
 energyPower:group([item('DK1','Vestdanmark','DKK/MWh',complete),item('DK2','Østdanmark','DKK/MWh',peer)]),
 energyGrid:group([item('wind','Vind','MW',grid)])
},world:Object.fromEntries(['news','gas','euGas','passages','volumes'].map(k=>[k,group([])]))}
energy.world.oil={success:oilSuccess,attempted:snapshotAt,items:[{id:'oil-fixture',name:'Olie · USA',country:'USA',unit:'Mio. tønder',date:oilDay,value:0,previous:10,cached:true}]}

const base=process.env.ATLAS_URL,server=base?null:await servePublic(),url=base||server.base
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width>500?900:844},reducedMotion:'reduce',isMobile:width<500,hasTouch:width<500,acceptDownloads:true})
  try{
   await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
   await context.route('**/energy.json',r=>r.fulfill({json:energy}))
   await context.route('**/history/coverage.json',r=>r.fulfill({json:coverage}))
   await context.routeWebSocket('**/*',ws=>ws.close())
   const page=await context.newPage();page.setDefaultTimeout(15000)
   await page.clock.setFixedTime(new Date(viewAt))
   const errors=[];page.on('pageerror',e=>errors.push(e.message))
   const download=async button=>{
    const pending=page.waitForEvent('download');await button.click();const d=await pending
    const rows=parse(readFileSync(await d.path(),'utf8'),';');await d.delete()
    return rows.slice(1).map(r=>Object.fromEntries(rows[0].map((k,i)=>[k,r[i]])))
   }
   await page.goto(url+'?tool=coverage#marked')
   const area=page.locator('[data-cov=area]'),measures=page.locator('[data-cov=measures]')
   await area.waitFor();await area.selectOption('suez')
   assert.match(await measures.innerText(),/0 friske positioner modtaget · trafikniveau ukendt/)
   assert.match(await measures.innerText(),/-3 modtagne positioner siden sidst/)
   assert.match(await page.locator('[data-cov=freshness]').innerText(),/420 min.*over 6 timer/)
   await area.selectOption('shanghai')
   assert.match(await measures.innerText(),/Ingen måling.*Ingen valideret stikprøve/s)
   assert.doesNotMatch(await measures.locator('div').last().innerText(),/siden sidst/)
   await page.locator('[data-cov=archive] summary').click()
   const coverageCsv=await download(page.locator('[data-cov=exportAll]'))
   assert.ok(coverageCsv.some(r=>r.antal_modtagne_friske_positioner==='0'))
   assert.ok(coverageCsv.some(r=>r.antal_modtagne_friske_positioner===''&&r.fortolkning.includes('ikke nødvendigvis manglende HTTP-svar')))
   await page.goto(url+'#energi/lagre/oil')
   const storage=page.locator('#enStorageStatus')
   await storage.filter({hasText:'gav ikke et valideret nyt udtræk'}).waitFor()
   assert.match(await storage.innerText(),/Seneste vellykkede gruppehentning/)
   assert.match(await page.locator('#enLower').innerText(),/27\. nov\..*Tidligere gemt/s)
   await page.goto(url+'#energi/el/wind/1')
   const plotted=page.locator('#enCoverage')
   await plotted.filter({hasText:'3 af 4 intervaller'}).waitFor()
   assert.match(await plotted.innerText(),/1 mangler \(ikke udfyldt\)/)
   assert.match(await page.locator('#enLower').innerText(),/68 af 96 forventede intervalstarter i de næste 24 timer · 28 uden gemt pris/)
   assert.match(await page.locator('#enLower').innerText(),/Laveste af tilgængelige priser/)
   await page.goto(url+'#energi/el/DK1/1/DK2')
   await plotted.filter({hasText:'offentliggjorte leveringspriser'}).waitFor()
   const energyCsv=await download(page.locator('#enCSV'))
   const zero=energyCsv.find(r=>r.DK1==='0'&&r.DK2==='0'&&r.tidsstatus==='kommende_levering')
   const unmatched=energyCsv.find(r=>r.DK1==='-2,5')
   assert.ok(zero);assert.ok(unmatched)
   assert.equal(unmatched.DK2,'')
   assert.equal(unmatched.sammenligningsstatus,'ingen_observation_paa_samme_tid')
   assert.equal(unmatched.punkt_type,'offentliggjort_leveringspris')
   assert.equal(unmatched.dataudtraek_utc,new Date(snapshotAt).toISOString())
   assert.equal(unmatched.visning_utc,new Date(viewAt).toISOString())
   assert.deepEqual(errors,[])
   console.log('Saved freshness: overdue coverage, zero vs missing, retained storage, interval gaps and CSV at '+width+'px PASS')
  }finally{await context.close()}
 }
}finally{if(browser)await browser.close();if(server)await server.close()}
