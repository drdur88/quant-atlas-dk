import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync,symlinkSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {secretSentinel,dependencySentinel,workflowGuardian,browserGuard,integrityGuardian,team} from './security/scanners.mjs'
import {inventory,parseAudit,scan,summarize} from './security/check.mjs'
const text=(path,content)=>({path,text:content})
const required=['status.json','world.json','energy.json'].map(path=>text(path,'{}'))
const fixtureKey=['gh','p_','A'.repeat(36)].join('')

test('Five narrow defensive roles are present',()=>assert.equal(team.length,5))
test('Secret Sentinel detects a synthetic format and never outputs its value',()=>{
 const findings=secretSentinel([text('sample.js','const x = "'+fixtureKey+'"'),text('safe.js','const t = process.env.FRED_API_KEY'),text('.env','A=placeholder')])
 assert.equal(findings.length,2)
 assert.equal(findings[0].rule,'github-token')
 assert.equal(findings[0].severity,'high')
 assert.equal(JSON.stringify(findings).includes(fixtureKey),false)
 assert.equal(JSON.stringify(findings).includes('const x'),false)
})
test('Secret scanner does not flag template name or environment reference',()=>{
 assert.equal(secretSentinel([text('.env.example','KEY=replace-me'),text('a.yml','FRED_API_KEY: ${{ secrets.FRED_API_KEY }}')]).length,0)
})
test('Dependency Sentinel requires locked direct version, trusted https and integrity',()=>{
 const manifest=text('automation/package.json',JSON.stringify({dependencies:{x:'1.0.0'}}))
 const make=(props={})=>text('automation/package-lock.json',JSON.stringify({lockfileVersion:3,packages:{'':{},'node_modules/x':{version:'1.0.0',integrity:'sha512-'+'a'.repeat(84)+'==',resolved:'https://registry.npmjs.org/x/-/x-1.0.0.tgz',...props}}}))
 assert.equal(dependencySentinel([manifest,make()]).length,0)
 assert.equal(dependencySentinel([manifest]).some(v=>v.rule==='missing-lock'),true)
 assert.equal(dependencySentinel([manifest,make({version:'1.1.0',integrity:'',resolved:'http://example.test/x'})]).filter(v=>v.severity==='high').length,3)
})
test('Workflow Guardian flags risky permission and mutable action reference but accepts least privilege SHA',()=>{
 const pinned=text('.github/workflows/test.yml','permissions: { contents: read }\nsteps:\n - uses: actions/checkout@'+'a'.repeat(40)+'\n   with:\n    persist-credentials: false')
 assert.equal(workflowGuardian([pinned]).length,0)
 const findings=workflowGuardian([text('.github/workflows/test.yml','on: [pull_request_target]\npermissions: write-all\nsteps:\n - uses: actions/checkout@v5\n - run: echo ${{ github.event.pull_request.title }}')])
 for(const rule of ['privileged-pr','write-all','mutable-action','event-expression','checkout-credentials'])assert.ok(findings.some(f=>f.rule===rule))
})
test('Browser Guard groups candidate HTML sinks and describes uncertainty',()=>{
 const findings=browserGuard([text('app.js','result.innerHTML = someData\nresult.insertAdjacentHTML("beforeend",someData)'),text('automation/tests.mjs','eval("test")')])
 assert.equal(findings.length,1);assert.equal(findings[0].severity,'low');assert.match(findings[0].message,/2 HTML sink/)
})
test('Data Guardian flags malformed published JSON, unexpected schemes and symlink without outputting values',()=>{
 const badLink=['java','script:','test'].join('')
 const findings=integrityGuardian([...required,text('history/a.json','{'),text('history/b.json',JSON.stringify({url:badLink})),{path:'history/c.json',symlink:true}])
 assert.equal(findings.some(f=>f.rule==='invalid-json'),true)
 assert.equal(findings.some(f=>f.rule==='unsafe-link'),true)
 assert.equal(findings.some(f=>f.rule==='tracked-symlink'),true)
 assert.equal(JSON.stringify(findings).includes(badLink),false)
})
test('Registry audit parser distinguishes success, advisories and unavailable',()=>{
 const counts={info:0,low:1,moderate:0,high:0,critical:0}
 assert.deepEqual(parseAudit(JSON.stringify({metadata:{vulnerabilities:counts}})),{status:'checked',counts})
 assert.deepEqual(parseAudit('network error'),{status:'unavailable'})
 assert.deepEqual(parseAudit('{}'),{status:'unavailable'})
 assert.equal(scan(required,{audit:{status:'checked',counts:{...counts,high:1}}}).status,'review-required')
 assert.equal(scan(required,{audit:{status:'unavailable'}}).status,'incomplete')
})
test('Public CI summary contains counts but not locations or credential values',()=>{
 const report=scan([...required,text('rather-private-name.js',fixtureKey)])
 assert.equal(report.status,'review-required')
 const summary=summarize(report)
 assert.equal(summary.includes('rather-private-name'),false)
 assert.equal(summary.includes(fixtureKey),false)
 assert.match(summary,/Secret Sentinel \| 1 \|/)
})
test('Inventory uses git tracked files only, rejects symlinks and does not read them',()=>{
 const root=mkdtempSync(join(tmpdir(),'qa-security-test-'))
 try{
  const repo=join(root,'repo');mkdirSync(repo)
  execFileSync('git',['init','-q'],{cwd:repo})
  writeFileSync(join(repo,'tracked.js'),'ok')
  writeFileSync(join(root,'outside.js'),'secret')
  writeFileSync(join(repo,'untracked.js'),'not part of scan')
  symlinkSync(join(root,'outside.js'),join(repo,'link.js'))
  execFileSync('git',['add','tracked.js','link.js'],{cwd:repo})
  const files=inventory(repo)
  assert.equal(files.length,2)
  assert.deepEqual(files.find(f=>f.path==='link.js'),{path:'link.js',symlink:true})
  assert.equal(files.find(f=>f.path==='tracked.js').text,'ok')
  assert.equal(JSON.stringify(files).includes('secret'),false)
 }finally{rmSync(root,{recursive:true,force:true})}
})
