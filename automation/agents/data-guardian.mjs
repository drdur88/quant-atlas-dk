import {knowledge} from './knowledge.mjs'
const policy=knowledge.dataGuardian
import {qualityOf, snapshotWarning} from '../../radar-quality.mjs'

const day = 86400000
const earliest = Date.UTC(1850, 0, 1)
const statuses = new Set(['ok', 'stale', 'error', 'key', 'pending', 'manual'])
const validId = id => Number.isSafeInteger(id) && id >= 0
const validSnapshotTime = t => Number.isSafeInteger(t) && t > 0

// status.json contains elapsed observations only, including the valid hours of
// the weather forecasts. Day-ahead offers in energy.json use a separate clock.
function validSeries(points, at) {
  return Array.isArray(points) && points.every((p, i) =>
    Array.isArray(p) && p.length === 2 &&
    Number.isSafeInteger(p[0]) && p[0] >= earliest && p[0] <= at &&
    Number.isFinite(p[1]) && (!i || p[0] > points[i - 1][0]))
}

// A local Isolation Forest. Each random tree sees only historical vectors.
// Grow just the branch leading to the new observation, since all other branches
// are irrelevant to its path length. c(n) = 2 * (H(n) - 1) accounts for ties.
const sampleSize = policy.isolationSampleSize, trees = policy.isolationTrees
const c = [0, 0]
for (let n = 2; n <= sampleSize; n++) c[n] = c[n - 1] + 2 / n
function isolationScore(history, target) {
  let seed = 0x4a61734b
  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
  let paths = 0
  for (let tree = 0; tree < trees; tree++) {
    const pool = history.slice()
    for (let i = 0; i < sampleSize; i++) {
      const j = i + Math.floor(random() * (pool.length - i))
      const tmp = pool[i]
      pool[i] = pool[j]
      pool[j] = tmp
    }
    let rows = pool.slice(0, sampleSize), depth = 0
    while (rows.length > 1 && depth < Math.ceil(Math.log2(sampleSize))) {
      const first = random() < 0.5 ? 0 : 1
      const axis = [first, 1 - first].find(k => rows.some(r => r[k] !== rows[0][k]))
      if (axis === undefined) break
      const values = rows.map(r => r[axis])
      const min = Math.min(...values)
      const split = min + random() * (Math.max(...values) - min)
      rows = rows.filter(r => (r[axis] <= split) === (target[axis] <= split))
      depth++
    }
    paths += depth + c[rows.length]
  }
  return 2 ** (-paths / trees / c[sampleSize])
}

function median(values) {
  return values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
}
function checkJump(points) {
  if (points.length < 56) return null
  const recent = points.slice(-150)
  const intervals = recent.slice(1, -1).map(([t], i) => t - recent[i][0])
  if (recent.at(-1)[0] - recent.at(-2)[0] > 1.5 * median(intervals)) return null
  // Feature windows never look ahead. Exclude the last vector from fitting.
  const history = recent.slice(5).map(([, value], i) => [
    Math.abs(value - recent[i + 4][1]),
    Math.abs(value - median(recent.slice(i, i + 5).map(p => p[1])))
  ])
  if (history.some(row => !row.every(Number.isFinite))) return null
  const target = history.pop()
  const steps = history.map(r => r[0])
  if (median(steps) === 0) return null
  const score = isolationScore(history, target)
  // Rare jumps can reflect genuine news. Require both isolation and a change
  // far outside the historic range, then request review without blocking.
  return {score, review: score >= policy.anomalyThreshold && target[0] > policy.jumpMultiplier * Math.max(...steps)}
}

export function guardData({snapshot, previous, now = Date.now()}) {
  const findings = []
  const metrics = {feeds: 0, points: 0, stale: 0, gaps: 0, revised: 0, missing: 0, models: 0}
  function report(severity, code, message, action, feedId) {
    findings.push({agent: 'Data Guardian', severity, code, message, action,
      ...(feedId === undefined ? {} : {feedId})})
  }
  const at = snapshot?.now
  if (!validSnapshotTime(at) || !Array.isArray(snapshot.feeds) || !snapshot.feeds.length) {
    report('critical', 'invalid_snapshot', 'Udtrækket mangler tid eller dataserier.',
      'Kontrollér status.json og gendan det seneste gyldige udtræk.')
    return {findings, metrics}
  }
  const warning = snapshotWarning(at, now)
  if (at > now + policy.snapshotSkewMinutes * 60000 || at < previous?.now) {
    report('critical', 'snapshot_clock', 'Udtrækkets tid ligger i fremtiden eller før sidste udtræk.',
      'Kontrollér UTC-tid og rækkefølgen af kørslerne.')
  } else if (warning) {
    report('warning', 'old_snapshot', warning, 'Kontrollér den seneste planlagte opdatering.')
  }

  const prior = new Map()
  if (Array.isArray(previous?.feeds)) {
    for (const feed of previous.feeds) if (validId(feed?.id)) prior.set(feed.id, feed)
  }
  const seen = new Set()
  for (const feed of snapshot.feeds) {
    const id = feed?.id
    if (!validId(id) || seen.has(id)) {
      report('critical', 'feed_id', 'En serie mangler et gyldigt eller entydigt nummer.',
        'Kontrollér registreringen i automation/feeds/engine.mjs.', validId(id) ? id : undefined)
      continue
    }
    seen.add(id)
    metrics.feeds++
    const {points, unit, status, maxAge} = feed
    const old = prior.get(id)
    const issue = (severity, code, message, action) => report(severity, code, message, action, id)
    if (!statuses.has(status)) {
      issue('critical', 'feed_status', 'Serien har ukendt status.', 'Kontrollér kildens status i dataudtrækket.')
    }
    if (typeof unit !== 'string' || !unit.trim()) {
      issue('critical', 'missing_unit', 'Måleenheden mangler.', 'Angiv den dokumenterede enhed i kildens opsætning.')
    } else if (old?.unit && unit !== old.unit) {
      // Refresh normally merges the old series into the new one. Changing the
      // label alone would silently reinterpret prices across the entire window.
      issue('critical', 'unit_change', 'Måleenheden er ændret under samme serienummer.',
        'Kontrollér omregningen og migrér historikken, eller brug et nyt serienummer.')
    }
    if (!validSeries(points, at)) {
      issue('critical', 'invalid_points', 'Serien har ugyldige værdier, dubletter eller tidsfejl.',
        'Kontrollér talformat og UTC-tider. Hver tid skal forekomme én gang i stigende orden.')
      continue
    }
    metrics.points += points.length
    const last = points.at(-1)?.[0]
    const before = Array.isArray(old?.points) ? old.points : []
    if ((!points.length && (status === 'ok' || before.length)) || last < before.at(-1)?.[0]) {
      issue('critical', 'lost_latest', 'Seneste observation er forsvundet, eller en aktiv serie er tom.',
        'Bevar seneste gyldige observation ved fejl og kontrollér sammenfletningen.')
      continue
    }
    // Normal revisions, such as a changed weather forecast or revised GDP, are
    // counted but do not trigger a fault. UNRATE first releases are immutable.
    if (before.length && validSeries(before, previous.now)) {
      const byTime = new Map(before)
      const revisions = points.filter(([t, v]) => byTime.has(t) && byTime.get(t) !== v).length
      metrics.revised += revisions
      if (id === 24 && revisions) {
        issue('critical', 'first_release_changed', 'Et allerede udgivet første ledighedstal er ændret.',
          'Sammenlign de daterede ALFRED-udgivelser og bevar det oprindelige tal.')
      }
    }
    // Fetch failures and missing credentials belong to Source Engineer.
    if (status !== 'ok' && status !== 'stale') continue
    if (!Number.isFinite(maxAge) || maxAge <= 0) {
      issue('warning', 'missing_age_limit', 'Serien mangler en gyldig aldersgrænse.',
        'Angiv maxAge i dage ud fra udgivelsesrytmen.')
    }
    if (status === 'stale' || (maxAge > 0 && at - last > maxAge * day)) {
      metrics.stale++
      issue('warning', 'stale_series', 'Serien er markeret som forældet eller har overskredet sin aldersgrænse.',
        'Sammenhold seneste observation med udgivelseskalenderen.')
    }
    if (feed.kind === 'close') {
      const {gaps} = qualityOf(feed, {now: at})
      if (gaps) {
        metrics.gaps += gaps
        issue('warning', 'hourly_gaps', 'Der er brud i rækken af timelukninger.',
          'Hent de manglende timer fra børsen. Undlad at interpolere handelspriser.')
        continue
      }
    }
    if (status !== 'ok' || !(maxAge > 0) || at - last > maxAge * day ||
        feed.seriesType === 'reference' || feed.insight?.state === 'reference' ||
        feed.kind === 'forecast' || id === 84 || id === 88) continue
    const model = checkJump(points)
    if (model) {
      metrics.models++
      if (model.review) issue('warning', 'isolated_jump',
        'Isolation Forest finder et usædvanligt spring med en score på ' + model.score.toFixed(2).replace('.', ',') + '.',
        'Sammenlign med den oprindelige udgivelse og kontrollér skalering, før tallet fortolkes.')
    }
  }
  for (const id of prior.keys()) if (!seen.has(id)) {
    metrics.missing++
    report('warning', 'missing_feed', 'En tidligere serie mangler helt i udtrækket.',
      'Kontrollér om kilden er planmæssigt udfaset eller skal genindsættes.', id)
  }
  return {findings, metrics}
}
