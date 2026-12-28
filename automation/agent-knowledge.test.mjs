import test from 'node:test'
import assert from 'node:assert/strict'
import {knowledge,checkResearchEvidence,summarizeLearning} from './agents/knowledge.mjs'
import {readFileSync} from 'node:fs'

test('All nine agents use the same immutable and versioned protocol',()=>{
  const roles={
    'research-analyst':'researchAnalyst','hypothesis-generator':'hypothesisGenerator',
    'strategy-scientist':'strategyScientist','explainable-ai':'explainableAI',
    'devils-advocate':'devilsAdvocate','data-guardian':'dataGuardian',
    'source-engineer':'sourceEngineer','quant-auditor':'quantAuditor','chief-maintainer':'chiefMaintainer'
  }
  assert.match(knowledge.version,/^\d+\.\d+\.\d+$/)
  assert.ok(Object.isFrozen(knowledge))
  for(const [module,key] of Object.entries(roles)){
    const source=readFileSync(new URL('./agents/'+module+'.mjs',import.meta.url),'utf8')
    assert.ok(source.includes("import {knowledge} from './knowledge.mjs'"))
    assert.ok(source.includes('const policy=knowledge.'+key))
    assert.ok(source.includes('policy.'))
    assert.ok(Object.isFrozen(knowledge[key]))
    assert.ok(knowledge[key].rule.length>20)
  }
  assert.throws(()=>knowledge.sourceEngineer.retryBudget=100)
})

function fixture(){
  return {
    id:'btc',validationEnd:100,test:Array.from({length:32},(_,i)=>({
      origin:100+i,time:102+i,prediction:1,baseline:2,actual:1
    })),
    explanation:{base:1,prediction:1,contributions:[{effect:0}]},
    review:{id:'btc',p:0.01,adjusted:0.02,verdict:'Robust i historisk test'}
  }
}

test('Research handoff rejects lookahead, double-counted periods, inconsistent SHAP and unsupported robust claims',()=>{
  assert.doesNotThrow(()=>checkResearchEvidence(fixture(),200))
  for(const damage of [
    s=>{s.validationEnd=101},
    s=>{s.test.at(-1).time=201},
    s=>{s.test[1].time=s.test[0].time},
    s=>{s.test[2].prediction=NaN},
    s=>{s.test[2].prediction=-3},
    s=>{s.explanation.contributions[0].effect=0.1},
    s=>{s.review.adjusted=0.5},
    s=>{s.review.id='other'},
    s=>{s.test.slice(16).forEach(r=>{r.actual=2})},
    s=>{s.test.slice(1).forEach(r=>{r.prediction=r.baseline})}
  ]){
    const sample=fixture()
    damage(sample)
    assert.throws(()=>checkResearchEvidence(sample,200))
  }
  const uncertain=fixture()
  uncertain.review={...uncertain.review,adjusted:0.5,verdict:'Usikkert'}
  assert.doesNotThrow(()=>checkResearchEvidence(uncertain,200))
})

test('Forward feedback scores only known paired outcomes, keeps zero genuine and separates markets',()=>{
  const ledger=[
    {id:'btc',actual:0,prediction:1,baseline:2},
    {id:'btc',actual:3,prediction:4,baseline:1},
    {id:'btc',actual:null,prediction:2,baseline:1},
    {id:'eth',actual:1,prediction:0,baseline:1.5},
    {id:'sol',actual:undefined,prediction:1,baseline:2}
  ]
  const original=structuredClone(ledger)
  assert.deepEqual(summarizeLearning(ledger),[
    {id:'btc',scored:2,unscored:1,modelMAE:1,baselineMAE:2},
    {id:'eth',scored:1,unscored:0,modelMAE:1,baselineMAE:0.5},
    {id:'sol',scored:0,unscored:1,modelMAE:null,baselineMAE:null}
  ])
  assert.deepEqual(ledger,original)
  assert.deepEqual(summarizeLearning([]),[])
})
