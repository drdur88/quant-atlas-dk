import test from 'node:test'
import assert from 'node:assert/strict'
import {sunDirection} from '../sphere.mjs'

test('Sunlight and night illumination exchange hemispheres around the equinox',()=>{
  const noon=Date.UTC(2026,2,20,12)
  const [east,north,elevation]=sunDirection(noon,0,0)
  assert.ok(elevation>.99)
  assert.ok(sunDirection(noon,180,0)[2]<-.99)
  assert.ok(sunDirection(noon-12*3600000,0,0)[2]<-.99)
  assert.ok(Math.abs(Math.hypot(east,north,elevation)-1)<1e-10)
})

test('Solar direction respects polar day and is continuous across the date line',()=>{
  const solstice=Date.UTC(2026,5,21)
  for(const hours of [0,6,12,18]){
    const now=solstice+hours*3600000
    assert.ok(sunDirection(now,0,90)[2]>.38)
    assert.ok(sunDirection(now,0,-90)[2]<-.38)
    const a=sunDirection(now,-180,35),b=sunDirection(now,180,35)
    assert.ok(a.every((value,i)=>Math.abs(value-b[i])<1e-10))
  }
})
