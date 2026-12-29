import test from 'node:test'
import assert from 'node:assert/strict'
import {prioritizeGlobeOrder,guideIntro,orderGlobeTools} from '../globe-guide.mjs'
function fixture(){
 const make=id=>({id,attributes:new Map(),setAttribute(name,value){this.attributes.set(name,value)}})
 const board=make('worldBoard'),layer=make('layers'),title=make('world-title'),tabs=make('world-tabs'),pulse=make('pulseStrip')
 const space={children:[title,tabs,pulse,layer,board],get firstElementChild(){return this.children[0]},querySelector(s){return {'#layers':layer,'.world-title':title,'.world-tabs':tabs,'#pulseStrip':pulse}[s]},append(...items){this.children=this.children.filter(x=>!items.includes(x));this.children.push(...items)}}
 for(const node of space.children)node.parentElement=space
 return {doc:{querySelector:s=>s==='#worldSpace'?space:board},board,space,layer,title,tabs,pulse}
}
test('Globe visual and DOM order align without reparenting the globe canvas or recreating controls',()=>{
 const {doc,space,board,layer,title,tabs,pulse}=fixture(),originalParent=board.parentElement
 assert.equal(prioritizeGlobeOrder(doc),true)
 assert.deepEqual(space.children,[board,layer,title,tabs,pulse]);assert.equal(board.parentElement,originalParent)
 assert.equal(board.attributes.get('role'),'region');assert.equal(board.attributes.get('aria-label'),'Jordkloden og kortværktøjer')
 assert.equal(prioritizeGlobeOrder(doc),false)
})
test('Guide routes only to existing local tools and sections, without external services or tracking',()=>{
 const html=guideIntro();assert.match(html,/id="modalTitle"/);assert.match(html,/data-guide-tool="coverage"/);assert.match(html,/data-guide-tool="impact"/)
 assert.deepEqual([...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['#marked/kildestatus','#radar/forskning','#lab'])
 assert.ok(!html.includes('http'));assert.match(html,/udbydernes brugsvilkår kan variere/i);assert.match(html,/kan kræve nøgle og betaling/)
})

test('Short portrait toolbar follows the globe until an analysis opens, preserving the same focused control',()=>{
 const bar={id:'bar'},field={id:'field',active:false,classList:{contains:()=>field.active}},source={id:'source'},button={focusCount:0,focus(){this.focusCount++}}
 const tools={id:'tools',contains:el=>el===button,get nextElementSibling(){return stack.children[stack.children.indexOf(this)+1]}}
 const stack={children:[bar,tools,field,source],get lastElementChild(){return this.children.at(-1)},append(el){this.children=this.children.filter(x=>x!==el);this.children.push(el)},insertBefore(el,before){this.children=this.children.filter(x=>x!==el);this.children.splice(this.children.indexOf(before),0,el)}}
 tools.parentElement=field.parentElement=stack
 const doc={querySelector:s=>s==='#geoTools'?tools:field,activeElement:button}
 assert.equal(orderGlobeTools(doc,true),true);assert.deepEqual(stack.children,[bar,field,source,tools]);assert.equal(button.focusCount,1)
 assert.equal(orderGlobeTools(doc,true),false)
 field.active=true;assert.equal(orderGlobeTools(doc,true),true);assert.deepEqual(stack.children,[bar,tools,field,source])
 field.active=false;orderGlobeTools(doc,true);assert.equal(stack.lastElementChild,tools)
 orderGlobeTools(doc,false);assert.equal(tools.nextElementSibling,field);assert.equal(button.focusCount,4)
})
