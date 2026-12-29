import test from 'node:test'
import assert from 'node:assert/strict'
import {runLab} from '../lab-engine.mjs'
import {explainFeed,scanFeeds} from '../radar-models.mjs'
import {signedReturn} from '../xai-display.mjs'
const n=85,ts=Date.UTC(2026,0,1),hour=3600000
const approx=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`)
const points=Array.from({length:n},(_,i)=>[ts+i*hour,100*(1+0.000001*i)])

test('Tiny nonzero positive and negative signals retain their decision sign in percent and percentage points',()=>{
 for(const val of [6.928186668642931e-7,-6.928186668642931e-7,1e-12,-1e-12]){
  const prefix=val>0?'+':'-'
  for(const unit of ['percent','points']){
   const formatted=signedReturn(val,unit)
   assert.ok(formatted.startsWith(prefix),formatted)
   assert.notEqual(formatted.replace(/\s*%/u,''),prefix+'0,000')
   assert.ok(Number(formatted.replace(',','.').replace(/\s*%/u,''))!==0)
  }
 }
 assert.equal(signedReturn(0,'points'),'0,000')
 const r=runLab(points,{strategy:'trend'}).rows[1]
 assert.ok(r.signal>0&&r.position===1)
})
test('Quant Lab fast positive tiny trend and momentum decisions reconstruct and retain sign',()=>{
 const small=Array.from({length:n},(_,i)=>[ts+i*hour,100*(1+1e-8*i)])
 for(const strategy of ['trend','momentum','ridge']){
  const row=runLab(small,{strategy}).rows[1],x=row.explanation
  approx(x.base+x.contributions.reduce((a,b)=>a+b,0),row.signal)
  assert.ok(row.signal>0&&row.signal<5e-6&&row.position===1)
  assert.match(signedReturn(row.signal),/^\+0,0*[^0]/)
 }
 const flat=runLab(points.map(([t])=>[t,100]),{strategy:'ridge'}).rows[1]
 assert.equal(flat.signal,0);assert.equal(flat.position,0)
})
test('Synthetic shock decomposition and counterfactual reproduce the score without changing the historical prefix',()=>{
 const p=Array.from({length:65},(_,i)=>[ts+i*hour,10+Math.sin(i*.72)])
 p.at(-1)[1]=40
 const f={id:1,label:'Synthetic',unit:'%',status:'ok',points:p},copy=structuredClone(f)
 const x=explainFeed(f)
 assert.ok(x.flag&&x.counterfactual)
 approx(x.base+x.contributions.reduce((a,c)=>a+c.value,0),x.score)
 approx(x.models.reduce((a,m)=>a+m.weight*m.score,0),x.score)
 const alt={...f,points:p.map((row,i)=>i===p.length-1?[row[0],x.counterfactual.value]:row)}
 const [result]=scanFeeds([alt])
 approx(result.score,x.counterfactual.score);approx(result.median,x.median);approx(result.scale,x.scale)
 assert.deepEqual(f,copy)
})
