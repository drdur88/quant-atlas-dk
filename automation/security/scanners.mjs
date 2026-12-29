// QuantAtlas defensive checks. Read-only heuristics; no credential values or raw
// source snippets are stored in findings. Static checks do not prove security.
const issue=(agent,rule,severity,file,message,line)=>({agent,rule,severity,file,message,...(line?{line}:{})})
const lines=(text,callback)=>String(text).split(/\r?\n/).flatMap((line,index)=>callback(line,index+1)||[])
const securityFiles=/\.(?:[cm]?js|tsx?|jsx|json|ya?ml|html?|md|txt|env|ini|toml|sh|py|sql|css|svg)$/i
const scripts=/\.(?:[cm]?js|tsx?|jsx|html?)$/i
const source=(files,filter)=>files.filter(f=>typeof f.text==='string'&&filter.test(f.path))

// Secret Sentinel deliberately checks recognizable credential formats and ignores
// env references / variable names rather than trying to collect credentials.
const secretPatterns=[
 ['private-key',/-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/],
 ['github-token',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
 ['aws-access-id',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
 ['slack-token',/\bxox[baprs]-[A-Za-z0-9-]{15,}\b/],
 ['google-api-key',/\bAIza[0-9A-Za-z_-]{35}\b/],
 ['stripe-secret',/\bsk_live_[0-9A-Za-z]{20,}\b/],
 ['bearer-literal',/\bAuthorization\s*[:=]\s*['"]Bearer [A-Za-z0-9_.\-]{24,}['"]/i]
]
export function secretSentinel(files){
 const result=[]
 for(const f of files){
  if(/(?:^|\/)(?:\.env(?:\.[^/]+)?|id_rsa|id_ed25519|credentials\.json)$/i.test(f.path)&&!/(?:\.example|\.sample|\.template)$/i.test(f.path)){
    result.push(issue('Secret Sentinel','credential-file','high',f.path,'Tracked file has a credential-like name; inspect locally and rotate any exposed credentials.'))
  }
  if(typeof f.text!=='string'||!securityFiles.test(f.path))continue
  const found=new Set()
  for(const entry of lines(f.text,(line,n)=>secretPatterns.filter(([,test])=>test.test(line)).map(([rule])=>[rule,n]))){
    const [rule,n]=entry;if(found.has(rule))continue;found.add(rule)
    result.push(issue('Secret Sentinel',rule,'high',f.path,'Possible literal credential. Verify privately; if real, revoke or rotate and clean history.',n))
  }
 }
 return result
}

export function dependencySentinel(files){
 const result=[]
 const manifests=files.filter(f=>/(?:^|\/)package\.json$/.test(f.path)&&typeof f.text==='string')
 for(const file of manifests){
  const prefix=file.path.slice(0,-'package.json'.length),lockPath=prefix+'package-lock.json'
  const lock=files.find(f=>f.path===lockPath)
  if(!lock){result.push(issue('Dependency Sentinel','missing-lock','high',file.path,'Package manifest has no tracked lockfile.'));continue}
  let manifest,parsed
  try{manifest=JSON.parse(file.text);parsed=JSON.parse(lock.text)}catch{result.push(issue('Dependency Sentinel','invalid-lock','high',lockPath,'Manifest or lockfile is not valid JSON.'));continue}
  if(!parsed.packages||parsed.lockfileVersion<2){result.push(issue('Dependency Sentinel','unsupported-lock','high',lockPath,'Lockfile does not provide the required package integrity inventory.'));continue}
  for(const [name,version] of Object.entries({...manifest.dependencies,...manifest.devDependencies,...manifest.optionalDependencies})){
    if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version))result.push(issue('Dependency Sentinel','unpinned-direct','medium',file.path,'A direct dependency uses a version range or non-registry reference.'))
    const pinned=parsed.packages['node_modules/'+name]
    if(!pinned)result.push(issue('Dependency Sentinel','missing-package','high',lockPath,'A declared direct dependency is absent from the lockfile.'))
    else if(/^\d+\.\d+\.\d+$/.test(version)&&pinned.version!==version)result.push(issue('Dependency Sentinel','version-mismatch','high',lockPath,'A pinned direct dependency differs from the locked version.'))
  }
  for(const [path,pkg] of Object.entries(parsed.packages)){
    if(!path)continue
    if(!/^sha(?:256|384|512)-[A-Za-z0-9+/]+={0,2}$/.test(pkg.integrity||''))result.push(issue('Dependency Sentinel','integrity-missing','high',lockPath,'A dependency lacks a recognized integrity hash.'))
    let url;try{url=new URL(pkg.resolved)}catch{}
    if(!url||url.protocol!=='https:'||url.username||url.password||url.hostname!=='registry.npmjs.org')result.push(issue('Dependency Sentinel','untrusted-source','high',lockPath,'A dependency resolves outside the expected credential-free HTTPS npm registry.'))
  }
 }
 return result
}

export function workflowGuardian(files){
 const findings=[]
 for(const f of source(files,/^\.github\/workflows\/[^/]+\.ya?ml$/)){
  const content=f.text
  if(!/^\s*permissions\s*:/m.test(content))findings.push(issue('Workflow Guardian','permissions-implicit','medium',f.path,'Workflow has no explicit permissions declaration; prefer least privilege.'))
  if(/^\s*permissions\s*:\s*write-all\b/m.test(content))findings.push(issue('Workflow Guardian','write-all','high',f.path,'Workflow asks for write-all permissions. Restrict its token.'))
  if(/^\s*pull_request_target\s*:/m.test(content)||/^\s*on\s*:\s*(?:\[.*\bpull_request_target\b|pull_request_target\b)/m.test(content))findings.push(issue('Workflow Guardian','privileged-pr','high',f.path,'Privileged pull_request_target trigger needs review before executing PR-controlled code.'))
  const items=lines(content,(line,n)=>{
   const issues=[]
   const action=line.match(/^\s*(?:-\s*)?uses:\s*["']?([^\s"'#]+)@([^\s"'#]+)/)
   if(action&&!/^[0-9a-f]{40}$/i.test(action[2]))issues.push(issue('Workflow Guardian','mutable-action','medium',f.path,'Action uses a mutable reference. Pin a reviewed commit SHA.',n))
   if(/\$\{\{\s*github\.event\.(?:issue|pull_request|comment|review|discussion)\./.test(line)&&!/^\s*(?:env|if)\s*:/.test(line))issues.push(issue('Workflow Guardian','event-expression','medium',f.path,'Review untrusted event fields before they reach a shell. Pass them via an environment variable and quote safely.',n))
   return issues
  })
  findings.push(...items)
  if(/uses:\s*actions\/checkout@/.test(content)&&!/persist-credentials:\s*false\b/.test(content))findings.push(issue('Workflow Guardian','checkout-credentials','medium',f.path,'Checkout may retain its token. Disable credential persistence except where a reviewed push needs it.'))
  if(/contents:\s*write\b/.test(content)&&!/(?:github\.ref\s*==\s*['"]refs\/heads\/main['"])/.test(content))findings.push(issue('Workflow Guardian','contents-write','medium',f.path,'Write token is not visibly scoped to main by a ref condition. Review trigger and job permissions.'))
 }
 return findings
}

// Browser Guard reports review candidates, never asserts exploitability. Tests
// in the repository are excluded because they intentionally exercise unsafe inputs.
export function browserGuard(files){
 const findings=[]
 for(const f of source(files,scripts)){
  if(f.path.startsWith('automation/'))continue
  const sinks=lines(f.text,(line,n)=>{
   const results=[]
   if(/\b(?:innerHTML|outerHTML)\s*[+]?=|\.insertAdjacentHTML\s*\(|\bdocument\.write(?:ln)?\s*\(/.test(line))results.push(n)
   if(/\b(?:eval\s*\(|new\s+Function\s*\()/.test(line))findings.push(issue('Browser Guard','dynamic-execution','medium',f.path,'Review a dynamic code execution candidate. Static detection is not proof of vulnerability.',n))
   return results
  })
  if(sinks.length)findings.push(issue('Browser Guard','html-sink-review','low',f.path,
   'Review '+sinks.length+' HTML sink line(s) for trusted input and contextual escaping; static finding only.',sinks[0]))
 }
 return findings
}

function unsafeUrl(value){return typeof value==='string'&&/^\s*(?:javascript|vbscript|data):/i.test(value.replace(/[\u0000-\u0020]/g,''))}
const expected=['status.json','world.json','energy.json']
const dataFile=path=>expected.includes(path)||/^(?:archive|papers|filings|monitor)\.json$/.test(path)||/^(?:history|arena)\/[^/]+\.json$/.test(path)
export function integrityGuardian(files){
 const findings=[]
 const present=new Set(files.map(f=>f.path))
 for(const name of expected)if(!present.has(name))findings.push(issue('Integrity Guardian','missing-data','high',name,'Required published data file is absent.'))
 for(const f of files){
  if(f.symlink)findings.push(issue('Integrity Guardian','tracked-symlink','high',f.path,'Tracked symlink is not read. Verify before publication.'))
  if(!dataFile(f.path))continue
  if(typeof f.text!=='string'){findings.push(issue('Integrity Guardian','unreadable-data','high',f.path,'Published JSON is too large or could not be read; scan incomplete.'));continue}
  let parsed
  try{parsed=JSON.parse(f.text)}catch{findings.push(issue('Integrity Guardian','invalid-json','high',f.path,'Published data is not valid JSON.'));continue}
  if(!parsed||typeof parsed!=='object')findings.push(issue('Integrity Guardian','invalid-root','high',f.path,'Published data must have an object or array root.'))
  let invalid=false
  const stack=[parsed]
  while(stack.length){
   const next=stack.pop();if(!next||typeof next!=='object')continue
   for(const [key,val] of Object.entries(next)){
    if(/^(?:url|href|link|sourceUrl|website)$/i.test(key)&&unsafeUrl(val))invalid=true
    if(val&&typeof val==='object')stack.push(val)
   }
  }
  if(invalid)findings.push(issue('Integrity Guardian','unsafe-link','high',f.path,'A published URL field contains an unexpected active-content scheme. Verify the source locally.'))
 }
 return findings
}

export const team=Object.freeze([
 ['Secret Sentinel',secretSentinel],['Dependency Sentinel',dependencySentinel],['Workflow Guardian',workflowGuardian],
 ['Browser Guard',browserGuard],['Integrity Guardian',integrityGuardian]
])
