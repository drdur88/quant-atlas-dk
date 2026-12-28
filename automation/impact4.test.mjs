import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fromPortWatch,updateImpact} from './impact4-data.mjs'
import {fetchPassages,fetchPorts} from './feeds/ports.mjs'
import {marketComparison,correlation,explain,day,dayKey,duration,firstIndex,validate,change} from '../geo-impact-model.mjs'

const seed=()=>JSON.parse(readFileSync(new URL('../history/impact.json',import.meta.url)))
const base=()=>Array.from({length:duration},(_,i)=>[i%3+1,2,3,4,5])
const end=duration-1
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
const rising=days=>days.map((v,i)=>i>firstIndex-7&&i<=firstIndex?[v[0]+30,...v.slice(1)]:v)

test('Each traffic window has a prior 12-week baseline, exact drivers and no future leakage',()=>{
  const counts=rising(base())
  const report=explain(counts,firstIndex)
  assert.equal(report.count,91)
  assert.equal(report.complete,12)
  assert.equal(report.flag,true)
  assert.equal(report.drivers[0].name,'Containerskibe')
  close(report.drivers.reduce((v,d)=>v+d.diff,0),report.delta)
  close(report.delta/report.sigma,report.score)
  const inside=v=>Math.abs((report.current+v-report.typical)/report.sigma)<2.5
  assert.ok(report.correction<0&&inside(report.correction)&&!inside(report.correction+1))
  counts.fill(null,firstIndex+1)
  assert.deepEqual(explain(counts,firstIndex),report)
  assert.throws(()=>explain(counts,firstIndex-1))
})
test('Recorded zero is a value. Missing days, low traffic and invariant reference volumes block scoring',()=>{
  const days=base()
  days.fill([0,0,0,0,0],end-6)
  assert.equal(explain(days,end).current,0)
  assert.equal(explain(days,end).flag,true)
  assert.ok(explain(days,end).correction>0)
  days[end]=null
  assert.equal(explain(days,end).current,null)
  for(const sample of [days,days.with(end,4).with(end-8,null),Array(duration).fill(5),Array(duration).fill(0)]){
    assert.equal(explain(sample,end).score,null)
    assert.equal(explain(sample,end).flag,false)
  }
  assert.equal(explain(days.with(end,3),end).drivers.length,0)
  assert.equal(change(2,0),null)
})
test('Compare weekly changes using only sufficiently fresh past closes and complete pairs',()=>{
  const report=explain(rising(base()),firstIndex)
  const prices=Array.from({length:duration},(_,i)=>i*i+1)
  prices.fill(null,firstIndex-2,firstIndex+1)
  const market=marketComparison(report,prices,firstIndex)
  assert.equal(market.a.i,firstIndex-3)
  assert.equal(market.pairs,12)
  assert.equal(market.b.i,firstIndex-7)
  prices.fill(1000,firstIndex+1)
  assert.deepEqual(marketComparison(report,prices,firstIndex),market)
  prices[firstIndex-3]=null
  assert.equal(marketComparison(report,prices,firstIndex).y,null)
  const pairs=Array.from({length:12},(_,x)=>({x,y:-3*x}))
  assert.equal(correlation(pairs),-1)
  assert.equal(correlation(pairs.slice(0,7)),null)
  assert.equal(correlation(pairs.map(p=>({...p,x:1}))),null)
  assert.equal(marketComparison(report,[],firstIndex).r,null)
})
test('Append days, leave missing dates empty, keep classes only when reconciled, ignore stale readings',()=>{
  const data=seed(),id='chokepoint1',t=Date.parse(data.end)
  const row={id,date:dayKey(t+16*day),points:Array(14).fill(5),types:Array(14).fill([1,1,1,1,1])}
  row.types[13]=[1,2,1,1,1]
  const input={world:{passages:{items:[row]}},status:{now:t+16*day,feeds:[{id:11,points:[[t+16*day,90],[t+17*day,95]]}]}}
  const shifted=updateImpact(data,input)
  assert.equal(shifted.series[id][end-14],null)
  assert.equal(shifted.series[id][end-15],null)
  assert.deepEqual(shifted.series[id][end-16],data.series[id][end])
  assert.deepEqual(shifted.series[id][end-1],[1,1,1,1,1])
  assert.equal(shifted.series[id][end],5)
  assert.equal(shifted.prices[11][end],90)
  row.cached=true;row.points.fill(8)
  assert.deepEqual(updateImpact(shifted,input),shifted)
  assert.throws(()=>validate({...data,series:{[id]:Array(duration).fill([1,-1,2,3,4])}}))
})
const header='date,year,month,day,portid,n_total,n_container,n_dry_bulk,n_general_cargo,n_roro,n_tanker'
const table=Array.from({length:14},(_,i)=>{
  const d=dayKey(Date.now()-(14-i)*day)
  return [d.replaceAll('-','/'),...d.split('-'),'chokepoint1',i,i,0,0,0,0].join(',')
})
test('PortWatch seed and public CSV fallback agree, even with zero totals and reversed rows',async()=>{
  const raw=[header,...table.toReversed()].join('\n')
  const rows=await fetchPassages(async(url,opts)=>opts?.linesMatching?raw:'{"error":{"code":429}}')
  assert.equal(rows.length,1)
  const archive=fromPortWatch(raw,rows[0].date)
  assert.deepEqual(archive.series.chokepoint1.slice(-14),rows[0].types)
  assert.equal(rows[0].points[0],0)
  assert.equal(rows[0].value,70)
  assert.throws(()=>fromPortWatch(raw+'\n'+table[0],rows[0].date))
})
test('The primary JSON feed retains valid breakdowns only and preserves port import totals',async()=>{
  const features=table.map((row,i)=>({attributes:{
    date:row.slice(0,10).replaceAll('/','-'),portid:'chokepoint1',n_total:i,n_container:i||null,
    n_dry_bulk:0,n_general_cargo:0,n_roro:0,n_tanker:0}}))
  const [site]=await fetchPassages(async()=>JSON.stringify({features}))
  assert.equal(site.types[0],null)
  assert.deepEqual(site.types[13],[13,0,0,0,0])
  for(const {attributes:a} of features){a.portid='port1114';a.import=2.5}
  const [port]=await fetchPorts(async()=>JSON.stringify({features}))
  assert.equal(port.types,undefined)
  assert.equal(port.value,17.5)
})
test('Published impact archive covers every strait and has supported market history',()=>{
  const archive=validate(seed())
  assert.equal(Object.keys(archive.series).length,28)
  assert.ok(archive.prices[11].some(Number.isFinite))
  for(const series of Object.values(archive.series)){
    assert.equal(explain(series,end).past.length,13)
  }
})
