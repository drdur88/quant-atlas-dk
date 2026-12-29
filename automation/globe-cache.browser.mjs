import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const cacheSource=readFileSync(new URL('../globe-render-geometry.mjs',import.meta.url),'utf8').replace('if(!saved){saved=new Path();','if(!saved){window.qaCacheBuilds=(window.qaCacheBuilds||0)+1;saved=new Path();')
const earthSource=readFileSync(new URL('../earth.mjs',import.meta.url),'utf8').replace('if(pendingPlace){inspect(pendingPlace);pendingPlace=null}','window.qaTopologyReady=true;if(pendingPlace){inspect(pendingPlace);pendingPlace=null}')
const worldSource=readFileSync(new URL('../world.mjs',import.meta.url),'utf8').replace('studio=setupStudio(map,','window.qaTestMap=map;studio=setupStudio(map,')
const hash=raw=>createHash('sha256').update(raw).digest('hex')
async function sample(width,height,enabled,mode='atlas',dpr=1){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:dpr})
 await context.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window),clear=CanvasRenderingContext2D.prototype.clearRect
   let painted=false; window.qaPaintTimes=[]
   CanvasRenderingContext2D.prototype.clearRect=function(...a){if(this.canvas.id==='earth')painted=true;return clear.apply(this,a)}
   window.requestAnimationFrame=cb=>raf(t=>{painted=false;const start=performance.now();cb(t);if(painted)window.qaPaintTimes.push(performance.now()-start)})
 })
 await context.route('**/*',route=>{
  const u=route.request().url();if(!u.startsWith(base))return route.abort()
  const p=new URL(u).pathname
  if(p.endsWith('/world.mjs'))return route.fulfill({contentType:'text/javascript',body:worldSource})
  if(p.endsWith('/earth.mjs'))return route.fulfill({contentType:'text/javascript',body:earthSource})
  if(p.endsWith('/globe-render-geometry.mjs'))return route.fulfill({contentType:'text/javascript',body:enabled?cacheSource:cacheSource.replace('Path=globalThis.Path2D','Path=null')})
  return route.continue()
 })
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto(base+'#marked')
  await page.waitForFunction(()=>window.qaTopologyReady&&window.qaTestMap&&document.querySelector('#detailCue')?.textContent?.includes('markører'))
  await page.locator('#viewModes [data-view='+mode+']').click()
  if(mode==='earth'){await page.waitForFunction(()=>document.querySelector('#earthStatus').textContent.includes('Hold for'));if(await page.locator('#globeBorders').getAttribute('aria-pressed')!=='true')await page.locator('#globeBorders').click()}
  await page.evaluate(()=>{let m=window.qaTestMap;m.setDetail({labels:'off',points:'off',routes:'off',grid:'medium',motion:'off',atmosphere:'off',imagery:'off'});m.plot({points:[]})})
  await page.waitForFunction(()=>document.querySelector('#globeBox').dataset.previewGeometry==='false')
  const frames=[]
  for(const [lon,lat,zoom] of (mode==='earth'?[[12.57,55.68,2.5]]:[[12.57,55.68,1],[-179.25,8,2.5],[12.57,55.68,1]])){
   if(mode==='earth')await page.evaluate(()=>window.qaTestMap.outline('Danmark'))
   const x=await page.evaluate(async({lon,lat,zoom})=>{
    const m=window.qaTestMap,canvas=document.querySelector('#earth'),raf=()=>new Promise(r=>requestAnimationFrame(r));
    m.fly({lon,lat,zoom});await new Promise(r=>setTimeout(r,350));await raf();await raf();
    m.plot({points:[]});await raf();await raf();
    const buildsBefore=window.qaCacheBuilds||0;window.qaPaintTimes=[];
    for(let i=0;i<14;i++){m.plot({points:[]});await raf();await raf()}
    const sorted=window.qaPaintTimes.slice().sort((a,b)=>a-b)
    return {image:canvas.toDataURL(),view:m.view,buildsBefore,buildsAfter:window.qaCacheBuilds||0,count:sorted.length,median:sorted[Math.floor(sorted.length/2)],p90:sorted[Math.floor(sorted.length*.9)],preview:document.querySelector('#globeBox').dataset.previewGeometry}
   },{lon,lat,zoom});assert.equal(x.preview,'false');assert.ok(x.count>=14);assert.ok(Number.isFinite(x.median));if(enabled){assert.ok(x.buildsBefore>=2);assert.equal(x.buildsAfter,x.buildsBefore,'stationary redraw should reuse exact geometry')}frames.push({...x,image:hash(x.image)})
  }
  assert.deepEqual(errors,[])
  return frames
 }finally{await context.close()}
}
try{
 for(const [width,height,mode,dpr] of [[1440,900,'atlas',1],[390,844,'atlas',1],[320,568,'atlas',1],[390,844,'earth',2]]){
  const before=await sample(width,height,false,mode,dpr),after=await sample(width,height,true,mode,dpr)
  assert.deepEqual(after.map(x=>x.view),before.map(x=>x.view))
  assert.deepEqual(after.map(x=>x.image),before.map(x=>x.image),'Settled shore and country-border pixels changed at '+width+' '+mode+' DPR'+dpr)
  console.log(width+'px '+mode+' DPR'+dpr+' exact settled pixels PASS; paint callback median/p90 ms '+JSON.stringify({direct:before.map(x=>[x.median,x.p90]),cached:after.map(x=>[x.median,x.p90])}))
 }
}finally{await browser.close()}
