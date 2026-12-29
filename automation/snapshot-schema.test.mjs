import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkSnapshots,validateSnapshot} from './snapshot-schema.mjs'
import {sites} from '../coverage-model.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)))
const now=Date.UTC(2026,11,29)
test('Actual public snapshots conform without a fixed count of observations or frames',()=>{
 const rows=checkSnapshots()
 assert.ok(rows.every(r=>r.ok),JSON.stringify(rows.filter(r=>!r.ok)))
})
test('Coverage schema preserves zero vs unavailable and rejects malformed position counts',()=>{
 const sample=value=>({version:1,frames:[{at:now,rows:Object.fromEntries(sites.map(s=>[s.id,[value,null]]))}]})
 for(const value of [null,[0,null,now],[1,0,now]])assert.equal(validateSnapshot('history/coverage.json',sample(value)).ok,true)
 for(const value of [[0,0,now],[0,null,null],[-1,1,now],[1,null,now],[1,301,now],[],{}])assert.equal(validateSnapshot('history/coverage.json',sample(value)).ok,false)
})
test('Numeric zero and negative values are valid, missing/null observations are never zero-filled',()=>{
 const doc=read('status.json')
 const f=doc.feeds.find(f=>f.points.length)
 f.points=[[now,0],[now+1,-2]]
 assert.equal(validateSnapshot('status.json',doc).ok,true)
 f.points[0][1]=null
 assert.equal(validateSnapshot('status.json',doc).ok,false)
 const energy=read('energy.json')
 const a=energy.groups.energyPower.items[0]
 a.points=[[now,0],[now+1,-2]]
 assert.equal(validateSnapshot('energy.json',energy).ok,true)
 a.points[0]=[now]
 assert.equal(validateSnapshot('energy.json',energy).ok,false)
})
test('News edition identity and paused EIA legacy mirror cannot be silently changed',()=>{
 const world=read('world.json')
 const edition=Object.entries(world).find(([k,g])=>k.startsWith('globalNews_')&&g.items.length)?.[1]
 assert.ok(edition)
 edition.items[0].sourceId='another-edition'
 assert.equal(validateSnapshot('world.json',world).ok,false)
 const fresh=read('world.json')
 fresh.news.geoComparable=true
 assert.equal(validateSnapshot('world.json',fresh).ok,false)
 // Error summary must not return raw article, provider error or credential.
 const bad=validateSnapshot('world.json',{secret:'PRIVATE_FIXTURE'})
 assert.doesNotMatch(JSON.stringify(bad),/PRIVATE_FIXTURE|secret/)
})
