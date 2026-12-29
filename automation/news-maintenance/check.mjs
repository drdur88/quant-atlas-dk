import {readFileSync} from 'node:fs'
import {auditNews} from './audit.mjs'
// Run after the existing refresh or against the saved public snapshot. No writes.
let report
try{report=auditNews({world:JSON.parse(readFileSync(new URL('../../world.json',import.meta.url),'utf8'))})}
catch{console.log(JSON.stringify({version:1,status:'blocked',reason:'snapshot-read-or-validation-failed'}));process.exitCode=1}
if(report){console.log(JSON.stringify(report,null,2));if(report.status==='blocked')process.exitCode=1}
