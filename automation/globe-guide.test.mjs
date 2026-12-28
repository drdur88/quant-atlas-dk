import test from 'node:test'
import assert from 'node:assert/strict'
import {prioritizeGlobeOrder,guideIntro} from '../globe-guide.mjs'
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
