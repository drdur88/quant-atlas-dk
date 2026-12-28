import test from 'node:test'
import assert from 'node:assert/strict'
import {explain} from './agents/explainable-ai.mjs'

const input={
  names:['Sidste udsving','Foregående fem','Andet marked'],
  features:[3,2,1],center:[2,2,2],weights:[0.5,-0.25,0],intercept:2,threshold:2,
  background:[[1,1,1],[2,2,2],[3,3,3]]
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,x+' != '+y)

test('Linear SHAP matches exact coalition values, including correlated predictors and shifted centering',()=>{
  const data={...input,weights:[.25,-.2,.1],features:[3,1,1],center:[2,1,1]}
  const copy=structuredClone(data)
  const {base,prediction,contributions}=explain(data)
  const value=mask=>data.background.reduce((avg,row)=>avg+data.weights.reduce((y,w,j)=>
    y+w*((mask&(1<<j)?data.features[j]:row[j])-data.center[j]),data.intercept)/data.background.length,0)
  near(base,value(0))
  near(prediction,value(7))
  near(base+contributions.reduce((s,c)=>s+c.effect,0),prediction)
  for(const [j,c] of contributions.entries()){
    let phi=0
    for(let mask=0;mask<=7;mask++){
      const bit=1<<j
      if(mask&bit)continue
      const k=mask.toString(2).replaceAll('0','').length
      phi+=(value(mask|bit)-value(mask))*(k===1?1/6:1/3)
    }
    near(c.effect,phi)
    assert.equal(c.mean,2)
  }
  assert.deepEqual(copy,data)
})

test('Counterfactual crosses the baseline strictly with an observed input, skipping exact ties',()=>{
  const up=explain(input)
  assert.equal(up.base,2)
  assert.equal(up.prediction,2.5)
  assert.deepEqual(up.counterfactual,{name:'Sidste udsving',from:3,to:1,prediction:1.5})
  assert.equal(up.contributions[2].effect,0)
  assert.match(up.summary,/0,5 procentpoint op/)
  const down=explain({...input,features:[1,2,1]})
  assert.equal(down.counterfactual.prediction,2.5)
  assert.match(down.summary,/procentpoint ned/)
})

test('Choose the smallest change relative to range, including negative model coefficients',()=>{
  const data={...input,weights:[.5,-.4,0],background:[[1,0,1],[2,2,2],[3,4,3]]}
  const {counterfactual:c}=explain(data)
  assert.equal(c.name,'Foregående fem')
  assert.equal(c.to,4)
  near(c.prediction,1.7)
})

test('No manufactured scenario on a tie, unobserved background support or impossible threshold',()=>{
  for(const data of [
    {features:[2,2,2]},
    {threshold:0},
    {weights:[0,0,0],threshold:1},
    {features:[3,2,9]},
    {background:[[2,1,1],[3,3,3]]},
    {weights:[3,0,0]}
  ])assert.equal(explain({...input,...data}).counterfactual,null)
})

test('Reject ambiguous, missing, nonfinite or negative observed input before publication',()=>{
  for(const data of [
    {names:['x','x','y']},{features:[1,2]},{center:[NaN,2,2]},{weights:[Infinity,1,1]},
    {background:[]},{background:[[3,-1,2]]},{features:[1,2,-1]},{background:[[3,1]]},
    {threshold:null},{intercept:Infinity}
  ])assert.throws(()=>explain({...input,...data}),TypeError)
})
