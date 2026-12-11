import test from 'node:test'
import assert from 'node:assert/strict'
import {scenario,scenarioLink,simulate} from '../radar-network.mjs'

const point={id:'chokepoint6',value:100}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} differs from ${y}`)

test('Hormuz assumptions pass through every edge, including both paths into equities',()=>{
  const state=scenario(point,'passages')
  const {values:v,contributions}=simulate(state)
  assert.equal(state.shock,-40)
  assert.equal(contributions.length,13)
  near(v.oil,8)
  near(v.gas,11.2)
  near(v.freight,14)
  near(v.logistics,7.2)
  near(v.power,3.92)
  near(v.cpi,.7328)
  near(v.rate,.14656)
  near(v.margin,-.6608)
  near(v.equity,-.71544)
})

test('zero shock and switched-off edges do not invent impacts',()=>{
  const state=scenario(point,'ports')
  state.shock=0
  assert.ok(Object.values(simulate(state).values).every(x=>x===0))
  const gas=scenario({id:'gas-eu-dk',value:80},'euGas')
  assert.equal(gas.max,25)
  const {values}=simulate(gas)
  near(values.oil,0)
  near(values.logistics,0)
  near(values.gas,4.2)
  gas.weights[2]=0
  assert.ok(Object.entries(simulate(gas).values).every(([k,n])=>k==='source'||n===0))
})

test('company assumptions affect only the margin and its dependent equity node',()=>{
  const first=simulate(scenario(point,'passages')).values
  const alternate=simulate(scenario(point,'passages',['','','margin','','1'])).values
  for(const id of Object.keys(first)){
    if(['margin','equity'].includes(id))assert.notEqual(first[id],alternate[id])
    else near(first[id],alternate[id])
  }
})

test('scenario links preserve the shock, company, active node and user-edited slopes',()=>{
  const state=scenario(point,'passages')
  state.active='equity'
  state.company=1
  state.weights[4]=0
  state.weights[3]=-.14
  state.shock=22
  const hash=scenarioLink(state)
  const restored=scenario(point,'passages',hash.split('/').slice(2).map(decodeURIComponent))
  assert.deepEqual(restored,state)
  assert.deepEqual(simulate(restored),simulate(state))
})

test('cap gas fill level at 100%, reject malformed assumptions, and bound extreme links',()=>{
  const state=scenario({id:'gas-eu-eu',value:91},'euGas',['','90','__proto__','bad,10,-10,-0.1,NaN','42'])
  assert.equal(state.shock,9)
  assert.equal(state.active,'gas')
  assert.deepEqual(state.weights.slice(0,5),[0,.7,-.5,-.1,.4])
  assert.equal(state.company,2)
  const {values}=simulate(scenario(point,'oil',['','-300','oil',Array(13).fill('900').join(',')]))
  assert.ok(Object.values(values).every(v=>Number.isFinite(v)&&v>=-100))
})
