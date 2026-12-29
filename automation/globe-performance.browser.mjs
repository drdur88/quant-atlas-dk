import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const base=process.env.ATLAS_URL||'http://127.0.0.1:8123/quant-atlas-dk/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const audit=process.env.ATLAS_AUDIT==='1'
try {
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  await context.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window)
   let paint=false
   const clear=CanvasRenderingContext2D.prototype.clearRect
   CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='earth')paint=true;return clear.apply(this,args)}
   window.qaPaintTimes=[]
   window.requestAnimationFrame=cb=>raf(t=>{paint=false;const start=performance.now();cb(t);if(paint)window.qaPaintTimes.push(performance.now()-start)})
  })
  await context.route('**/*',async route=>{
   const u=route.request().url()
   if(!u.startsWith(base))return route.abort()
   if(new URL(u).pathname.endsWith('/world.mjs')){
    const source=readFileSync('world.mjs','utf8').replace('studio=setupStudio(map,','window.qaTestMap=map;studio=setupStudio(map,')
    return route.fulfill({contentType:'text/javascript',body:source})
   }
   return route.continue()
  })
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'#marked')
  await page.waitForFunction(()=>window.qaTestMap&&document.querySelector('#detailCue')?.textContent?.includes('markører'))
  await page.locator('#viewModes [data-view=atlas]').click()
  await page.locator('#expandEarth').click()
  await page.waitForFunction(()=>document.querySelector('#globeBox').classList.contains('enlarged'))
  const geometry=await page.evaluate(()=>{
    const ids=['expandEarth','earthControls','foldTools','openArchiveFull','detailToggle','mapLayers']
    const rects=Object.fromEntries(ids.map(id=>{const el=document.getElementById(id);if(!el||!el.getClientRects().length)return [id,null];const r=el.getBoundingClientRect();return [id,{x:r.x,y:r.y,w:r.width,h:r.height}]}))
    const overlaps=[]
    for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
     if(ids[i]==='expandEarth'&&ids[j]==='earthControls')continue
     const a=rects[ids[i]],b=rects[ids[j]]
     if(a&&b&&a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y)overlaps.push(ids[i]+'/'+ids[j])
    }
    return {rects,overlaps}
  })
  console.log(width+'px expanded '+JSON.stringify(geometry))
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+'/'+width+'.png'})
  if(!audit)assert.deepEqual(geometry.overlaps,[])
  // Synthetic, deterministic generic overlay only: no network or tracking data.
  await page.evaluate(()=>{
   const map=window.qaTestMap
   const points=Array.from({length:4000},(_,i)=>({id:'synthetic-'+i,label:'Fixture '+i,lon:-180+(i*137.508)%360,lat:Math.asin((i+.5)/2000-1)*180/Math.PI,color:'#76f2d1',selected:i===2000}))
   const routes=Array.from({length:70},(_,i)=>({path:Array.from({length:50},(_,j)=>[-180+((i*5.13+j*2.7)%360),-75+((i*7+j*.55)%150)]),color:'#76f2d1'}))
   map.setDetail({labels:'high',points:'high',routes:'high',grid:'high',motion:'off',atmosphere:'off',imagery:'off'})
   map.plot({points,routes})
  })
  await page.waitForFunction(()=>/\d/.test(document.querySelector('#detailCue').textContent))
  const result=await page.evaluate(async()=>{
   const map=window.qaTestMap
   const frame=()=>new Promise(r=>requestAnimationFrame(r))
   const settle=()=>new Promise(r=>setTimeout(r,140))
   await new Promise(r=>setTimeout(r,2000));await settle();await frame();window.qaPaintTimes=[]
   let previewFrames=0
   for(let i=0;i<24;i++){
    map.fly({lon:-40+i*3,lat:20+i*.65,zoom:1+i/8})
    await frame();await frame()
    if(document.querySelector('#globeBox').dataset.previewGeometry==='true')previewFrames++
   }
   await settle();await frame()
   const sorted=window.qaPaintTimes.slice().sort((a,b)=>a-b)
   return {count:sorted.length,previewFrames,settled:document.querySelector('#globeBox').dataset.previewGeometry,median:sorted[Math.floor(sorted.length/2)],p90:sorted[Math.floor(sorted.length*.9)],max:sorted.at(-1),cue:document.querySelector('#detailCue').textContent}
  })
  console.log(width+'px deterministic paint callback ms '+JSON.stringify(result))
  if(!audit){
   assert.ok(result.previewFrames>0,'Temporary geometry should be used while panning')
   assert.equal(result.settled,'false','Full source geometry must return after motion')
   // Compare the projected viewport count with D3's reference projection.
   const trueCount=await page.evaluate(async()=>{
    const {geoOrthographic}=await import('./globe-geo.mjs')
    const {lon,lat,zoom}=window.qaTestMap.view,canvas=document.querySelector('#earth')
    const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(h*.467,w*.47)*zoom,rad=Math.PI/180
    const project=geoOrthographic().translate([w*.5,h*.49]).scale(r).rotate([-lon,-lat,0])
    let total=0
    for(let i=0;i<4000;i++){
     const x=-180+(i*137.508)%360,y=Math.asin((i+.5)/2000-1)*180/Math.PI
     if(Math.sin(y*rad)*Math.sin(lat*rad)+Math.cos(y*rad)*Math.cos(lat*rad)*Math.cos((x-lon)*rad)<.015)continue
     const [a,b]=project([x,y]);if(a>=0&&a<=w&&b>=0&&b<=h)total++
    }
    return total
   })
   assert.equal(Number(result.cue.split('/')[1].replace(/[^0-9]/g,'')),trueCount)
   // Selected points survive even when marker density is switched off.
   await page.evaluate(()=>{
    const map=window.qaTestMap,{lon,lat}=map.view
    map.setDetail({...map.detail,points:'off'})
    map.plot({points:[{id:'selected-fixture',label:'Selected fixture',lon,lat,selected:true},{id:'other-fixture',label:'Other fixture',lon:lon+.1,lat:lat+.1}],onPick:p=>window.qaPicked=p.id})
   })
   await page.waitForFunction(()=>document.querySelector('#detailCue')?.textContent?.startsWith('1/2'))
   const bounds=await page.locator('#earth').boundingBox()
   await page.mouse.click(bounds.x+bounds.width*.5,bounds.y+bounds.height*.49)
   await page.waitForFunction(()=>window.qaPicked==='selected-fixture')
   await page.locator('#earth').focus();await page.keyboard.press('p')
   await page.locator('#pinPanel').waitFor()
   await page.locator('#foldTools').click()
   assert.ok(await page.locator('#foldTools').isVisible())
   assert.ok(await page.locator('#expandEarth').isVisible())
   assert.ok(await page.locator('#detailToggle').isVisible())
   assert.equal(await page.locator('#openArchiveFull').isVisible(),false)
   assert.equal(await page.locator('#mapLayers').isVisible(),false)
   assert.equal(await page.locator('#pinList button').count(),1)
   if(width<551){
    assert.ok(await page.locator('#detailToggle').evaluate(el=>{
     const a=el.getBoundingClientRect();return ['#expandEarth','#foldTools'].every(id=>{const b=document.querySelector(id).getBoundingClientRect();return a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom})
    }))
   }
   await page.locator('#foldTools').click()
   assert.ok(await page.locator('#openArchiveFull').isVisible())
   assert.ok(await page.locator('#mapLayers').isVisible())
   assert.equal(await page.locator('#globeBox').getAttribute('aria-modal'),'true')
   await page.locator('#earth').focus()
   await page.keyboard.press('Shift+Tab')
   assert.ok(await page.evaluate(()=>document.querySelector('#globeBox').contains(document.activeElement)))
   await page.keyboard.press('Tab')
   assert.equal(await page.evaluate(()=>document.activeElement?.id),'earth')
   await page.locator('#pinClear').click()
  }
  // Focus the canvas and escape; verify return to the still-reachable expand control.
  await page.locator('#earth').focus()
  await page.keyboard.press('Escape')
  if(!audit){assert.equal(await page.locator('#globeBox').evaluate(el=>el.classList.contains('enlarged')),false);assert.equal(await page.evaluate(()=>document.activeElement?.id),'expandEarth');assert.deepEqual(errors,[])}
  await context.close()
 }
}finally{await browser.close()}
