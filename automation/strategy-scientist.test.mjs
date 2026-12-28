import test from 'node:test'
import assert from 'node:assert/strict'
import {availableMarkets,generate} from './agents/hypothesis-generator.mjs'
import {fitStrategy,walkForward,errors} from './agents/strategy-scientist.mjs'

const hour=3600000,day=24*hour,now=Date.UTC(2026,11,28)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' differs from '+b)
function pair(){
  // The target follows the peer two periods later, by construction.
  // Only past peer values are available at each prediction origin.
  let seed=936
  const values=Array.from({length:165},()=>{
    seed=(seed*16807)%2147483647
    return 1+seed%10
  })
  const asset=(id,data)=>({id,label:id,hourly:false,moves:data.map((value,i)=>({
    start:now+(i-data.length)*day,time:now+(i-data.length+1)*day,value
  }))})
  return [asset('target',[4,6,...values.slice(0,-2)]),asset('peer',values)]
}

test('Hypothesis choice uses only development outcomes and inputs known at the first forecast',()=>{
  const [asset,peer]=pair()
  const original=generate(asset,[asset,peer])
  assert.equal(original.peer,peer.id)
  assert.equal(original.cut,Math.floor(original.rows.length*0.7))
  const {origin}=original.rows[original.cut]
  assert.equal(original.rows[original.cut-2].time,origin)
  // Change the pending label and every observation at or after the first
  // holdout outcome, including future peer inputs.
  for(const series of [asset,peer]){
    for(const move of series.moves)if(move.time>origin)move.value+=500
  }
  const changed=generate(asset,[asset,peer])
  assert.deepEqual(changed.alternatives,original.alternatives)
  assert.equal(changed.peer,original.peer)
  const first=c=>walkForward(c.rows,c.cut,c.cut+1)[0]
  const before=first(original),after=first(changed)
  assert.notEqual(before.actual,after.actual)
  assert.equal(before.prediction,after.prediction)
  assert.equal(before.baseline,after.baseline)
})

test('All forecasts exclude the pending label, use the historical median and include each holdout outcome exactly once',()=>{
  const [asset,peer]=pair()
  const {rows,cut,latest}=generate(asset,[asset,peer])
  const testRows=walkForward(rows,cut)
  assert.equal(testRows.length,rows.length-cut)
  for(const [offset,item] of testRows.entries()){
    const origin=rows[cut+offset]
    const observed=rows.filter(r=>r.time<=origin.origin)
    const actuals=observed.map(r=>r.actual).sort((a,b)=>a-b)
    const n=actuals.length
    assert.equal(n,cut+offset-1)
    assert.equal(item.baseline,(actuals[Math.floor(n/2)]+actuals[Math.floor((n-1)/2)])/2)
    assert.equal(item.prediction,fitStrategy(observed,origin.x).prediction)
    assert.equal(item.time,item.origin+2*day)
    assert.equal(item.actual,asset.moves[cut+offset+17].value)
  }
  assert.equal(testRows.at(-1).time,latest.origin)
  assert.equal(latest.actual,undefined)
  assert.equal(latest.time,undefined)
  assert.ok(errors(testRows).gain>0)
})

test('A missing or incompatible peer cannot match. A peer holiday must match both endpoints',()=>{
  const [asset,peer]=pair()
  const absent=generate(asset,[asset,{id:'failed',hourly:false},{...peer,hourly:true}])
  assert.equal(absent.peer,null)
  assert.equal(absent.alternatives.length,1)
  const avg=arr=>arr.reduce((s,m)=>s+m.value,0)/arr.length
  assert.deepEqual(absent.rows[0].x,[asset.moves[15].value,
    avg(asset.moves.slice(10,15)),avg(asset.moves.slice(0,10))])
  // A two-day return on a holiday cannot stand in for the one-day movement.
  const index=absent.cut+15
  peer.moves[index].start-=day
  peer.moves.splice(index-1,1)
  const selected=generate(asset,[asset,peer])
  assert.equal(selected.peer,peer.id)
  assert.equal(selected.rows[selected.cut-1].x[2],null)
  assert.equal(selected.rows[selected.cut].x[2],null)
  const check=walkForward(selected.rows,selected.cut,selected.cut+1)[0]
  assert.equal(check.imputed,true)
  const training=selected.rows.slice(0,selected.cut-1)
  const fitted=fitStrategy(training,selected.rows[selected.cut].x)
  close(fitted.features[2],training.reduce((s,r)=>s+r.x[2],0)/training.length)
  close(check.prediction,fitted.prediction)
  const shifted={...peer,moves:peer.moves.map(m=>({...m,time:m.time+1,start:m.start+1}))}
  assert.equal(generate(asset,[asset,shifted]).alternatives.length,1)
})

test('Projection gives a convex predictor even when the unconstrained slope would exceed one',()=>{
  const training=Array.from({length:24},(_,i)=>({
    actual:i%2?9:1,x:i%2?[6,6,6]:[4,4,4]
  }))
  const model=fitStrategy(training,[0,3,7])
  const total=model.weights.reduce((s,w)=>s+w,0)
  assert.ok(model.weights.every(w=>w>=0))
  close(total,1)
  assert.equal(model.baseline,5)
  close(model.prediction,model.baseline*(1-total)+model.features.reduce((s,x,j)=>s+x*model.weights[j],0))
  close(model.prediction,model.intercept+model.weights.reduce((s,w,j)=>s+w*(model.features[j]-model.center[j]),0))
  const flat=fitStrategy(training.map(()=>({actual:2,x:[2,2,2]})),[10,20,30])
  assert.deepEqual(flat.weights,[0,0,0])
  assert.equal(flat.prediction,2)
  assert.throws(()=>fitStrategy(training.slice(0,23),[0,0,0]))
  assert.throws(()=>fitStrategy(training.map(r=>({...r,x:[1,1,null]})),[0,0,0]))
  assert.deepEqual(errors([{actual:1,prediction:2,baseline:4},{actual:3,prediction:3,baseline:2}]),
    {mae:0.5,reference:2,gain:1.5})
})

test('Market screen refuses stale, cached, future, unit-mismatched and discontinuous observations',()=>{
  const points=Array.from({length:140},(_,i)=>[now+(i-139)*hour,100+i])
  const feed={id:15,label:'BTC/USD · Coinbase',unit:'USD',kind:'close',status:'ok',points}
  const item={id:'WTI',unit:'USD/tønde',source:'EIA',cached:false,
    points:points.map(([t,v])=>[now-(now-t)*24,v])}
  const select=(btc,oil=item,at=now)=>availableMarkets({status:{now:at,feeds:[btc]},
    energy:{groups:{energySpot:{attempted:now-50,success:now-10,items:[oil]}}}})
  const btc=changes=>select({...feed,...changes}).find(m=>m.id==='btc')
  assert.equal(btc({}).moves.length,139)
  for(const changes of [{unit:'EUR'},{status:'error'},{points:points.slice(0,-3)},
    {points:points.filter((_,i)=>i!==70)},{points:[...points,[now+hour,100]]},
    {points:[...points.slice(0,-1),[now,0]]}])assert.ok(btc(changes).reason)
  assert.equal(select(feed).find(m=>m.id==='wti').moves.length,139)
  assert.ok(select(feed,{...item,cached:true}).find(m=>m.id==='wti').reason)
  assert.ok(select(feed,item,now+11*day).find(m=>m.id==='wti').reason)
})
