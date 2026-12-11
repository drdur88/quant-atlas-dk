import test from 'node:test'
import assert from 'node:assert/strict'
import {qualityOf,updateReliability,checkedFeeds,splitHorizon,snapshotWarning} from '../radar-quality.mjs'
import {mapScores,ranked} from '../radar-data.mjs'
import {makeBrief} from './brief.mjs'

const hour=3600000,day=24*hour,now=Date.UTC(2026,11,11)
function series(id,step,extra={}){
  return {id,status:'ok',label:'Series '+id,unit:'Test',maxAge:3,attempted:now,success:now+50,
    points:Array.from({length:80},(_,i)=>[now-(79-i)*step,Math.sin(i/4)+i]),...extra}
}
test('Cadence separates intraday and daily observations from lower frequencies',()=>{
  const feeds=[series(11,hour),series(13,day),series(14,7*day),series(23,30*day)]
  const status={now,feeds}
  assert.deepEqual(feeds.map(f=>qualityOf(f,status).period),['intraday','daily','weekly','monthly'])
  const {fast,slow}=splitHorizon(ranked(status))
  assert.deepEqual(fast.map(f=>f.id).sort(),[11,13])
  assert.deepEqual(slow.map(f=>f.id).sort(),[14,23])
  assert.deepEqual(mapScores(status,'fast').find(x=>x.id==='rd-dk').rows.map(f=>f.id),[13])
  assert.deepEqual(mapScores(status,'slow').find(x=>x.id==='rd-dk').rows.map(f=>f.id),[23])
})
test('Data quality is evaluated at the snapshot. Its own age is a separate warning.',()=>{
  const feed=series(13,day)
  assert.equal(qualityOf(feed,{now}).ready,true)
  assert.equal(qualityOf(feed,{now:now+4*day}).state,'Forældet')
  assert.equal(snapshotWarning(now,now+hour),'')
  assert.match(snapshotWarning(now,now+7*hour),/7 t\./)
  assert.match(snapshotWarning(now,now-hour),/tidspunktet/)
})
test('Automatic suggestions and map ignore invalid, stale, gapped and reference feeds',()=>{
  const broken=series(11,hour,{kind:'close'})
  broken.points.splice(-9,1)
  const future=series(14,day)
  future.points.at(-1)[0]+=hour
  const feeds=[broken,series(13,day,{seriesType:'reference'}),future,series(23,day,{status:'stale'})]
  const status={now,feeds}
  assert.equal(qualityOf(broken,status).gaps,1)
  assert.equal(qualityOf(future,status).state,'Ugyldige observationer')
  assert.deepEqual(checkedFeeds(status),[])
  assert.deepEqual(mapScores(status),[])
  assert.equal(makeBrief({status,papers:{items:[]}}).tested,0)
})
test('Availability ignores cache reads and retains only the last 30 distinct attempts',()=>{
  let last={feeds:[]}
  for(let i=0;i<41;i++){
    const s={feeds:[series(11,hour,{attempted:now+i,success:now+i,status:i%2?'error':'ok'})]}
    s.reliability=updateReliability(last,s)
    assert.deepEqual(updateReliability(s,s),s.reliability)
    last=s
  }
  const q=qualityOf(last.feeds[0],last)
  assert.equal(q.attempts,30)
  assert.equal(q.successes,15)
  assert.equal(last.reliability[11][0][0],now+11)
  assert.equal(qualityOf(series(14,hour,{success:now-1}),{}).successes,0)
})
