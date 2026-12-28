import test from 'node:test'
import assert from 'node:assert/strict'
import {guardData} from './agents/data-guardian.mjs'

const hour = 3600000, now = Date.UTC(2026, 11, 28, 12)
const feed = (id, fields = {}) => ({id, unit:'USD', status:'ok', points:[[now, 52]], maxAge:1, ...fields})
const check = (feeds, prior) => guardData({snapshot:{now, feeds},
  previous:prior && {now, feeds:prior}, now})
const codes = report => report.findings.map(row => row.code)

test('Data Guardian rejects broken snapshots and ambiguous feed IDs', () => {
  for (const snapshot of [null, {}, {now, feeds:[]}, {now:NaN, feeds:[feed(1)]}]) {
    assert.deepEqual(codes(guardData({snapshot, now})), ['invalid_snapshot'])
  }
  assert.deepEqual(codes(check([null, feed(1), feed(1)])), ['feed_id', 'feed_id'])
  assert.deepEqual(codes(check([feed(1, {unit:''}), feed(2, {status:'unknown'})])), ['missing_unit', 'feed_status'])
  assert.deepEqual(codes(check([feed(1)], [feed(1), feed(2)])), ['missing_feed'])
})

test('Data Guardian validates observations, preserves units and does not echo arbitrary text', () => {
  for (const points of [null, [null], [[now, NaN]], [[now, null]], [[now, '1']], [[now, 3, 5]],
    [[now + 1, 2]], [[now, 1], [now, 2]], [[now, 1], [now - 1, 2]]]) {
    const report = check([feed(1, {points})])
    assert.deepEqual(codes(report), ['invalid_points'])
    assert.equal(report.findings[0].severity, 'critical')
  }
  const result = check([feed(1, {unit:'private-name'})], [feed(1)])
  assert.deepEqual(codes(result), ['unit_change'])
  assert.doesNotMatch(JSON.stringify(result), /private-name/)
  assert.deepEqual(codes(check([feed(1, {points:[]})])), ['lost_latest'])
  assert.deepEqual(codes(check([feed(1, {points:[[now - 1, 4]]})], [feed(1)])), ['lost_latest'])
})

test('Snapshot age, observation age and hourly gaps are separate. Access errors stay with Source Engineer', () => {
  const snapshot = {now, feeds:[feed(1)]}
  assert.deepEqual(codes(guardData({snapshot, now:now + 30 * hour})), ['old_snapshot'])
  assert.deepEqual(codes(guardData({snapshot, now:now - hour})), ['snapshot_clock'])
  assert.deepEqual(codes(guardData({snapshot, now, previous:{...snapshot, now:now+1}})), ['snapshot_clock'])
  const result = check([
    feed(1, {points:[[now - 25 * hour, 3]]}),
    feed(2, {status:'stale'}),
    feed(3, {kind:'close', points:[[now - 2*hour, 10], [now, 1]]}),
    feed(4, {status:'key', points:[]}),
    feed(5, {status:'error', points:[[now - 34*hour, 1]]})
  ])
  assert.deepEqual(codes(result), ['stale_series', 'stale_series', 'hourly_gaps'])
  assert.equal(result.metrics.stale, 2)
  assert.equal(result.metrics.gaps, 1)
  assert.ok(result.findings.every(f => f.severity === 'warning' && f.agent === 'Data Guardian'))
})

test('Revisions can update forecasts while the first UNRATE release stays immutable', () => {
  const previous = [feed(24), feed(88)]
  const {metrics, findings} = check(previous.map(row => ({...row, points:[[now, 3]]})), previous)
  assert.equal(metrics.revised, 2)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].code, 'first_release_changed')
  assert.equal(findings[0].severity, 'critical')
  assert.equal(findings[0].feedId, 24)
})

test('Isolation Forest fits on history only, is reproducible and never blocks on a large change', () => {
  const points = Array.from({length:100}, (_, i) => [now - (99 - i) * hour, 100 + i % 7])
  const normal = check([feed(11, {points})])
  assert.equal(normal.metrics.models, 1)
  assert.deepEqual(normal.findings, [])
  const anomalous = [...points.slice(0, -1), [now, 600]]
  const input = [feed(11, {points:anomalous})]
  const before = structuredClone(input)
  const report = check(input)
  assert.deepEqual(codes(report), ['isolated_jump'])
  assert.equal(report.findings[0].severity, 'warning')
  assert.deepEqual(check(input), report)
  assert.deepEqual(input, before)
  // The target exceeds every split in these trees. Its magnitude cannot
  // influence any learned split, even when increased by a factor of 100.
  assert.deepEqual(check([feed(11, {points:[...anomalous.slice(0, -1), [now, 60000]]})]), report)
  const excluded = check([
    feed(84, {points:anomalous}), feed(88, {points:anomalous}), feed(96, {points:anomalous, seriesType:'reference'}),
    feed(7, {points:anomalous.slice(-55)}), feed(10, {points:anomalous.slice(0,-2).concat([[now, 600]])}),
    feed(22, {points:anomalous.map(([t]) => [t, 0])})
  ])
  assert.equal(excluded.metrics.models, 0)
  assert.deepEqual(excluded.findings, [])
})
