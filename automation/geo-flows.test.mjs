import test from 'node:test'
import assert from 'node:assert/strict'
import {goods,parseTrade,refreshTrade,tradeSource,tradeURL,yearAgo} from '../geo-flows-data.mjs'
import {snapshot} from '../geo-flows-snapshot.mjs'
import {corridors,impact,miles,tradeRows} from '../geo-flows-model.mjs'

test('Statbank snapshot keeps the reported denominator, units, direction and same-month comparison',()=>{
  const results=tradeRows(null)
  assert.equal(results.total,85975333)
  assert.equal(results.rows[0].id,'DE')
  assert.equal(results.rows[0].value,16423190)
  assert.equal(results.rows[0].previous,16092887)
  assert.equal(results.rows[0].share,16423190/85975333*100)
  assert.equal(tradeRows(snapshot,'TOT','2').rows.find(p=>p.id==='DE').value,12152791)
  assert.equal(tradeRows(snapshot,'33','2',true).rows.find(p=>p.id==='DE').value,168181)
  assert.equal(yearAgo('2026M10'),'2025M10')
  assert.throws(()=>tradeURL('2026M13'))
  assert.ok(results.rows.every((p,i)=>Number.isFinite(p.lat)&&p.share>0&&(!i||results.rows[i-1].value>=p.value)))
  assert.ok(results.rows.reduce((s,p)=>s+p.value,0)<results.total)
  assert.equal(tradeSource({period:'2026M12',items:[]}),snapshot)
})

function fixture(){
  const dim={
    SITC:goods.map(g=>g[0]),LAND:snapshot.items.map(row=>row[0]),
    INDUD:['1','2'],UHBEGREB:['GP'],ContentsCode:['SITC2R4'],Tid:['2025M10','2026M10']
  }
  const dimension={id:Object.keys(dim),size:Object.values(dim).map(v=>v.length)}
  for(const [key,codes] of Object.entries(dim)){
    dimension[key]={category:{index:Object.fromEntries(codes.map((k,i)=>[k,i]).reverse())}}
  }
  dimension.ContentsCode.category.unit={SITC2R4:{base:'1.000 kr.'}}
  const value=goods.flatMap((_,i)=>snapshot.items.flatMap(row=>[2,1,4,3].map(offset=>row[4*i+offset])))
  return {dataset:{source:'Danmarks Statistik',updated:snapshot.updated,dimension,value}}
}
test('JSON-stat decoding uses explicit indices and rejects missing cells or a different unit',()=>{
  const raw=fixture()
  assert.deepEqual(parseTrade(raw,snapshot.period).items.reverse(),snapshot.items)
  raw.dataset.value[0]=null
  assert.throws(()=>parseTrade(raw,snapshot.period))
  const other=fixture()
  other.dataset.dimension.ContentsCode.category.unit.SITC2R4.base='EUR'
  assert.throws(()=>parseTrade(other,snapshot.period))
})
test('Daily refresh caches complete observations and retains them on failed or older responses',async()=>{
  const now=Date.UTC(2026,11,28),old={...snapshot,success:now-86400000}
  const good=await refreshTrade(old,async url=>url.includes('tableinfo')?
    {variables:[{id:'Tid',values:[{id:snapshot.period}]}]}:fixture(),now)
  assert.equal(good.success,now)
  assert.equal(good.cached,false)
  assert.equal(await refreshTrade(good,async()=>assert.fail(),now+5),good)
  for(const read of [async()=>{throw Error('offline')},async()=>({variables:[{id:'Tid',values:[{id:'2026M09'}]}]})]){
    const fallback=await refreshTrade(good,read,good.due)
    assert.equal(fallback.success,now)
    assert.equal(fallback.cached,true)
    assert.deepEqual(fallback.items,good.items)
  }
})
test('Each maritime itinerary connects the same endpoints via a strictly longer detour',()=>{
  assert.ok(Math.abs(miles([[0,0],[1,0]])-60.04)<.01)
  for(const [id,c] of Object.entries(corridors)){
    assert.deepEqual(c.normal[0],c.detour[0])
    assert.deepEqual(c.normal.at(-1),c.detour.at(-1))
    assert.ok(c.normal.some(p=>String(p)===String(c.blocked)))
    assert.ok(!c.detour.some(p=>String(p)===String(c.blocked)))
    const v=impact(id,140)
    assert.ok(v.extra>0)
    assert.equal(v.extra,v.hours*16)
  }
})
test('Scenario conserves affected passages and separates waiting from sailing time',()=>{
  const id='chokepoint1',v=impact(id,140,{closed:50,days:10,divert:80})
  assert.equal(v.affected,100)
  assert.equal(v.rerouted,80)
  assert.equal(v.waiting,20)
  assert.equal(v.vesselDays,80*v.hours/24+20*5)
  assert.equal(impact(id,140,{closed:0}).vesselDays,0)
  assert.equal(impact(id,140,{divert:0}).vesselDays,490)
  assert.equal(impact(id,140,{knots:8}).hours,2*v.hours)
  assert.equal(impact(id,null).vesselDays,null)
  assert.equal(impact(id,0).vesselDays,0)
  assert.throws(()=>impact(id,20,{knots:0}))
  assert.throws(()=>impact(id,20,{closed:101}))
  assert.throws(()=>impact('constructor',10))
})
