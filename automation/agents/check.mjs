// Read-only replay. No new downloads, repair actions, writes or credentials.
import {readFileSync} from 'node:fs'
import {maintain} from './chief-maintainer.mjs'
import {readMemory,renderReport} from './report.mjs'

const read=path=>JSON.parse(readFileSync(path,'utf8'))
const snapshot=read('status.json')
const {report}=await maintain({snapshot,previous:snapshot,energy:read('energy.json'),memory:readMemory()})
console.log(renderReport(report))
if(!report.approved)process.exitCode=1
