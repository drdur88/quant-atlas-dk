import {knowledge} from './knowledge.mjs'
const policy=knowledge.chiefMaintainer
import {guardData} from './data-guardian.mjs'
import {repairSources} from './source-engineer.mjs'
import {auditQuant} from './quant-auditor.mjs'
import {fitRecovery} from './recovery-model.mjs'
import {energyReserve,quarantine} from './verified-repairs.mjs'
import {updateReliability} from '../../radar-quality.mjs'

const critical=f=>f.severity==='critical'
const keyOf=f=>[f.agent,f.code,f.feedId??'',f.code==='lab-lookahead'?f.message:''].join('/')
const replace=(s,row)=>({...s,feeds:s.feeds.map(f=>f.id===row.id?row:f)})

// Never let an estimated probability hide a fault or overrule a safety check.
// Repeated incidents and incidents unlikely to resolve get attention first.
export function prioritize(findings,memory,model,now){
  const past=new Map()
  if(memory?.version===1&&memory.at<=now&&Array.isArray(memory.active)){
    for(const item of memory.active)if(Number.isSafeInteger(item?.runs)&&item.runs>0&&
      Number.isSafeInteger(item.since)&&item.since<=memory.at)past.set(item.key,item)
  }
  const active=[],events=[]
  for(const finding of findings){
    if(finding.severity==='info'){events.push(finding);continue}
    const key=keyOf(finding)
    const old=past.get(key)
    const runs=old?old.runs+Number(memory.at<now):1
    const score=finding.agent==='Source Engineer'?model.estimate(finding.feedId):null
    const priority=critical(finding)?1:finding.code==='quarantine'||runs>=policy.repeatEscalationRuns||score!==null&&score<policy.recoveryProbabilityThreshold?2:3
    active.push({...finding,key,since:old?.since??now,runs,priority})
  }
  active.sort((a,b)=>a.priority-b.priority||b.runs-a.runs||(a.feedId??0)-(b.feedId??0))
  const cleared=[...past.keys()].filter(k=>!active.some(f=>f.key===k)).length
  return {active,events,cleared}
}

export async function maintain({snapshot,previous,energy,memory,now=Date.now(),recover}){
  let current=snapshot
  let guard=guardData({snapshot,previous,now})
  const model=fitRecovery(previous,snapshot)
  const actions=[]
  const allowRepair=typeof recover==='function'
  const isolated=allowRepair&&quarantine(snapshot,previous,guard.findings)
  if(isolated){
    const candidate=replace(current,isolated.restored)
    const verified=guardData({snapshot:candidate,previous,now})
    if(!verified.findings.some(critical)){
      current=candidate
      guard=verified
      actions.push(isolated.finding)
    }
  }
  const safe=!guard.findings.some(critical)
  const initial=current
  const retry=async id=>{
    const f=initial.feeds.find(row=>row.id===id)
    const fixed=await recover(f)
    if(!fixed||fixed.id!==f.id||fixed.status!=='ok'||fixed.unit!==f.unit||
      !(fixed.attempted>f.attempted&&fixed.success>=fixed.attempted&&fixed.success<=Date.now()))return false
    const candidate=replace({...current,now:Math.max(current.now,fixed.success)},fixed)
    if(guardData({snapshot:candidate,previous,now:Date.now()}).findings.some(critical))return false
    current=candidate
    return true
  }
  const source=await repairSources({snapshot:initial,previous,now,
    recoveryEstimate:model.estimate,retry:safe&&allowRepair?retry:undefined})
  if(safe&&allowRepair){
    for(const feed of current.feeds){
      const backup=energyReserve(feed,energy,previous?.now,current.now)
      if(!backup)continue
      current=replace(current,backup)
      actions.push({agent:'Source Engineer',severity:'info',code:'energy_reserve',feedId:feed.id,
        message:'Historik suppleret med matchende observationer fra Energi.',
        action:'Hentefejlen står fortsat åben. Der dannes ingen signaler.'})
    }
  }
  if(current!==initial){
    now=Math.max(now,Date.now())
    guard=guardData({snapshot:current,previous,now})
  }
  if(allowRepair&&safe){
    // Retain the failed attempt even if the bounded retry succeeded.
    const sampled={...initial,reliability:updateReliability(previous,initial)}
    current={...current,reliability:updateReliability(sampled,current)}
  }
  const quant=auditQuant({snapshot:current,energy,now})
  const chief=[]
  const total=guard.metrics.feeds
  const ok=Array.isArray(current?.feeds)?current.feeds.filter(f=>f?.status==='ok').length:0
  if(total&&!ok)chief.push({agent:'Chief Maintainer',severity:'critical',code:'no_sources',
    message:'Ingen datakilder har status OK.',action:'Kontrollér datakørslen, før siden offentliggøres igen.'})
  if(previous?.feeds?.length&&guard.metrics.missing>0)chief.push({
    agent:'Chief Maintainer',severity:'critical',code:'registry_loss',
    message:'En eller flere registrerede kilder er fjernet fra udtrækket.',
    action:'Gendan de manglende kilder, eller opdatér register og udtræk samlet ved planlagt udfasning.'})
  const findings=[...actions,...chief,...guard.findings,...source.findings.filter(f=>
    !actions.some(a=>a.code==='quarantine'&&a.feedId===f.feedId)),...quant.findings]
  const at=Number.isSafeInteger(current?.now)&&current.now>0&&current.now<=8640000000000000?current.now:now
  const {active,events,cleared}=prioritize(findings,memory,model,at)
  const held=Array.isArray(current?.feeds)?current.feeds.filter(f=>f?.refreshHeld===true&&f.status!=='ok').length:0
  const report={version:1,at,approved:!active.some(critical),ok,total,held,
    guard:guard.metrics,source:source.metrics,quant:quant.metrics,
    chief:{examples:model.examples,estimates:model.estimates,cleared},
    active,events}
  return {snapshot:current,report}
}
