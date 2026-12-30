// Synthetic checks on a fresh context. No remote page, telemetry or source fetch.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {servePublic} from './product/usability-agent.mjs'

const server=await servePublic()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const [width,height] of [[1440,900],[390,844],[320,568]]){
    const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<500})
    const errors=[]
    await c.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
    await c.routeWebSocket('**/*',ws=>ws.close())
    const p=await c.newPage()
    p.on('pageerror',err=>errors.push(err.message))
    const el=s=>p.locator(s)
    const ready=()=>p.waitForFunction(()=>document.querySelector('#detailCue')?.textContent.includes('markører'))
    await p.goto(server.base)
    await ready()
    const frame=await p.evaluate(()=>{
      const view=document.querySelector('#earth').getBoundingClientRect()
      const dock=innerWidth<=1100?document.querySelector('header nav').getBoundingClientRect().top:innerHeight
      const fits=selector=>{
        const el=document.querySelector(selector),r=el.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=dock+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }
      return {overflow:document.documentElement.scrollWidth-innerWidth,diameter:Math.round(Math.min(view.height*.934,view.width*.94)),
        obscured:['#openPlaces','#openTools','#togglePlaces','#detailToggle','#zoomOut','#zoomIn','#homeEarth',innerWidth<500?'#openLayers':'#layers [data-layer=nyhedskort]'].filter(s=>!fits(s))}
    })
    assert.deepEqual(frame.obscured,[],JSON.stringify(frame))
    assert.equal(frame.overflow,0)
    assert.ok(frame.diameter>=({1440:680,390:350,320:250})[width])
    if(width===320){
      // Short portrait viewport with the browser bars visible.
      await p.setViewportSize({width,height:480})
      assert.ok(await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        return rect('#earth').bottom<=rect('#earthControls').top+1&&
          rect('#earthControls').bottom<=rect('header nav').top&&scrollY===0
      }),'Portrait zoom row must fit above the dock')
      await p.setViewportSize({width,height})
    }
    await el('#openTools').press('Enter')
    assert.equal(await el('#drawerResults [type=button]').count(),12)
    await el('#drawerSearch').fill('umuligt søgeresultat')
    assert.match(await el('#drawerMessage').innerText(),/Ingen resultater/)
    await el('#drawerSearch').fill('dækning')
    await el('#drawerSearch').press('ArrowDown')
    assert.match(await p.evaluate(()=>document.activeElement.textContent),/Dækning/)
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'openTools')
    const rowCount=await el('#venueRows button').count()
    assert.ok(rowCount>0)
    await el('#detailToggle').press('Enter')
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'detailClose')
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'detailToggle')
    await p.keyboard.press('Enter')
    for(let i=0;i<6;i++){
      await p.keyboard.press('Shift+Tab')
      assert.equal(await el('#detailPanel').isVisible(),false)
      assert.ok(await p.evaluate(()=>{
        const n=document.activeElement,r=n.getBoundingClientRect()
        return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }),'Focus must remain visible behind the dismissed Details sheet')
    }
    // The map underneath can change from dark sea to white cloud cover.
    assert.ok(await el('#detailScale').evaluate(n=>{
      const {backgroundColor,color}=getComputedStyle(n)
      const luminance=rgb=>rgb.match(/\d+/g).slice(0,3).reduce((sum,v,i)=>{
        const c=Number(v)/255
        return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
      },0)
      const [dark,light]=[luminance(backgroundColor),luminance(color)].sort((a,b)=>a-b)
      return backgroundColor.startsWith('rgb(')&&(light+.05)/(dark+.05)>=4.5
    }),'Scale must have an opaque backing and at least 4.5:1 contrast')
    await el('#detailToggle').click()
    for(const preset of ['light','research','auto']){
      await el('[data-preset='+preset+']').click()
      assert.equal(await el('#venueRows button').count(),rowCount)
      assert.equal(await el('#zoomValue').textContent(),'1×')
    }
    await p.keyboard.press('Escape')
    await el('#openPlaces').click()
    await el('#placesSearch').fill('Danmark')
    await el('#placesSearch').press('Enter')
    await el('#gcTitle').waitFor()
    assert.equal(await el('#gcTitle').textContent(),'Danmark')
    await el('[data-gc-close]').click()
    // A missing archive is recoverable without a page reload or live call.
    await c.route('**/history/coverage.json*',r=>r.abort())
    await el('#openTools').click()
    await el('#drawerSearch').fill('Dækning')
    await el('#drawerSearch').press('Enter')
    await el('#geoContent .gs-action').first().waitFor()
    assert.match(await el('#geoContent').innerText(),/kunne ikke|utilgængelig|ingen gemte/i)
    await c.unroute('**/history/coverage.json*')
    await el('#geoContent').getByRole('button',{name:'Prøv igen'}).click()
    await el('[data-cov=area]').waitFor()
    await el('#geoExit').click()
    assert.equal(await p.evaluate(()=>document.activeElement.id),'openTools')
    assert.deepEqual(errors,[])
    console.log(width+'px',frame,'Drawer, search, data invariants, keyboard and archive recovery PASS')
    await c.close()
  }
  for(const [width,height] of [[844,390],[568,320]]){
    const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    await c.route('**/*',r=>r.request().url().startsWith(server.base)?r.continue():r.abort())
    await c.routeWebSocket('**/*',ws=>ws.close())
    for(const rotate of [false,true]){
      const p=await c.newPage(),errors=[]
      p.on('pageerror',err=>errors.push(err.message))
      if(rotate)await p.setViewportSize({width:height,height:width})
      await p.goto(server.base)
      await p.waitForFunction(()=>document.querySelector('#detailCue')?.textContent.includes('markører'))
      if(rotate)await p.setViewportSize({width,height})
      const frame=await p.evaluate(async()=>{
        await document.fonts.ready
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const earth=document.querySelector('#earth'),box=earth.getBoundingClientRect()
        // Same orthographic centre and radius as earth.mjs at 1×.
        const x=box.left+box.width*.5,y=box.top+box.height*.49,r=Math.min(box.width*.47,box.height*.467)
        const globe=r>0&&x-r>=0&&x+r<=innerWidth&&y-r>=0&&y+r<=innerHeight&&
          [[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([dx,dy])=>document.elementFromPoint(x+dx*(r-1),y+dy*(r-1))===earth)
        const nav=[...document.querySelectorAll('header .qa-group > button')]
        const ids=['openPlaces','openLayers','openTools','togglePlaces','detailToggle','modeHelp','foldTools',
          'pointSearch','expandEarth','zoomIn','zoomLevel','zoomOut','homeEarth','globeSpin','globeSun','globeBorders','globePin']
        const blocked=[...ids.map(id=>document.getElementById(id)),...nav].filter(el=>{
          const b=el.getBoundingClientRect()
          return !b.width||!b.height||b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1||
            !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
        }).map(el=>el.id||el.textContent)
        return {globe,diameter:Math.round(2*r),blocked,nav:nav.length,overflow:document.documentElement.scrollWidth-innerWidth}
      })
      const label=width+'×'+height+(rotate?' rotated':' direct')+' '+JSON.stringify(frame)
      assert.ok(frame.globe&&frame.diameter>=(width===844?260:185)&&frame.nav===5&&!frame.overflow&&!frame.blocked.length,label)
      // Coordinate taps never auto-scroll an off-screen control into reach.
      async function tapAndReadZoom(id){
        if(id){
          const b=await p.locator('#'+id).boundingBox()
          assert.ok(b,label+' '+id)
          await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
        }
        const state=await p.evaluate(()=>({
          scrollY,expanded:!!document.querySelector('#globeBox.enlarged')||!!document.fullscreenElement,
          zoom:document.querySelector('#zoomLevel').valueAsNumber
        }))
        assert.equal(state.scrollY,0,label+' '+id)
        assert.equal(state.expanded,false,label+' '+id)
        return state.zoom
      }
      assert.equal(await tapAndReadZoom(),0)
      const near=await tapAndReadZoom('zoomIn'),far=await tapAndReadZoom('zoomOut')
      assert.ok(near>0&&far<near&&await tapAndReadZoom('zoomLevel')>far,label)
      assert.equal(await tapAndReadZoom('homeEarth'),0)
      // Open panels must leave both control groups reachable by touch.
      async function checkPanel(selector){
        const panel=p.locator(selector)
        await panel.waitFor()
        const fits=await panel.evaluate(el=>{
          const b=el.getBoundingClientRect(),rect=s=>document.querySelector(s).getBoundingClientRect()
          return b.left>=rect('#openPlaces').right&&b.right<=rect('#earthControls').left&&
            b.top>=rect('header').bottom&&b.bottom<=rect('header nav').top&&el.scrollWidth<=el.clientWidth+1
        })
        assert.ok(fits,label+' '+selector)
      }
      await tapAndReadZoom('detailToggle')
      await checkPanel('#detailPanel')
      await tapAndReadZoom('detailClose')
      await tapAndReadZoom('openPlaces')
      await p.locator('#placesSearch').fill('Helsinki')
      await p.locator('#placesSearch').press('Enter')
      await checkPanel('#globeCountry')
      await p.locator('[data-gc-tab=nyt]').tap()
      await checkPanel('#globeCountry')
      await p.locator('[data-gc-close]').tap()
      assert.equal(await tapAndReadZoom('homeEarth'),0)
      await tapAndReadZoom('openLayers')
      const active=await p.locator('#layers [aria-current=true]').textContent()
      assert.equal(await p.locator('#drawerResults [aria-current=true]').innerText(),active)
      const layers=await p.locator('#drawerResults button').evaluateAll(nodes=>nodes.map(el=>{
        const b=el.getBoundingClientRect()
        return b.top>=0&&b.bottom<=innerHeight&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
      }))
      assert.ok(layers.length===8&&layers.every(Boolean),label)
      const shipping=p.locator('#drawerResults').getByRole('button',{name:'Skibsruter',exact:true})
      const bounds=await shipping.boundingBox()
      await p.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2)
      await p.locator('.earth-key .routeKey').waitFor()
      assert.ok(await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        return scrollY===0&&rect('#layerContext').top>=rect('#openTools').bottom&&
          rect('#layerContext').bottom<=rect('.earth-key').top&&rect('.earth-key').bottom<=rect('header nav').top
      }),label+' shipping legend')
      assert.equal(await p.locator('#exploreDrawer').isVisible(),false)
      assert.deepEqual(errors,[])
      console.log(label,'Landscape touch controls and layer drawer PASS')
      await p.close()
    }
    await c.close()
  }
}finally{await browser.close();await server.close()}
