// A run records the published market series exactly as seen at status.now.
// News, papers, energy and other raw files are versioned by the same Git commit.
import {readFile, writeFile, rename, rm} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {snapshotAt, diffPoints} from '../history-store.mjs'

const validTime = t => Number.isSafeInteger(t) && Math.abs(t) <= 8640000000000000
function normalize(status, detailed) {
  if (!validTime(status?.now) || !Array.isArray(status.feeds) || !status.feeds.length)
    throw new Error('Ugyldigt dataudtræk')
  const ids = new Set()
  const feeds = status.feeds.map(feed => {
    const {id, label, unit, points, success = null, status: state = 'ok'} = feed
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id) || typeof label !== 'string' ||
      typeof unit !== 'string' || typeof state !== 'string' || !(success === null || validTime(success)) ||
      !Array.isArray(points)) throw new Error('Ugyldig serie ' + id)
    ids.add(id)
    const sorted = points.map(row => {
      if (!Array.isArray(row) || !validTime(row[0]) || !Number.isFinite(row[1]))
        throw new Error('Ugyldig observation i serie ' + id)
      return [row[0], row[1]]
    }).sort((a,b) => a[0]-b[0])
    if (sorted.some(([t],i) => i && t === sorted[i-1][0]))
      throw new Error('Gentaget tidspunkt i serie ' + id)
    const meta={}
    if(detailed)for (const field of ['kind','seriesType']) if(typeof feed[field]==='string')meta[field]=feed[field]
    return {id,label,unit,...meta,status:state,success,points:sorted}
  }).sort((a,b) => a.id-b.id)
  return {now:status.now, feeds}
}

// Consecutive observations with the same interval form one lossless block.
// [first timestamp, actual interval in ms, value, ...]. No interpolation.
function pack(points) {
  const blocks = []
  for (let i=0; i<points.length;) {
    const [first, value] = points[i++]
    const step = i < points.length ? points[i][0] - first : 0
    const block = [first,step,value]
    while (i < points.length && points[i][0] - points[i-1][0] === step)
      block.push(points[i++][1])
    blocks.push(block)
  }
  return blocks
}

function delta(before, after) {
  const old = new Map((before?.feeds || []).map(f=>[f.id,f]))
  const changes = []
  for (const feed of after.feeds) {
    const {id,label,unit,status,success,points} = feed
    const prev = old.get(id)
    old.delete(id)
    if (!prev || label !== prev.label || unit !== prev.unit || feed.kind!==prev.kind || feed.seriesType!==prev.seriesType) {
      // A definition change starts a fresh series, never a cross-unit revision.
      const meta={}
      for (const field of ['kind','seriesType']) if(typeof feed[field]==='string')meta[field]=feed[field]
      changes.push({id,label,unit,...meta,status,success,blocks:pack(points)})
      continue
    }
    const {added,revised,removed} = diffPoints(prev.points, points)
    const patch = {id}
    if (status !== prev.status) patch.status = status
    if (success !== prev.success) patch.success = success
    if (added.length || revised.length)
      patch.blocks = pack([...added,...revised].sort((a,b) => a[0]-b[0]))
    if (removed.length) patch.remove = removed.map(p => p[0])
    if (Object.keys(patch).length>1) changes.push(patch)
  }
  for (const id of old.keys()) changes.push({id,drop:true})
  return {at:after.now,changes}
}

function trim(archive, count) {
  const runs = archive.runs.slice(count)
  // Rebase at the first retained timestamp so the pack stays self-contained.
  runs[0] = delta(null,snapshotAt(archive,runs[0].at))
  return {version:1,runs}
}

export function buildArchive(previous, results, {limit=240, maxBytes=3_000_000, detailed=false}={}) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(maxBytes) || maxBytes < 1)
    throw new RangeError('Ugyldig arkivgrænse')
  const series = normalize(results.status,detailed)
  const archive = previous ?? {version:1,runs:[]}
  const before = snapshotAt(archive, Infinity)
  if (before && series.now < before.now) throw new RangeError('Arkivtiden går baglæns')
  const next = delta(before,series)
  if (before && series.now === before.now) {
    if (next.changes.length) throw new Error('Modstridende udtræk på samme tidspunkt')
    return archive
  }
  let result = {version:1,runs:[...archive.runs,next]}
  if (result.runs.length > limit) result = trim(result,result.runs.length-limit)
  while (Buffer.byteLength(JSON.stringify(result))+1 > maxBytes) {
    if (result.runs.length===1) throw new RangeError('Et udtræk overskrider arkivets størrelsesgrænse')
    result = trim(result, Math.ceil(result.runs.length / 5))
  }
  return result
}

// Pass {previous, path:null} to supply the prior archive and handle storage elsewhere.
export async function archiveSnapshot(results, options={}) {
  if (typeof options==='string') options = {path:options}
  let {path='archive.json',previous} = options
  if (path && previous===undefined) {
    try { previous = JSON.parse(await readFile(path,'utf8')) }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const next = buildArchive(previous,results,options)
  if (path) {
    const tmp = path + '.' + randomUUID() + '.tmp'
    try {
      await writeFile(tmp,JSON.stringify(next)+'\n',{flag:'wx'})
      await rename(tmp,path)
    } finally { await rm(tmp,{force:true}) }
  }
  return next
}
