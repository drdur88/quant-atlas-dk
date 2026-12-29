// Rehydrate only the public snapshot into a disposable SQLite database.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
export function openRefreshCache({previousStatus,world,energy,papers}){
  const sql = new DatabaseSync(':memory:')
  for (const file of ['0000_lean_adam_destine.sql','0001_amusing_wild_pack.sql']) {
    sql.exec(readFileSync(new URL(file,import.meta.url),'utf8'))
  }
  const addFeed = sql.prepare('INSERT INTO feeds(id,attempted,success,due,error,points) VALUES(?,?,?,?,?,?)')
  for (const f of previousStatus.feeds) {
    // The retired GDELT DOC series measured a share of articles. Ngram observations count words.
    if (f.id===9 && f.unit==='%') continue
    addFeed.run(f.id,f.attempted ?? 0,f.success ?? null,f.due ?? 0,f.status==='error'?f.reason:null,JSON.stringify(f.points))
  }
  const addGroup = sql.prepare('INSERT INTO world_cache(key,attempted,success,due,payload) VALUES(?,?,?,?,?)')
  for (const groups of [world,energy.groups,papers.sources]) {
    for (const [key,g] of Object.entries(groups)) {
      // Refresh the pre-upgrade arXiv cache once to extract abstract cues.
      const upgrade=key==='arxiv'&&g.attempted<=1798473164641&&!g.items.some(p=>p.cues)
      addGroup.run(key,g.attempted ?? 0,g.success ?? null,upgrade?0:g.due ?? 0,JSON.stringify(g.items))
    }
  }
  // The feed readers use the same prepared-statement interface as the hosted database.
  function prepare(query, args=[]) {
    const stmt=sql.prepare(query)
    return {
      bind: (...values)=>prepare(query,values),
      all: ()=>({results:stmt.all(...args)}),
      first: ()=>stmt.get(...args),
      run: ()=>({meta:stmt.run(...args)})
    }
  }
  const db={prepare}
  return {db,close:()=>sql.close()}
}
