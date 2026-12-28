// Automated synthetic journeys against the checked-out public site. No real
// users, telemetry, remote providers, cookies or credentials are collected.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {execFileSync} from 'node:child_process'
import {readFile,lstat} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT=fileURLToPath(new URL('../../',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'}
export const scenarioIds=['first-visit','find-place','details','share','keyboard','mobile','guide']

// Only the same public asset classes served on Pages. The server binds to
// loopback and has no access to untracked files or controller credentials.
export async function servePublic(root=ROOT){
 root=resolve(root)
 const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean)
 const allow=new Set(tracked.filter(p=>!p.startsWith('.')&&Object.hasOwn(types,extname(p).toLowerCase())&&(!p.includes('/')||/^(?:history|arena)\//.test(p))))
 const server=createServer(async(req,res)=>{
  const missing=()=>{res.writeHead(404);res.end('Not found')}
  if(req.method!=='GET')return missing()
  let path
  try{const u=new URL(req.url,'http://127.0.0.1');if(!u.pathname.startsWith('/quant-atlas-dk/'))return missing();path=decodeURIComponent(u.pathname.slice('/quant-atlas-dk/'.length))||'index.html'}catch{return missing()}
  if(!allow.has(path))return missing()
  try{
   const file=resolve(root,path)
   let current=root
   for(const segment of path.split('/')){
    current=resolve(current,segment)
    if((await lstat(current)).isSymbolicLink())return missing()
   }
   if(!(await lstat(file)).isFile())return missing()
   const body=await readFile(file)
   res.writeHead(200,{'Content-Type':types[extname(path).toLowerCase()],'X-Content-Type-Options':'nosniff'})
   res.end(body)
  }catch{return missing()}
 })
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)})
 return {base:'http://127.0.0.1:'+server.address().port+'/quant-atlas-dk/',close:()=>new Promise(ok=>server.close(ok))}
}

// Store only the planned check label and pass/fail, never raw page errors or
// DOM snapshots. A failed check blocks later checks in that isolated journey.
export async function executeScenario(id,checks){
 const observed=[]
 for(const [label,action] of checks){
  try{await action();observed.push({label,passed:true})}
  catch{observed.push({label,passed:false});break}
 }
 return {id,status:observed.length===checks.length&&observed.every(c=>c.passed)?'pass':'fail',configuredChecks:checks.length,checks:observed}
}
const visible=async l=>{await l.waitFor({state:'visible'});assert.equal(await l.isVisible(),true)}
const expect=async(p,x)=>assert.equal(await p,x)
const ready=page=>visible(page.locator('#earth'))
const detail=page=>page.locator('#detailPanel')
const openDetail=async page=>{await page.locator('#detailToggle').click();await visible(detail(page))}
const options=page=>detail(page).locator('[data-detail]')
const bounds=async l=>assert.equal(await l.evaluate(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1}),true)
const checkNames=async page=>{
 const panel=detail(page)
 assert.equal(await panel.locator('[data-detail][aria-label]').count(),7)
 await visible(panel.getByRole('button',{name:'Luk detaljepanel'}))
 assert.ok(await page.locator('#earth').getAttribute('aria-label'))
 assert.equal(await page.locator('#earth').getAttribute('tabindex'),'0')
}
const fresh=async(browser,base,width=1440,mobile=false)=>{
 const context=await browser.newContext({viewport:{width,height:width>500?900:844},reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
 // All requests except this exact loopback origin/path are blocked; no remote
 // tiles, analytics or live provider calls. WebSockets can be closed directly.
 let externalRequests=0,pageErrors=0
 const local=new URL(base)
 await context.route('**/*',route=>{
  let url;try{url=new URL(route.request().url())}catch{}
  if(url?.origin===local.origin&&url.pathname.startsWith(local.pathname))return route.continue()
  externalRequests++;return route.abort()
 })
 await context.routeWebSocket('**/*',ws=>{externalRequests++;ws.close()})
 const page=await context.newPage();page.setDefaultTimeout(5000)
 page.on('pageerror',()=>pageErrors++)
 return {context,page,metrics:()=>({externalRequestsBlocked:externalRequests,pageErrors})}
}
const homepage=(page,base)=>page.goto(base,{waitUntil:'domcontentloaded'})
const scenarios=[
 {id:'first-visit',checks:(p,b)=>[
  ['Open site from a fresh context without a deep link',async()=>{await homepage(p,b);await ready(p)}],
  ['Globe starts alongside a visible place-search control',async()=>{await visible(p.locator('#openPlaces'));await bounds(p.locator('#earth'))}],
  ['Earth mode is selected initially',async()=>expect(p.locator('#viewModes [data-view=earth]').getAttribute('aria-pressed'),'true')],
  ['Detail control opens with default auto preset',async()=>{await openDetail(p);await expect(detail(p).locator('[data-preset=auto]').getAttribute('aria-pressed'),'true')}]
 ]},
 {id:'find-place',checks:(p,b)=>[
  ['Open globe',async()=>{await homepage(p,b);await ready(p)}],
  ['Search for the public place Denmark',async()=>{await p.locator('#openPlaces').click();await p.locator('#placesSearch').fill('Danmark');await p.locator('#placesSearch').press('Enter')}],
  ['Country profile identifies Denmark',async()=>visible(p.locator('#globeCountry .gc-title').filter({hasText:'Danmark'}))],
  ['Use map Home to reset zoom',async()=>{await p.locator('[data-gc-close]').click();await p.locator('#earth').press('Home');await p.waitForFunction(()=>document.querySelector('#zoomValue')?.textContent==='1×')}]
 ]},
 {id:'details',checks:(p,b)=>[
  ['Open detail panel',async()=>{await homepage(p,b);await ready(p);await openDetail(p);await expect(options(p).count(),7)}],
  ['Analysis preset increases labels',async()=>{await detail(p).locator('[data-preset=research]').click();await expect(detail(p).locator('[data-detail=labels]').inputValue(),'high')}],
  ['Turning off markers changes visible count only',async()=>{await detail(p).locator('[data-detail=points]').selectOption('off');await p.waitForFunction(()=>document.querySelector('#detailCount')?.textContent?.startsWith('0 /'));assert.match(await p.locator('#detailCount').textContent(),/markører i udsnittet/)}],
  ['Customized preference survives reload',async()=>{await p.reload();await openDetail(p);await expect(detail(p).locator('[data-detail=points]').inputValue(),'off')}],
  ['Reset restores Auto',async()=>{await detail(p).locator('#detailReset').click();await expect(detail(p).locator('[data-preset=auto]').getAttribute('aria-pressed'),'true')}]
 ]},
 {id:'share',checks:(p,b,context,session)=>[
  ['Open a synthetic shared camera link with unrelated query parameter',async()=>{await p.goto(b+'?globe=55.675,12.569,12,earth&unrelated=synthetic#marked');await ready(p);await p.waitForFunction(()=>document.querySelector('#zoomValue')?.textContent?.includes('12'))}],
  ['Set label and detail preferences',async()=>{await openDetail(p);await detail(p).locator('[data-detail=labels]').selectOption('off');await detail(p).locator('[data-detail=points]').selectOption('off')}],
  ['Share a camera and detail link without the unrelated parameter',async()=>{
   await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:new URL(b).origin})
   await detail(p).locator('#detailShare').click()
   await p.waitForFunction(()=>document.querySelector('#detailMessage')?.textContent?.includes('Link kopieret')||document.querySelector('#detailMessage input'))
   const field=p.locator('#detailMessage input')
   const value=await field.count()?await field.inputValue():await p.evaluate(()=>navigator.clipboard.readText())
   const link=new URL(value);assert.equal(link.origin,new URL(b).origin);assert.ok(link.searchParams.has('globe'));assert.ok(link.searchParams.has('detail'));assert.ok(!link.searchParams.has('unrelated'));session.link=value
  }],
  ['Reopen shared link in a clean browser context and verify camera and preferences',async()=>{
   const clean=await fresh(session.browser,b)
   try{await clean.page.goto(session.link);await ready(clean.page);await openDetail(clean.page);await expect(detail(clean.page).locator('[data-detail=labels]').inputValue(),'off');await expect(detail(clean.page).locator('[data-detail=points]').inputValue(),'off');await clean.page.waitForFunction(()=>document.querySelector('#zoomValue')?.textContent?.includes('12'));assert.equal(clean.metrics().pageErrors,0)}finally{await clean.context.close()}
  }]
 ]},
 {id:'keyboard',checks:(p,b)=>[
  ['Skip link preserves globe route and next Tab reaches the visually first map control',async()=>{await homepage(p,b);await ready(p);await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement?.classList.contains('skip-main')),true);await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>location.hash),'#marked');assert.equal(await p.evaluate(()=>document.activeElement?.id),'content');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement?.id),'openPlaces')}],
  ['Open map and focus keyboard-operable canvas',async()=>{await p.locator('#earth').focus();await expect(p.locator('#earth').getAttribute('tabindex'),'0')}],
  ['Keyboard Home resets map',async()=>{await p.locator('#zoomLevel').press('End');await p.locator('#earth').press('Home');await p.waitForFunction(()=>document.querySelector('#zoomValue')?.textContent==='1×')}],
  ['Keyboard Enter opens detail panel; controls have names',async()=>{await p.locator('#detailToggle').focus();await p.keyboard.press('Enter');await visible(detail(p));await checkNames(p)}],
  ['Escape closes details and restores focus',async()=>{await detail(p).locator('#detailClose').focus();await p.keyboard.press('Escape');await expect(detail(p).isVisible(),false);assert.equal(await p.evaluate(()=>document.activeElement?.id),'detailToggle')}]
 ]},
 {id:'mobile',width:390,mobile:true,checks:(p,b)=>[
  ['Load mobile viewport with touch enabled',async()=>{await homepage(p,b);await ready(p);assert.ok(await p.evaluate(()=>navigator.maxTouchPoints>0))}],
  ['Primary search, globe and detail button fit viewport horizontally',async()=>{await bounds(p.locator('#earth'));await bounds(p.locator('#openPlaces'));await bounds(p.locator('#detailToggle'))}],
  ['Open details with touch and keep panel within viewport',async()=>{await p.locator('#detailToggle').tap();await visible(detail(p));await bounds(detail(p))}],
  ['Choose light preset by touch',async()=>{await detail(p).locator('[data-preset=light]').tap();await expect(detail(p).locator('[data-preset=light]').getAttribute('aria-pressed'),'true')}],
  ['Return to globe by touch',async()=>{await detail(p).locator('#detailClose').tap();await expect(detail(p).isVisible(),false)}],
  ['Detail toggle does not cover the zoom controls',async()=>{assert.equal(await p.locator('#detailToggle').evaluate(el=>{const a=el.getBoundingClientRect(),b=document.querySelector('#earthControls').getBoundingClientRect();return a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom}),true)}]
 ]},
 {id:'guide',width:320,mobile:true,checks:(p,b)=>[
  ['First-time narrow viewport exposes the named Guide control',async()=>{await homepage(p,b);await ready(p);const button=p.getByRole('button',{name:'Guide til jordkloden og gratisværktøjer'});await visible(button);await bounds(button);await expect(button.innerText(),'Guide');await button.tap();await visible(p.locator('#globeGuide'))}],
  ['Guide opens coverage and focuses its panel heading',async()=>{await p.locator('#globeGuide [data-guide-tool=coverage]').tap();await visible(p.locator('[data-cov=area]'));await p.waitForFunction(()=>document.activeElement?.id==='geoToolTitle');await expect(p.locator('#geoToolTitle').innerText(),'Dækning')}],
  ['Archive disclosure is visible in the initial coverage panel and exposes CSV controls',async()=>{const summary=p.locator('[data-cov=archive] summary');await visible(summary);assert.equal(await summary.evaluate(el=>{const r=el.getBoundingClientRect(),c=document.querySelector('#geoContent').getBoundingClientRect();return r.top>=c.top-1&&r.bottom<=c.bottom+1}),true);await summary.tap();await visible(p.locator('[data-cov=exportArea]'));await visible(p.locator('[data-cov=exportAll]'));await p.locator('#geoExit').tap()}],
  ['Guide links to source provenance and filtered CSV with main focus restored',async()=>{await p.locator('#modeHelp').tap();await p.locator('#globeGuide a[href="#marked/kildestatus"]').tap();await visible(p.locator('#sourceStatus'));await p.locator('#sourceCount').filter({hasText:'Viser'}).waitFor();await visible(p.locator('#sourceDownload'));await p.waitForFunction(()=>document.activeElement?.id==='content');assert.equal(await p.evaluate(()=>location.hash),'#marked/kildestatus')}],
  ['Skip link preserves source route; return to globe and use Guide research path',async()=>{await p.locator('.skip-main').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>location.hash),'#marked/kildestatus');await p.locator('header .brand').tap();await ready(p);await p.locator('#modeHelp').tap();await p.locator('#globeGuide a[href="#radar/forskning"]').tap();await p.waitForURL('**/#radar/forskning');await visible(p.locator('#radar'));await p.waitForFunction(()=>document.activeElement?.id==='content')}],
  ['Guide provides direct Quant Lab path by visible link',async()=>{await p.locator('header .brand').tap();await ready(p);await p.locator('#modeHelp').tap();await p.locator('#globeGuide a[href="#lab"]').tap();await p.waitForURL('**/#lab');await visible(p.locator('#lab'))}]
 ]}
]
export async function runUsability({root=ROOT,chromium}={}){
 if(!chromium)({chromium}=await import('playwright'))
 const server=await servePublic(root)
 let browser
 const results=[]
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  for(const s of scenarios){
   const session=await fresh(browser,server.base,s.width,s.mobile)
   try{
    const result=await executeScenario(s.id,s.checks(session.page,server.base,session.context,{browser}))
    const metrics=session.metrics()
    results.push({...result,width:s.width||1440,interaction:s.mobile?'touch':'mouse-keyboard',...metrics,status:metrics.pageErrors?'fail':result.status})
   }finally{await session.context.close()}
  }
  return {schema:1,method:'synthetic-browser-journeys',browser:'chromium',results,limitations:['Synthetic deterministic scenarios, not human participant research or satisfaction measures.','External network calls are blocked; live-provider functionality is not tested.','Keyboard and accessible-name smoke checks are not a WCAG or assistive-technology audit.','Task success is defined solely by the configured assertions; no user behavior or task-time estimates.']}
 }finally{if(browser)await browser.close();await server.close()}
}
