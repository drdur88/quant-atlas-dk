import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {countryNews,countryNewsGroups} from '../country-news.mjs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const world=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 for(const [width,height] of (process.env.ATLAS_SHORT_ONLY?[[320,568]]:[[1440,900],[390,844],[320,568]])){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<551})
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await context.routeWebSocket('**/*',ws=>ws.close())
  await context.addInitScript(()=>{globalThis.translationCalls=0;Object.defineProperty(globalThis,'Translator',{configurable:true,value:{create:async()=>{globalThis.translationCalls++;return {translate:async()=> 'Synthetic translation fixture',destroy(){}}}}})})
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  async function country(name,code,expanded=false){
   await page.goto(base+'#marked');await page.locator('#earth').waitFor()
   if(expanded){await page.locator('#expandEarth').click();await page.locator('#pointSearch').click()}else await page.locator('#openPlaces').click()
   await page.locator('#placesSearch').fill(name);await page.locator('#placesSearch').press('Enter')
   await page.locator('#globeCountry .gc-title').waitFor()
   const expected=countryNews(world,code),tab=page.locator('[data-gc-tab=nyt]')
   await page.waitForFunction(n=>document.querySelector('[data-gc-tab=nyt] span')?.textContent===String(n),expected.stories.length)
   await tab.focus();await tab.press('Enter');assert.equal(await tab.getAttribute('aria-pressed'),'true')
   const groups=countryNewsGroups(expected.stories)
   assert.equal(await page.locator('#gcBody .gc-news-card').count(),groups.reduce((n,g)=>n+g.items.length,0))
   assert.match(await page.locator('#gcBody').textContent(),/fastslår ikke hændelsens sted/)
   assert.ok(await page.locator('#gcBody').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Country news must not overflow horizontally')
   assert.ok(await page.locator('#globeCountry').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1}))
   assert.equal(await page.locator('#detailScale').evaluate(el=>getComputedStyle(el).visibility),'hidden')
   if(expanded&&width<551)assert.ok(await page.locator('#globeCountry').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('#globeActions').getBoundingClientRect().top+1),'Country panel must clear the mobile action row')
   return expected
  }
  async function revealCard(card){
   const section=card.locator('xpath=ancestor::details[1]')
   if(await section.count()&&!(await section.evaluate(el=>el.open)))await section.locator('summary').click()
   await card.waitFor()
  }
  // Use actual saved Japanese MOF originals. Their association is the
  // publisher's country, not inferred from language, title or event location.
  const jp=await country('Japan','JP',width===320)
  const card=page.locator('#gcBody .gc-news-card').filter({hasText:'財務省 · 日本語'}).first(),title=card.locator('.gc-item b')
  await revealCard(card)
  const original=await title.textContent(),expected=jp.stories.find(a=>a.title===original)
  assert.ok(expected?.publisherMatch&&expected.sourceId==='mof_ja')
  assert.match(await card.locator('.gc-news-basis').textContent(),/Udgiverens land: Japan/)
  if(!expected.matchName)assert.doesNotMatch(await card.locator('.gc-news-basis').textContent(),/Navn i overskriften/)
  assert.equal(await title.getAttribute('lang'),'ja');assert.equal(await title.getAttribute('dir'),'auto')
  assert.match(await card.textContent(),/財務省 · 日本語/);assert.match(await card.textContent(),/Kildedato/)
  assert.match(await card.textContent(),/財務省 · Japans finansministerium/)
  assert.equal(await card.getByRole('link',{name:'PDL 1.0 (med undtagelser)'}).getAttribute('href'),'https://www.digital.go.jp/resources/open_data/public_data_license_v1.0')
  assert.equal(await card.getByRole('link',{name:'Brugsvilkår'}).getAttribute('href'),expected.rights)
  assert.equal(await card.locator('.gc-item').getAttribute('href'),expected.url)
  if(process.env.ATLAS_SCREENSHOTS){await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/country-news-'+width+'.png'});await card.locator('[data-gc-news]').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/country-news-card-'+width+'.png'})}
  await page.locator('[data-gc-close]').click();assert.equal(await page.locator('#detailScale').evaluate(el=>getComputedStyle(el).visibility),'visible')
  await country('Japan','JP',width===320)
  // The keyboard link leads to the existing news filter, not an external
  // request, a translation attempt, a private location or URL query state.
  await revealCard(card)
  const link=card.locator('[data-gc-news]');await link.focus();await link.press('Enter')
  await page.waitForFunction(title=>document.querySelector('#globalNewsQuery')?.value===title,original)
  assert.equal(new URL(page.url()).hash,'#marked/nyheder');assert.equal(new URL(page.url()).search,'')
  assert.equal(await page.locator('#globalNewsLang').inputValue(),'ja')
  assert.equal(await page.locator('#globalNewsPublisher').inputValue(),'Japans finansministerium')
  const exact=page.locator('#globalNewsList .global-news-title').filter({hasText:original})
  await exact.first().waitFor();assert.equal(await exact.first().getAttribute('href'),expected.url)
  await page.waitForFunction(url=>document.activeElement?.href===url,expected.url)
  assert.equal(await page.evaluate(()=>globalThis.translationCalls),0)
  assert.ok(await page.locator('#globalNewsList article').filter({hasText:original}).getByRole('button',{name:'Oversæt overskrift'}).first().isVisible())
  if(width===320){
   await country('Japan','JP',false)
   const bounds=await page.locator('#globeCountry').evaluate(el=>({bottom:el.getBoundingClientRect().bottom,dock:document.querySelector('header nav').getBoundingClientRect().top}))
   console.log('320px embedded inspector '+JSON.stringify(bounds))
   assert.ok(bounds.bottom<=bounds.dock+1,'Embedded country inspector should clear the short-screen navigation')
   if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/country-news-embedded-320.png'})
   const titleBounds=await page.locator('#gcBody .gc-news-card .gc-item b').first().evaluate(el=>({titleTop:el.getBoundingClientRect().top,bodyBottom:document.querySelector('#gcBody').getBoundingClientRect().bottom,panelHeight:document.querySelector('#globeCountry').getBoundingClientRect().height,cap:getComputedStyle(document.querySelector('#globeCountry')).maxHeight}))
   console.log('320px embedded title '+JSON.stringify(titleBounds))
   if(!await page.locator('[data-gc-news-lang]').isVisible())assert.ok(titleBounds.titleTop<titleBounds.bodyBottom,'The first original headline should begin within the compact single-language Nyt panel')
   else {await revealCard(card);await card.locator('.gc-item b').scrollIntoViewIfNeeded()}
  }
  if(width===1440){
   const cn=await country('Kina','CN'),es=page.locator('#gcBody .gc-news-card').filter({hasText:'Global Voices · Español'}).first()
   if(await page.locator('[data-gc-news-lang]').isVisible())await page.locator('[data-gc-news-lang]').selectOption('es')
   await revealCard(es)
   assert.ok(cn.stories.some(s=>s.matchName&&s.lang==='es'))
   assert.match(await es.locator('.gc-news-basis').textContent(),/Navn i overskriften: China/)
   assert.doesNotMatch(await es.locator('.gc-news-basis').textContent(),/Udgiverens land/)
   assert.match(await es.textContent(),/CC BY 3.0/);assert.match(await es.textContent(),/Global Voices/)
   const us=await country('USA','US'),other=us.stories.find(s=>s.matchName&&s.publisherCountry&&s.publisherCountry!=='US')
   if(other){const row=page.locator('#gcBody .gc-news-card').filter({hasText:other.title}).first();if(await row.count())assert.match(await row.locator('.gc-news-basis').textContent(),/Navn i overskriften:.*Udgiverens land:/)}
   const dk=await country('Danmark','DK');if(!dk.stories.length)assert.match(await page.locator('#gcBody').textContent(),/Ingen navnematch.*ikke, at der ingen hændelser er/)
  }
  if(width===390){
   const au=await country('Australien','AU'),rba=page.locator('#gcBody .gc-news-card').filter({hasText:'Reserve Bank of Australia'}).first();assert.ok(au.stories.some(s=>s.publisherMatch));await revealCard(rba)
   assert.match(await rba.textContent(),/Source: Reserve Bank of Australia 2026/);assert.match(await rba.locator('.gc-news-basis').textContent(),/Udgiverens land: Australien/)
   const nz=await country('New Zealand','NZ'),nzCard=page.locator('#gcBody .gc-news-card').filter({hasText:'NZ Beehive'}).first();assert.ok(nz.stories.some(s=>s.publisherMatch));await revealCard(nzCard);assert.match(await nzCard.locator('.gc-news-basis').textContent(),/Udgiverens land: New Zealand/)
   assert.match(await nzCard.locator('[data-gc-news]').textContent(),/original/)
   const nzTitle=await nzCard.locator('.gc-item b').textContent();await nzCard.locator('[data-gc-news]').click()
   await page.waitForFunction(title=>document.querySelector('#globalNewsQuery')?.value===title,nzTitle)
   assert.equal(await page.locator('#globalNewsList article').filter({hasText:nzTitle}).getByRole('button',{name:'Oversæt overskrift'}).count(),0)
   const za=await country('Sydafrika','ZA');assert.ok(za.stories.some(s=>s.publisherMatch));assert.match(await page.locator('#gcBody').textContent(),/Udgiverens land: Sydafrika/)
  }
  assert.deepEqual(errors,[])
  console.log('Country news literal/publisher distinction, original rights and filtered translation link: '+width+'px PASS (Japan '+jp.stories.length+' accepted)')
  await context.close()
 }
}finally{await browser.close()}
