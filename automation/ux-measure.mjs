import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {servePublic} from './product/usability-agent.mjs'
// Run with a separate, unmodified baseline worktree. Alternate order to
// reduce cache and machine load bias. Only tracked public assets are served.
const [baseline,output]=process.argv.slice(2)
if(!baseline||!output)throw Error('Usage: node automation/ux-measure.mjs baseline-worktree output-directory')
mkdirSync(output,{recursive:true})
const sites={before:await servePublic(baseline),after:await servePublic()}
const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
const out=[]
try{
for(let i=0;i<4;i++)for(const [width,height] of [[1440,900],[390,844],[320,568]])for(const kind of (i%2?['after','before']:['before','after'])){
 const {base}=sites[kind]
 const c=await b.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<600})
 await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
 await c.routeWebSocket(/.*/,()=>{})
 const p=await c.newPage()
 p.on('pageerror',e=>console.error(e.message))
 await p.addInitScript(()=>{new MutationObserver((m,o)=>{if(document.querySelector('#detailCue')?.textContent.includes('markører')){window.readyTime=performance.now();o.disconnect()}}).observe(document,{subtree:true,childList:true,characterData:true})})
 await p.goto(base)
 await p.waitForFunction(()=>window.readyTime)
 await p.waitForTimeout(1100)
 if(!i)await p.screenshot({path:join(output,kind+'-'+width+'.png')})
 const stats=await p.evaluate(async()=>{
  const canvas=document.querySelector('#earth'),box=canvas.getBoundingClientRect()
  const controls=[...document.querySelectorAll('a[href],button,input,select,summary,[tabindex="0"]')].filter(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return r.width>0&&r.height>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight&&el.contains(document.elementFromPoint(x,y))}).map(e=>e.id||e.textContent.trim().slice(0,40))
  const nav=performance.getEntriesByType('navigation')[0]
  const timings=[]
  for(let n=0;n<12;n++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const start=performance.now()
    canvas.dispatchEvent(new KeyboardEvent('keydown',{key:n%2?'ArrowLeft':'ArrowRight',bubbles:true}))
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    timings.push(performance.now()-start)
  }
  return {ready:window.readyTime,load:nav.loadEventEnd,resources:performance.getEntriesByType('resource').length,firstPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,overflow:document.documentElement.scrollWidth-innerWidth,diameter:Math.round(Math.min(box.height*.934,box.width*.94)),controls:controls.length,items:controls,twoFrames:timings.sort((a,b)=>a-b)[6]}
 })
 out.push({kind,width,height,...stats})
 console.log(i,kind,width,stats.ready,stats.controls,stats.diameter)
 writeFileSync(join(output,'measurements.json'),JSON.stringify(out,null,2))
 await c.close()
}
}finally{await b.close();await Promise.all(Object.values(sites).map(s=>s.close()))}
