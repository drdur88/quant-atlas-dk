import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openRefreshCache} from './refresh-cache.mjs'
import {worldRefresh,worldStatus} from './feeds/world.mjs'
import {energyStatus} from './feeds/energy.mjs'
import {refresh,overview,all} from './feeds/engine.mjs'
import {globalNewsSources,collectionKey} from '../global-news-sources.mjs'
import {REVIEWED_NEWS_REGIME} from '../legacy-news-rights.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)))
const hour=3600000,now=Date.UTC(2026,11,29,1,29)
test('production cache seed and real offline world refresh preserve per-edition due/success, mirror only EIA, never query held sources',async t=>{
 const docs={previousStatus:read('status'),world:read('world'),energy:read('energy'),papers:read('papers')}
 const initial=JSON.stringify(docs)
 const firstCache=openRefreshCache(docs);let db=firstCache.db;t.after(firstCache.close)
 const prior=await db.prepare('SELECT * FROM world_cache').all()
 for(const s of globalNewsSources){
  const k=collectionKey(s),g=docs.world[k],row=prior.results.find(r=>r.key===k)
  assert.deepEqual(JSON.parse(row.payload),g.items);assert.equal(row.attempted,g.attempted??0);assert.equal(row.success,g.success??null);assert.equal(row.due,g.due??0)
 }
 // Make only three editions due; no provider can be accessed even if the
 // scheduler dispatches an unexpected URL. Real production parser/transport
 // run against deterministic Response objects.
 let clock=now,calls=[],phase=0
 const realNow=Date.now,realFetch=globalThis.fetch
 Date.now=()=>clock
 t.after(()=>{Date.now=realNow;globalThis.fetch=realFetch})
 const chosen=['globalNews_gv_es','globalNews_gv_fr','globalNews_eia_en']
 for(const r of prior.results)await db.prepare('UPDATE world_cache SET due=? WHERE key=?').bind(chosen.includes(r.key)?now:now+48*hour,r.key).run()
 globalThis.fetch=async (url,options)=>{
  calls.push(String(url));assert.equal(options.redirect,'error')
  const s=globalNewsSources.find(s=>s.url===url)
  if(!s||!chosen.includes(collectionKey(s)))throw Error('Unexpected offline request')
  if(s.id==='gv_fr'&&phase===0)return new Response('Forbidden',{status:403})
  if(s.id==='gv_es'&&phase===0)return new Response('<rss><channel/></rss>')
  const path=s.id==='eia_en'?'/todayinenergy/fixture.php':'/fixture/'
  return new Response('<rss><channel><item><title>Oil fixture '+s.id+'</title><link>https://'+s.host+path+'</link><pubDate>'+new Date(clock-hour).toUTCString()+'</pubDate><dc:creator>Fixture author</dc:creator></item></channel></rss>')
 }
 const pre=await worldStatus(db),first=await worldRefresh(db),post=await worldStatus(db)
 assert.equal(first.updates.length,3);assert.equal(calls.length,3)
 for(const k of chosen){assert.equal(post[k].attempted,now);assert.equal(post[k].due,now+12*hour)}
 for(const k of chosen.slice(0,2)){assert.deepEqual(post[k].items,pre[k].items);assert.equal(post[k].success,pre[k].success)}
 assert.equal(post.globalNews_eia_en.success,now)
 assert.ok(post.globalNews_eia_en.items.some(a=>a.title==='Oil fixture eia_en'))
 assert.equal(post.news.regime,REVIEWED_NEWS_REGIME);assert.equal(post.news.geoComparable,false)
 assert.ok(post.news.items.every(a=>a.source==='EIA'));assert.equal(post.news.success,now)
 const energy=await energyStatus(db);assert.deepEqual(energy.world.news.items,post.news.items);assert.equal(energy.world.news.success,post.news.success)
 assert.equal((await db.prepare('SELECT * FROM world_cache WHERE key=?').bind('news').first()).payload,prior.results.find(r=>r.key==='news').payload)
 // Simulate the following runner restoring the JSON publication into a
 // fresh database instead of relying on the preceding process's SQL cache.
 const nextCache=openRefreshCache({...docs,world:JSON.parse(JSON.stringify(post))})
 t.after(nextCache.close);db=nextCache.db
 // The old collection rows not due in this fixture remain deferred.
 for(const r of prior.results.filter(r=>!chosen.includes(r.key)))await db.prepare('UPDATE world_cache SET due=? WHERE key=?').bind(now+48*hour,r.key).run()
 clock=now+12*hour-1;await worldRefresh(db);assert.equal(calls.length,3)
 clock++;phase=1;await worldRefresh(db);assert.equal(calls.length,6)
 const recovered=await worldStatus(db)
 for(const k of chosen){assert.equal(recovered[k].success,clock);assert.equal(recovered[k].due,clock+12*hour)}
 // Only held sources are due, even with synthetic credentials present.
 for(const s of all)await db.prepare('UPDATE feeds SET due=? WHERE id=?').bind([52,73].includes(s.id)?clock:clock+48*hour,s.id).run()
 const held=await db.prepare('SELECT * FROM feeds WHERE id IN (52,73)').all()
 const env={DB:db};for(const s of all)if(s.secret)env[s.secret]='offline-fixture-not-a-key'
 const run=await refresh(env);assert.equal(run.updates.length,0);assert.equal(calls.length,6)
 assert.deepEqual((await db.prepare('SELECT * FROM feeds WHERE id IN (52,73)').all()).results,held.results)
 const output=await overview(env)
 for(const id of [52,73])assert.equal(output.feeds.find(f=>f.id===id).refreshHeld,true)
 assert.equal(JSON.stringify(docs),initial)
})
