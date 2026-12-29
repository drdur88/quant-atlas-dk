import {get} from './engine.mjs'

const hour = 3600000
const read = row => ({
  items: JSON.parse(row?.payload || '[]'),
  attempted: row?.attempted || null,
  success: row?.success || null,
  due: row?.due || 0
})

export async function collectionStatus(db, periods) {
  const keys = Object.keys(periods)
  const rows = await db.prepare('SELECT * FROM world_cache WHERE key IN (' + keys.map(() => '?').join(',') + ')').bind(...keys).all()
  return Object.fromEntries(keys.map(key => [key, read(rows.results.find(row => row.key === key))]))
}

export async function refreshCollections(db, run, periods, merge, retryPeriods={}) {
  const now = Date.now()
  const jobs = Object.keys(periods).filter(key => run[key])
  const updates = await Promise.all(jobs.map(async key => {
    const claim = await db.prepare(`INSERT INTO world_cache (key,attempted,due) VALUES(?,?,?)
      ON CONFLICT(key) DO UPDATE SET attempted=excluded.attempted,due=excluded.due
      WHERE world_cache.due<=?`).bind(key, now, now + 120000, now).run()
    if (!claim.meta.changes) return null
    const old = read(await db.prepare('SELECT * FROM world_cache WHERE key=?').bind(key).first())
    let valid = []
    try {
      valid = merge(key, [], Date.now(), await run[key](get))
    } catch {
      // Keep the previous successful snapshot until this source recovers.
    }
    const items = valid.length ? merge(key, old.items, Date.now(), valid) : old.items
    const success = valid.length ? Date.now() : old.success
    const due = Date.now() + (valid.length ? periods[key] : (retryPeriods[key]??Math.min(periods[key], hour)))
    const saved = await db.prepare('UPDATE world_cache SET success=?,due=?,payload=? WHERE key=? AND attempted=?')
      .bind(success, due, JSON.stringify(items), key, now).run()
    return saved.meta.changes ? {key, attempted: now, received: valid.length, stored: items.length} : null
  }))
  return {updates: updates.filter(Boolean)}
}
