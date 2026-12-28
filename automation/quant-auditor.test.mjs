import test from 'node:test'
import assert from 'node:assert/strict'
import {auditQuant,checkBacktest} from './agents/quant-auditor.mjs'
import {runLab} from '../lab-engine.mjs'

const now=Date.UTC(2026,11,28),hour=3600000
const series=n=>Array.from({length:n},(_,i)=>[now+(i-n+1)*hour,i+1])
function feed(){
  return {id:11,status:'ok',points:series(21),unit:'USD/tønde',
    insight:{state:'normal',mean:10.5,sigma:Math.sqrt(35),z:10.5/Math.sqrt(35)}}
}
const audit=(f,energy)=>auditQuant({snapshot:{now,feeds:[f]},energy,now:now+5*hour})

test('Independent sample statistics reject population variance, changed means and incorrect labels',()=>{
  assert.deepEqual(audit(feed()).findings,[])
  for(const change of [{mean:11},{sigma:Math.sqrt(33.25)},{z:2},{state:'high'},{z:null}]){
    const f=feed()
    Object.assign(f.insight,change)
    const [finding]=audit(f).findings
    assert.equal(finding.code,'signal-mismatch')
    assert.equal(finding.severity,'critical')
    assert.equal(finding.feedId,11)
  }
  const f=feed()
  f.points=series(21).map(([t])=>[t,30])
  f.insight={state:'flat',mean:30}
  assert.deepEqual(audit(f).findings,[])
  f.insight.z=0
  assert.equal(audit(f).findings[0].code,'signal-mismatch')
})

test('Only valid, closed observations may contribute to a published signal',()=>{
  for(const modify of [f=>f.points.pop(),f=>f.points.at(-1)[0]+=hour,f=>f.status='error',
    f=>f.seriesType='reference',f=>{f.kind='close';f.points[0][0]-=hour}]){
    const f=feed()
    modify(f)
    assert.equal(audit(f).findings[0].code,'unsafe-signal')
  }
  assert.deepEqual(audit({...feed(),status:'error',insight:{state:'error'}}).findings,[])
})

test('Energy scores exclude future prices and distinguish revisions from publication lags',()=>{
  const f=feed()
  const item={id:'WTI',unit:f.unit,points:[...series(21),[now+hour,12345]]}
  const energy={groups:{energySpot:{items:[item]}}}
  const {metrics,findings}=audit(f,energy)
  assert.equal(metrics.comparisons,1)
  assert.equal(metrics.energyScores,1)
  assert.deepEqual(findings,[])
  item.points[0][1]=100
  assert.equal(audit(f,energy).findings[0].code,'energy-inputs')
  item.points.at(-2)[0]--
  assert.equal(audit(f,energy).metrics.comparisons,0)
})

test('Run all strategies with real walk-forward ridge and a zero-return benchmark',()=>{
  const f={id:15,kind:'close',status:'ok',points:series(100)}
  const {metrics,findings}=audit(f)
  assert.deepEqual(findings,[])
  assert.equal(metrics.backtests,3)
  assert.equal(metrics.ridgeForecasts,39)
  const expected=f.points.slice(61).reduce((sum,[,v])=>sum+1/(v-1),0)
  assert.equal(metrics.zeroMaeBps,Number((expected*10000/39).toFixed(3)))
  assert.ok(metrics.ridgeMaeBps>0)
  f.points.splice(40,1)
  assert.equal(audit(f).metrics.backtests,0)
})

test('Prefix and future mutation checks catch both global and one-bar leakage',()=>{
  const points=series(100)
  assert.equal(checkBacktest(points,'ridge').consistent,true)
  for(const leak of [(p,i)=>p.at(-1)[1],(p,i)=>p[i+59][1]]){
    const bad=(p,options)=>{
      const result=runLab(p,options)
      result.rows.forEach((r,i)=>{if(i>0)r.signal=leak(p,i)})
      return result
    }
    assert.equal(checkBacktest(points,'ridge',bad).consistent,false)
  }
})
