import {appendFileSync,lstatSync,readFileSync} from 'node:fs'
import {resolve,relative,isAbsolute} from 'node:path'
import {execFileSync,spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {team} from './scanners.mjs'

const DEFAULT_ROOT=fileURLToPath(new URL('../../',import.meta.url))
const MAX=8_000_000
const textExt=/\.(?:[cm]?js|tsx?|jsx|json|ya?ml|html?|md|txt|env|ini|toml|sh|py|sql|css|svg)$/i
// Use only files tracked by Git. Never traverse the .git directory, untracked
// machine files, credentials, symlinks, or outside this repository.
export function inventory(root=DEFAULT_ROOT){
 root=resolve(root)
 const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:10_000_000}).split('\0').filter(Boolean)
 return [...new Set(tracked)].map(path=>{
  const absolute=resolve(root,path),rel=relative(root,absolute)
  if(rel==='..'||rel.startsWith('../')||isAbsolute(rel))return {path,unreadable:true}
  // Check ancestor symlinks (and the final file) before reading to prevent
  // unexpected path traversal even with a modified local working tree.
  try{
   let cursor=root
   for(const part of rel.split('/')){
    cursor=resolve(cursor,part)
    if(lstatSync(cursor).isSymbolicLink())return {path,symlink:true}
   }
   const stat=lstatSync(absolute)
   if(!stat.isFile())return {path,unreadable:true}
   if(!textExt.test(path))return {path,bytes:stat.size}
   if(stat.size>MAX)return {path,bytes:stat.size,unreadable:true}
   return {path,bytes:stat.size,text:readFileSync(absolute,'utf8')}
  }catch{return {path,unreadable:true}}
 })
}

// Parse only aggregate counts, never emit raw advisory text or npm logs. The
// official npm registry answers vulnerability queries about public lock entries.
export function parseAudit(output){
 let data;try{data=JSON.parse(output)}catch{return {status:'unavailable'}}
 const counts=data?.metadata?.vulnerabilities
 if(!counts)return {status:'unavailable'}
 const result={}
 for(const severity of ['info','low','moderate','high','critical']){
  if(!Number.isSafeInteger(counts[severity])||counts[severity]<0)return {status:'unavailable'}
  result[severity]=counts[severity]
 }
 return {status:'checked',counts:result}
}
export function auditNpm(root){
 const result=spawnSync('npm',['audit','--json','--package-lock-only','--ignore-scripts','--no-fund','--registry=https://registry.npmjs.org/'],{cwd:resolve(root,'automation'),encoding:'utf8',timeout:60_000,maxBuffer:4_000_000,env:{...process.env,npm_config_update_notifier:'false'}})
 if(result.error||result.signal)return {status:'unavailable'}
 return parseAudit(result.stdout)
}
export function scan(files,{audit={status:'not-requested'}}={}){
 const findings=team.flatMap(([,run])=>run(files))
 const map=new Map(findings.map(f=>[JSON.stringify([f.agent,f.rule,f.severity,f.file,f.line||0,f.message]),f]))
 if(audit.status==='checked'&&(audit.counts.high||audit.counts.critical)){
  map.set('npm-advisories',{agent:'Dependency Sentinel',rule:'registry-advisories',severity:'high',file:'automation/package-lock.json',message:'Registry reported high or critical advisories. Review npm audit locally.'})
 }
 const all=[...map.values()].sort((a,b)=>a.agent.localeCompare(b.agent)||a.file.localeCompare(b.file)||a.rule.localeCompare(b.rule)||(a.line||0)-(b.line||0))
 const unreadable=files.filter(f=>f.unreadable&&!f.symlink).length
 return {schema:1,files:files.length,textFiles:files.filter(f=>typeof f.text==='string').length,unreadable,audit,findings:all,status:all.some(f=>f.severity==='high')?'review-required':audit.status==='unavailable'||unreadable?'incomplete':'no-blocking-findings'}
}
export function summarize(report){
 const rows=['# QuantAtlas · Sikkerhedsteam','','**Status:** '+report.status+' · '+report.files+' tracked files, '+report.textFiles+' text files scanned.','','| Agent | High | Medium | Low |','| --- | ---: | ---: | ---: |']
 for(const [name] of team){
  const findings=report.findings.filter(f=>f.agent===name)
  rows.push('| '+name+' | '+['high','medium','low'].map(n=>findings.filter(f=>f.severity===n).length).join(' | ')+' |')
 }
 rows.push('','Registry audit: '+report.audit.status+'.')
 if(report.audit.counts)rows.push('Advisory counts: '+Object.entries(report.audit.counts).map(([k,v])=>k+' '+v).join(', ')+'.')
 if(report.unreadable)rows.push('Uninspected tracked paths: '+report.unreadable+'.')
 rows.push('','No credential values, filenames, line numbers or source snippets are printed in public CI. Run the command locally for redacted locations.','A clean static scan is not proof of security. Dynamic HTML sinks and mutable workflow references are review leads, not confirmed vulnerabilities.','')
 return rows.join('\n')
}
function publicOutput(report){return {...report,findings:report.findings.map(({agent,rule,severity})=>({agent,rule,severity}))}}
export function run({root=DEFAULT_ROOT,withAudit=false,summary=false,json=false}={}){
 const files=inventory(root)
 let report=scan(files)
 // Only contact the registry if the lockfile passes our structural checks.
 if(withAudit){
  const lockFailed=report.findings.some(f=>f.agent==='Dependency Sentinel'&&f.severity==='high')
  report=scan(files,{audit:lockFailed?{status:'unavailable'}:auditNpm(root)})
 }
 const markdown=summarize(report)
 const ci=summary||Boolean(process.env.GITHUB_ACTIONS)
 if(ci&&process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,markdown)
 if(json)console.log(JSON.stringify(ci?publicOutput(report):report,null,2))
 else{
  console.log(markdown)
  if(!ci)for(const f of report.findings)console.log(JSON.stringify(f))
 }
 return report.status==='review-required'?1:report.status==='incomplete'?2:0
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const options=new Set(process.argv.slice(2))
 if([...options].some(o=>!['--npm-audit','--summary','--json'].includes(o))){console.error('Usage: node automation/security/check.mjs [--npm-audit] [--summary] [--json]');process.exitCode=2}
 else try{process.exitCode=run({withAudit:options.has('--npm-audit'),summary:options.has('--summary'),json:options.has('--json')})}catch{console.error('Security inventory failed; review locally.');process.exitCode=2}
}
