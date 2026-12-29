import test from 'node:test'
import assert from 'node:assert/strict'
import {camera} from '../globe-camera.mjs'

function setup(t){
  t.mock.timers.enable({apis:['Date','setTimeout']})
  t.mock.method(performance,'now',()=>Date.now())
  const browser={
    window:new EventTarget(), document:new EventTarget(),
    matchMedia:()=>Object.assign(new EventTarget(),{matches:false}),
    IntersectionObserver:class{observe(){}},
    requestAnimationFrame:cb=>setTimeout(()=>cb(performance.now()),16),
    cancelAnimationFrame:id=>clearTimeout(id)
  }
  Object.assign(globalThis,browser)
  t.after(()=>{for(const key of Object.keys(browser))delete globalThis[key]})
  function advance(ms){
    for(;ms>0;ms-=16)t.mock.timers.tick(Math.min(16,ms))
  }
  class Element extends EventTarget {
    classList={add(){},remove(){},toggle(){}}
    style={}
    getAttribute(key){return this[key]}
    setAttribute(key,value){this[key]=value}
    setPointerCapture(id){this.id=id}
    hasPointerCapture(id){return this.id===id}
    releasePointerCapture(){this.id=null}
    getBoundingClientRect(){return {left:0,top:0}}
    querySelector(selector){return this[selector]??=new Element()}
  }
  const box=new Element(),canvas=Object.assign(new Element(),{parentElement:box})
  const inspect=t.mock.fn(),reset=t.mock.fn()
  const nav=camera(canvas,{hit:()=>null,change(){},leave(){},measuring:()=>false,inspect,reset})
  nav.setFrame(200,150,140)
  return {nav,canvas,advance,inspect,reset,home:box['#homeEarth'],zoom:box['#zoomIn']}
}

const finger={button:0,pointerId:1,pointerType:'touch',clientX:200,clientY:150}
function tap(canvas){
  canvas.onpointerdown(finger)
  canvas.onpointerup({...finger,type:'pointerup'})
}

test('reset cancels a tap still waiting for the double-tap window',t=>{
  const {nav,canvas,advance,inspect,reset,home}=setup(t)
  nav.moveTo(9.5,56.1,12)
  advance(1000)
  tap(canvas)
  advance(100)
  home.onclick()
  advance(1000)
  assert.equal(reset.mock.callCount(),1)
  assert.equal(nav.view.zoom,1)
  assert.equal(inspect.mock.callCount(),0)
})

test('a single tap inspects once and a double tap zooms without inspecting',t=>{
  const {nav,canvas,advance,inspect}=setup(t)
  tap(canvas)
  advance(400)
  assert.equal(inspect.mock.callCount(),1)
  tap(canvas)
  advance(100)
  tap(canvas)
  advance(1000)
  assert.equal(nav.view.zoom,2)
  assert.equal(inspect.mock.callCount(),1)
})

test('releasing a drag then the zoom button leaves no running zoom',t=>{
  const {nav,canvas,advance,zoom}=setup(t)
  const drag={...finger,clientX:240}
  const second={...finger,pointerId:2,preventDefault(){}}
  canvas.onpointerdown(finger)
  advance(16)
  canvas.onpointermove(drag)
  zoom.onpointerdown(second)
  canvas.onpointerup({...drag,type:'pointerup'})
  zoom.onpointerup({...second,type:'pointerup'})
  const released=nav.view.zoom
  advance(4000)
  assert.equal(nav.view.zoom,released)
  assert.equal(nav.moving,false)

  zoom.onpointerdown(second)
  advance(500)
  zoom.onpointerup({...second,type:'pointerup'})
  assert.ok(nav.view.zoom>released*1.25)
  assert.equal(nav.moving,false)
})
