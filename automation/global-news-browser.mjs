import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const world=Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../world.json',import.meta.url)))).filter(([key])=>!key.startsWith('globalNews_')))
const now=Date.now(),a={title:'Prueba fixture',url:'https://es.globalvoices.org/fixture/',time:now-1000,timeKind:'published',author:'Teszt',sourceId:'gv_es',lang:'es',regions:['Amerika'],regionBasis:'publisher-category'}
const data={...world,globalNews_gv_es:{attempted:now-10000,success:now-9000,items:[a]},globalNews_gv_ar:{attempted:now-10000,success:now-9000,items:[{...a,title:'اختبار',url:'https://ar.globalvoices.org/fixture/',sourceId:'gv_ar',lang:'ar',regions:['Uklassificeret'],regionBasis:'unknown'}]},globalNews_gv_bn:{attempted:now-10000,success:now-9000,items:[{...a,title:'বাংলা সংবাদ',url:'https://bn.globalvoices.org/fixture/',sourceId:'gv_bn',lang:'bn',regions:['Asien'],regionBasis:'publisher-category'}]},globalNews_gv_ja:{attempted:now-10000,success:null,items:[]}}
try {
 for(const [width,mock] of [[1440,true],[390,false],[320,false]]){
  const ctx=await browser.newContext({viewport:{width,height:900}})
  await ctx.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
  await ctx.route('**/world.json',r=>r.fulfill({json:data}))
  if(mock)await ctx.addInitScript(()=>{globalThis.translationCalls=0;Object.defineProperty(globalThis,'Translator',{configurable:true,value:{create:async()=>{globalThis.translationCalls++;return {translate:async()=> 'Testoversættelse fra mock',destroy(){}}}}})})
  else await ctx.addInitScript(()=>Object.defineProperty(globalThis,'Translator',{configurable:true,value:undefined}))
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'#marked/nyheder')
  await page.locator('#globalNewsList article').first().waitFor()
  assert.ok(await page.locator('#globalNewsLang').evaluate(el=>{
   const style=getComputedStyle(el),parts=s=>s.match(/[\d.]+/g).slice(0,3).map(Number)
   const lum=c=>parts(c).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
   const a=lum(style.color),b=lum(style.backgroundColor)
   return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5
  }),'News filter text must have adequate contrast')
  assert.match(await page.locator('#globalNewsSummary').textContent(),/Seneste validerede hentning/)
  assert.equal(await page.locator('#globalNewsList article').count(),3)
  assert.ok(await page.locator('#globalNews').evaluate(n=>n.getBoundingClientRect().right<=innerWidth+1))
  assert.equal(await page.locator('#globalNewsList .global-news-title[lang="ar"]').getAttribute('dir'),'auto')
  await page.locator('#globalNewsLang').selectOption('bn')
  assert.equal(await page.locator('#globalNewsList article').count(),1)
  assert.equal(await page.locator('#globalNewsList .global-news-title').textContent(),'বাংলা সংবাদ')
  await page.locator('#globalNewsLang').selectOption('es')
  assert.equal(await page.locator('#globalNewsList article').count(),1)
  await page.locator('#globalNewsRegion').selectOption('Asien')
  assert.equal(await page.locator('#globalNewsList article').count(),0)
  await page.locator('#globalNewsReset').click()
  await page.locator('#globalNewsQuery').fill('Prueba')
  assert.equal(await page.locator('#globalNewsList article').count(),1)
  const card=page.locator('#globalNewsList article').first()
  assert.equal(await card.locator('.global-news-title').textContent(),a.title)
  assert.equal(await card.locator('.global-news-title').getAttribute('href'),a.url)
  assert.match(await card.textContent(),/CC BY 3.0/)
  if(mock)assert.equal(await page.evaluate(()=>globalThis.translationCalls),0)
  await card.getByRole('button',{name:'Oversæt overskrift'}).click()
  if(mock){await card.getByText('Maskinoversættelse via QuantAtlas’ browserfunktion (ikke verificeret): Testoversættelse fra mock').waitFor();assert.equal(await page.evaluate(()=>globalThis.translationCalls),1)}
  else{await card.getByText(/Ingen maskinoversættelse/).waitFor();assert.equal(await card.getByRole('link',{name:'Åbn originalen'}).getAttribute('href'),a.url)}
  assert.equal(await card.locator('.global-news-title').textContent(),a.title)
  await page.locator('#globalNews details summary').click()
  assert.match(await page.locator('#globalNewsStatus').textContent(),/Global Voices · 日本語Ingen validerede overskrifter/)
  await page.goto(base+'#marked')
  await page.locator('#globalNews').waitFor({state:'hidden'})
  assert.deepEqual(errors,[])
  console.log('Multilingual news filters, source status, original+translation/fallback, responsive '+width+'px PASS')
  await ctx.close()
 }
}finally{await browser.close()}
