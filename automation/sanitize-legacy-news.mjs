import {readFile,writeFile} from 'node:fs/promises'
import {legacyNewsFromGlobal} from '../legacy-news-rights.mjs'
// Current rolling snapshots only. Never alter history/, archive or Git history.
const world=JSON.parse(await readFile('world.json','utf8'))
const energy=JSON.parse(await readFile('energy.json','utf8'))
const old=world.news
world.news=legacyNewsFromGlobal(world.globalNews_eia_en,old)
energy.world.news=legacyNewsFromGlobal(world.globalNews_eia_en,energy.world.news)
await writeFile('world.json',JSON.stringify(world)+'\n')
await writeFile('energy.json',JSON.stringify(energy)+'\n')
console.log('Rolling legacy news projection:',world.news.items.length,'reviewed EIA items; archival files unchanged.')
