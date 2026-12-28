import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {follow,buildResearch,publishResearch} from './agents/publication.mjs'

const hour=3600000,day=24*hour,origin=Date.UTC(2026,11,28),at=origin+hour/4
const btc={id:'btc',hourly:true,origin,explanation:{prediction:1.75},baseline:2,peer:'eth'}
const market={id:'btc',hourly:true,moves:[{start:origin+hour,time:origin+2*hour,value:1.5}]}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' differs from '+y)

test('Only future hourly intervals are registered and their first forecast and baseline are immutable',()=>{
  const ledger=follow([],[],[btc,{...btc,id:'wti',hourly:false},{...btc,id:'sol',origin:origin+hour}],at)
  assert.equal(ledger.length,1)
  const [entry]=ledger
  assert.equal(entry.id,'btc')
  assert.equal(entry.time,origin+2*hour)
  assert.equal(entry.issued,at)
  assert.equal(entry.prediction,1.75)
  assert.equal(entry.baseline,2)
  assert.equal(entry.actual,null)
  const revised={...btc,explanation:{prediction:3},baseline:4,peer:null}
  assert.deepEqual(follow(ledger,[market],[revised],at+60000),ledger)
  const deadline=origin+hour-5*60000
  assert.equal(follow([],[],[btc],deadline).length,1)
  assert.deepEqual(follow([],[],[btc],deadline+1),[])
  assert.deepEqual(follow([],[],[btc],origin+hour),[])
  assert.deepEqual(follow([],[market],[btc],origin+2*hour),[])
})

test('Forward outcomes use the exact closing interval and preserve the first result even if the source revises it',()=>{
  const ledger=follow([],[],[btc],at)
  const end=origin+2*hour
  assert.deepEqual(follow(ledger,[market],[],end-1),ledger)
  for(const source of [
    {...market,id:'eth'},{...market,hourly:false},
    {...market,moves:[{time:end,start:origin,value:7}]},
    {...market,moves:[{time:end+hour,start:end,value:1}]},
    {...market,moves:[{time:end,start:end-hour,value:NaN}]}
  ])assert.deepEqual(follow(ledger,[source],[],end+hour),ledger)
  const zero={...market,moves:[{time:end,start:end-hour,value:0}]}
  const filled=follow(ledger,[zero],[],end+hour)
  assert.equal(filled[0].actual,0)
  assert.equal(filled[0].checked,end+hour)
  assert.equal(ledger[0].actual,null)
  assert.deepEqual(follow(filled,[market],[],end+2*hour),filled)
})

test('Reject unsafe earlier ledger entries and retain at most 120 observations per instrument',()=>{
  const [entry]=follow([],[],[btc],at)
  for(const change of [{issued:origin+hour},{prediction:-1},{baseline:Infinity}]){
    assert.throws(()=>follow([{...entry,...change}],[],[],origin+hour))
  }
  assert.throws(()=>follow([entry,entry],[],[],at))
  for(const change of [{actual:2},{actual:-1,checked:entry.time},{actual:1,checked:entry.time-1},{actual:1,checked:entry.time+1}]){
    assert.throws(()=>follow([{...entry,...change}],[],[],entry.time))
  }
  for(const change of [{explanation:{prediction:Infinity}},{baseline:-1},{origin:null}]){
    assert.throws(()=>follow([],[],[{...btc,...change}],at))
  }
  const earlier=Array.from({length:121},(_,i)=>({...entry,
    issued:at-(121-i)*hour,time:entry.time-(121-i)*hour}))
  const result=follow([...earlier,{...entry,id:'eth',peer:null}],[],[btc],at)
  assert.equal(result.filter(r=>r.id==='eth').length,1)
  assert.equal(result.filter(r=>r.id==='btc').length,120)
  assert.equal(result[0].time,earlier[2].time)
  assert.equal(result.at(-1).time,entry.time)
})

function fixture(){
  const prices=(step,level)=>Array.from({length:144},(_,i)=>[
    origin+(i-143)*step,level*(1+0.01*Math.sin(i/3)+0.005*Math.cos(i/11))
  ])
  const feed={id:15,unit:'USD',label:'BTC/USD · Coinbase',kind:'close',status:'ok',
    attempted:at-1000,success:at-500,points:prices(hour,80000)}
  const wti={id:'WTI',unit:'USD/tønde',source:'EIA',cached:false,points:prices(day,75)}
  const paper={title:'Bitcoin volatility and return prediction',url:'https://arxiv.org/abs/2612.11111',date:'2026-12-27'}
  return {
    status:{now:at,feeds:[feed]},
    energy:{now:at,groups:{energySpot:{attempted:at-1000,success:at-500,items:[wti]}}},
    papers:{items:[paper,{...paper,title:'Future volatility',date:'2026-12-29',url:'https://arxiv.org/abs/2612.11112'}]}
  }
}

test('Research publication combines dated literature, chronological tests, exact SHAP and corrected reviews',()=>{
  const data=fixture()
  const original=structuredClone(data)
  const report=buildResearch(data)
  assert.equal(report.at,at)
  assert.deepEqual(data,original)
  assert.equal(report.literature.screened,1)
  assert.equal(report.literature.items[0].title,data.papers.items[0].title)
  assert.deepEqual(report.studies.map(s=>s.id).sort(),['btc','wti'])
  assert.deepEqual(report.ledger.map(r=>r.id),['btc'])
  for(const s of report.studies){
    assert.equal(s.origin,origin)
    assert.ok(s.question&&s.test.length>=32)
    assert.ok(s.validationEnd<=s.test[0].origin)
    assert.ok(s.test.every(r=>r.time===r.origin+2*(s.hourly?hour:day)&&r.time<=origin))
    assert.ok(s.review.p<=s.review.adjusted&&s.review.adjusted<=1)
    const x=s.explanation
    near(x.base+x.contributions.reduce((sum,c)=>sum+c.effect,0),x.prediction)
    const mae=field=>s.test.reduce((sum,r)=>sum+Math.abs(r.actual-r[field]),0)/s.test.length
    near(s.mae,mae('prediction'))
    near(s.reference,mae('baseline'))
  }
  const study=report.studies.find(s=>s.id==='btc')
  assert.equal(study.explanation.prediction,report.ledger[0].prediction)
  assert.deepEqual(buildResearch(data,report),report)
  const next=fixture()
  next.status.now=next.energy.now=at+2*hour
  next.status.feeds[0].points.push([origin+hour,80000],[origin+2*hour,80800])
  const later=buildResearch(next,report)
  assert.equal(later.ledger.length,2)
  near(later.ledger[0].actual,1)
  assert.equal(later.ledger[0].prediction,study.explanation.prediction)
  assert.equal(later.ledger[1].actual,null)
})

test('Future, gated and malformed prices are skipped instead of becoming test results or forecasts',()=>{
  for(const damage of [
    f=>{f.status='key'},f=>{f.points.at(-1)[0]=at+1},f=>{f.points.at(-5)[1]=0},
    f=>{f.points.splice(-30,1)},f=>{f.points.at(-2)[1]=NaN}
  ]){
    const data=fixture()
    damage(data.status.feeds[0])
    data.energy.groups.energySpot.items[0].cached=true
    const report=buildResearch(data)
    assert.deepEqual(report.studies,[])
    assert.deepEqual(report.ledger,[])
    assert.ok(report.skipped.find(item=>item.id==='btc')?.reason)
  }
  for(const change of [{attempted:null},{success:null},{attempted:at+1,success:at+1},{success:at+1},{success:at-2000}]){
    const sample=fixture()
    sample.status.feeds=[]
    Object.assign(sample.energy.groups.energySpot,change)
    assert.deepEqual(buildResearch(sample).studies,[])
  }
  const data=fixture()
  data.energy.now++
  assert.throws(()=>buildResearch(data))
  assert.throws(()=>buildResearch(fixture(),{at:at+1,version:1,ledger:[]}))
  assert.throws(()=>buildResearch(fixture(),{at,version:-1,ledger:[]}))
})

test('An aborted publication leaves the previous report intact and replay is idempotent',t=>{
  const directory=mkdtempSync(join(tmpdir(),'qa-publication-'))
  t.after(()=>rmSync(directory,{recursive:true,force:true}))
  const file=join(directory,'research.json'),summary=join(directory,'summary.md')
  const data=fixture()
  const first=publishResearch(data,{directory,summary})
  const bytes=readFileSync(file,'utf8')
  assert.deepEqual(JSON.parse(bytes),first)
  assert.match(readFileSync(summary,'utf8'),/Research Analyst/)
  assert.deepEqual(publishResearch(data,{directory,summary}),first)
  data.energy.now-=1
  assert.throws(()=>publishResearch(data,{directory,summary}))
  assert.equal(readFileSync(file,'utf8'),bytes)
})
