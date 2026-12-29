import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {countryNews,countryNewsGroups,COUNTRY_NEWS_GROUP_CAP} from '../country-news.mjs'
import {globalNewsSources,collectionKey} from '../global-news-sources.mjs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const saved=JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))
const fixture={...saved},now=Date.now()
for(const s of globalNewsSources)fixture[collectionKey(s)]={attempted:now-60000,success:0,items:[]}
function feed(id,titles,path,extra={}){
 const s=globalNewsSources.find(s=>s.id===id)
 fixture[collectionKey(s)]={attempted:now-60000,success:now-60000,items:titles.map((title,i)=>({
  sourceId:id,lang:s.lang,title,url:'https://'+s.host+path(i),time:now-120000-i*1000,timeKind:s.publishedAsSourceDate?'source-date':'published',
  author:s.authorRequired?'Synthetic test author':'',regions:['Uklassificeret'],regionBasis:'unknown'
 })),...extra}
}
feed('gv_en',Array.from({length:13},(_,i)=>'Japan fixture '+i),i=>'/2026/12/28/fixture-english-'+i)
feed('gv_es',['Japón fixture A','Japón fixture B','Japón fixture C'],i=>'/2026/12/28/fixture-es-'+i)
feed('council_da',['Japan council fixture A','Japan council fixture B'],i=>'/da/press/fixture-council-'+i)
feed('mof_ja',Array.from({length:20},(_,i)=>'財務省 fixture '+i),i=>'/jgbs/auction/calendar/yotei/fixture-'+i+'.htm',{attempted:now-1000,success:now-60000})
// Once the reviewed municipal registry is integrated, exercise its three
// language editions without requesting any live content. The UI-only branch
// has no Helsinki feeds yet, so the pure municipality unit test covers that stage.
const helsinki=['helsinki_fi','helsinki_sv','helsinki_en']
const hasHelsinki=helsinki.every(id=>globalNewsSources.some(s=>s.id===id))
if(hasHelsinki){
 for(const [id,prefix] of [['helsinki_fi','/fi/uutiset/'],['helsinki_sv','/sv/nyheter/'],['helsinki_en','/en/news/']])feed(id,['Municipal fixture '+id],i=>prefix+'test-fixture-'+i)
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  let attemptedExternal=0
  await context.route('**/*',r=>{
   const url=r.request().url()
   if(!url.startsWith(base)){attemptedExternal++;return r.abort()}
   if(new URL(url).pathname.endsWith('/world.json'))return r.fulfill({contentType:'application/json',body:JSON.stringify(fixture)})
   return r.continue()
  })
  await context.routeWebSocket('**/*',ws=>ws.close())
  await context.addInitScript(()=>{globalThis.translationCalls=0;Object.defineProperty(globalThis,'Translator',{configurable:true,value:{create:async()=>{globalThis.translationCalls++;throw Error('must not translate on viewing')}}})})
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'#marked')
  async function country(name,code){
   await page.locator('#openPlaces').click();await page.locator('#placesSearch').fill(name);await page.locator('#placesSearch').press('Enter')
   await page.locator('#globeCountry .gc-title').waitFor()
   const expected=countryNews(fixture,code),tab=page.locator('[data-gc-tab=nyt]')
   await page.waitForFunction(n=>document.querySelector('[data-gc-tab=nyt] span')?.textContent===String(n),expected.stories.length)
   await tab.focus();await tab.press('Enter')
   return expected
  }
  const jp=await country('Japan','JP'),groups=countryNewsGroups(jp.stories),nameGroup=groups.find(g=>g.kind==='name'),officialGroup=groups.find(g=>g.kind==='official')
  assert.equal(nameGroup.total,18);assert.equal(nameGroup.publishers,2);assert.equal(nameGroup.editions,3);assert.equal(officialGroup.total,20)
  const named=page.locator('[data-gc-news-group=name]'),official=page.locator('[data-gc-news-group=official]'),filter=page.locator('[data-gc-news-lang]')
  assert.equal(await named.evaluate(el=>el.open),true);assert.equal(await official.evaluate(el=>el.open),false)
  assert.equal(await named.locator('.gc-news-card').count(),4);assert.equal(await official.locator('.gc-news-card').count(),4)
  assert.match(await named.locator('summary').textContent(),/4\/18 · 2 udgivere · 3 udgaver/)
  assert.match(await named.locator('.gc-news-card').nth(1).textContent(),/EU-Rådet/)
  const before=await page.locator('#zoomValue').textContent()
  await filter.selectOption('es');assert.equal(await page.locator('[data-gc-news-group=official]').count(),0)
  assert.deepEqual(await page.locator('.gc-news-card b[lang]').evaluateAll(nodes=>nodes.map(n=>n.lang)),['es','es','es'])
  assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-gc-news-lang')),true)
  await filter.selectOption('')
  // More is a local expansion in bounded steps; no duplicate cards or
  // automatically initiated translation.
  const more=named.locator('[data-gc-news-more]')
  await more.focus();await more.press('Enter');assert.equal(await named.locator('.gc-news-card').count(),8)
  assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('gc-item')),true)
  await more.focus();await more.press('Enter');assert.equal(await named.locator('.gc-news-card').count(),COUNTRY_NEWS_GROUP_CAP)
  assert.equal(await more.isVisible(),false);assert.equal(await named.getByRole('link',{name:/Se flere i Verdensnyheder/}).count(),1)
  assert.equal(new Set(await named.locator('.gc-news-card .gc-item').evaluateAll(nodes=>nodes.map(n=>n.href))).size,COUNTRY_NEWS_GROUP_CAP)
  await named.locator('summary').focus();await named.locator('summary').press('Enter')
  await official.locator('summary').focus();await official.locator('summary').press('Enter')
  assert.equal(await official.evaluate(el=>el.open),true)
  assert.match(await official.locator('.gc-news-card').first().textContent(),/Senest gemt · nyere forsøg uden validerede overskrifter/)
  assert.match(await official.locator('.gc-news-card').first().textContent(),/PDL 1.0/)
  const sourceJump=page.locator('[data-gc-source-jump]')
  await sourceJump.focus();await sourceJump.press('Enter')
  const sources=page.locator('.gc-news-sources')
  assert.equal(await sources.evaluate(el=>el.open),true)
  assert.equal(await page.evaluate(()=>document.activeElement?.matches('.gc-news-sources>summary')),true)
  const sourceRow=sources.locator('.gc-news-source').filter({hasText:'財務省'}).first()
  assert.match(await sourceRow.textContent(),/Udgiverens land: Japan/)
  assert.match(await sourceRow.textContent(),/20 aktuelle i kilden/)
  assert.match(await sourceRow.textContent(),/Seneste validerede hentning:.*Seneste forsøg:/s)
  assert.match(await sourceRow.textContent(),/Brugsvilkår/)
  assert.equal(await page.locator('#zoomValue').textContent(),before)
  assert.equal(await page.locator('#gcBody').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
  assert.equal(await page.locator('#gcTitle').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),true,'Country heading must remain unobscured')
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/country-source-status-'+width+'.png'})
  await page.locator('[data-gc-close]').click()
  const nz=await country('New Zealand','NZ')
  assert.equal(nz.stories.length,0);assert.equal(await page.locator('.gc-news-card').count(),0)
  assert.match(await page.locator('#gcBody').textContent(),/Det viser ikke, at der ingen hændelser er/)
  await page.locator('[data-gc-source-jump]').focus();await page.locator('[data-gc-source-jump]').press('Enter')
  const emptySource=page.locator('.gc-news-source').filter({hasText:'NZ Beehive'}).first()
  assert.match(await emptySource.textContent(),/Ingen validerede overskrifter · 0 aktuelle i kilden/)
  assert.match(await emptySource.textContent(),/Seneste validerede hentning: Ikke endnu/)
  if(hasHelsinki){
   await page.locator('[data-gc-close]').click()
   const fi=await country('Finland','FI'),local=page.locator('[data-gc-news-group=local]')
   const g=countryNewsGroups(fi.stories).find(g=>g.kind==='local')
   assert.equal(g.total,3);assert.equal(g.publishers,1);assert.equal(g.editions,3)
   assert.match(await local.locator('summary').textContent(),/3\/3 · 1 udgiver · 3 udgaver/)
   assert.ok(await local.locator('.gc-news-card').count()===3)
   const municipal=local.locator('.gc-news-card').first()
   assert.match(await municipal.locator('.gc-news-basis').textContent(),/Udgiverens land: Finland · Udgiverens lokalitet: Helsinki/)
   assert.doesNotMatch(await municipal.locator('.gc-news-basis').textContent(),/dækningsområde/)
   assert.match(await municipal.locator('[data-gc-news]').textContent(),/original/)
   assert.equal(await municipal.locator('[data-gc-translate]').count(),0)
   await page.locator('[data-gc-news-lang]').selectOption('fi')
   assert.deepEqual(await local.locator('b[lang]').evaluateAll(nodes=>nodes.map(n=>n.lang)),['fi'])
   await page.locator('[data-gc-source-jump]').focus();await page.locator('[data-gc-source-jump]').press('Enter')
   assert.match(await page.locator('.gc-news-sources>summary').textContent(),/3\/3 udgaver med overskrifter · 1 udgiver/)
   assert.equal(await page.locator('.gc-news-source').filter({hasText:'Helsinki'}).count(),3)
  }
  assert.equal(await page.evaluate(()=>globalThis.translationCalls),0)
  // Ordinary search starts with the selected city. Context links switch
  // layers in place, keeping the scoped source and original article intact.
  if(hasHelsinki){
   await page.locator('[data-gc-close]').click()
   // A city search zooms to 12×. Use the local vector basemap so the
   // existing zero-request assertion also covers this new news journey.
   await page.locator('#viewModes [data-view=atlas]').click()
   await page.locator('#openPlaces').click()
   await page.locator('#placesSearch').fill('Helsinki')
   await page.locator('#placesSearch').press('Enter')
   await page.locator('#gcTitle').filter({hasText:'Helsinki'}).waitFor()
   assert.equal(await page.locator('[data-gc-tab=overblik]').getAttribute('aria-pressed'),'true')
   await page.locator('#gcBody .gc-layers summary').first().press('Enter')
   await page.locator('[data-gc-layer=nyhedskort]').press('Enter')
   await page.waitForURL('**/#marked/nyhedskort')
   const city=page.locator('[data-gc-scope=city]')
   await city.waitFor()
   assert.equal(await city.getAttribute('aria-pressed'),'true')
   assert.equal(await page.locator('[data-gc-tab=nyt] span').textContent(),'3')
   assert.equal(await page.locator('#gcBody [data-gc-translate]').count(),0)
   assert.match(await page.locator('#gcBody .gc-news-card').first().textContent(),/Sidst hentet/)
   await page.locator('[data-gc-close]').click()
  }else await page.locator('[data-gc-close]').click()
  // Verify a permitted explicit click, including safe plain text rendering
  // and a failure path. Neither call uses a browser model or a network.
  await country('Japan','JP')
  const article=page.locator('[data-gc-news-group=name] .gc-news-card').filter({hasText:'Japan fixture'}).first()
  const original=await article.locator('.gc-item b').textContent()
  // Follow the validated article URL in an isolated tab. Only that exact
  // fixture is fulfilled locally, with all other external traffic blocked.
  const source=jp.stories.find(s=>s.title===original)
  assert.ok(source&&source.sourceId==='gv_en')
  const link=article.locator('.gc-item')
  assert.equal(await link.getAttribute('href'),source.url)
  assert.equal(await link.getAttribute('rel'),'noopener noreferrer')
  await context.route(source.url,r=>r.fulfill({contentType:'text/plain',body:'Local article fixture'}),{times:1})
  const popup=context.waitForEvent('page')
  await link.press('Enter')
  const opened=await popup
  await opened.waitForURL(source.url)
  assert.match(await opened.locator('body').textContent(),/Local article fixture/)
  assert.equal(await opened.evaluate(()=>window.opener),null)
  await opened.close()
  const translate=article.locator('[data-gc-translate]')
  await translate.press('Enter')
  await article.locator('.gc-translation').filter({hasText:'ikke tilgængelig'}).waitFor()
  assert.equal(await page.evaluate(()=>globalThis.translationCalls),1)
  await page.evaluate(()=>{globalThis.Translator.create=async({sourceLanguage,targetLanguage})=>{
   globalThis.translationCalls++
   return {translate:async text=>'<b>'+sourceLanguage+' → '+targetLanguage+'</b> '+text,destroy(){}}
  }})
  await translate.press('Enter')
  await article.locator('.gc-translation').filter({hasText:'ikke verificeret'}).waitFor()
  assert.match(await article.locator('.gc-translation').textContent(),/<b>en → da<\/b>/)
  assert.equal(await article.locator('.gc-translation b').count(),0)
  assert.equal(await article.locator('.gc-item b').textContent(),original)
  assert.equal(await page.evaluate(()=>globalThis.translationCalls),2)
  await page.locator('[data-gc-tab=analyse]').press('Enter')
  assert.equal(await page.locator('#gcBody [href="#radar/sammenlign/33/27"]').count(),1)
  assert.equal(await page.locator('#gcBody [href="#lab"]').count(),1)
  assert.equal(attemptedExternal,0)
  assert.deepEqual(errors,[])
  console.log(width+'px country news source groups, exact counts, language filter, bounded expansion, cached/empty status, rights and unchanged camera PASS')
  await context.close()
 }
}finally{await browser.close()}
