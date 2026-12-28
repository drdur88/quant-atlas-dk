import {appendFileSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {knowledge} from './knowledge.mjs'

const date=new Intl.DateTimeFormat('da-DK',{timeZone:'Europe/Copenhagen',dateStyle:'long',timeStyle:'short'})
const root='https://github.com/drdur88/quant-atlas-dk'
const website='https://drdur88.github.io/quant-atlas-dk/'
function safe(text){
  return String(text).replace(/[\r\n]/g,' ').replace(/[<>&]/g,'').replace(/([\[\]_*|])/g,'\\$1')
}
function detail(f){
  const id=f.feedId==null?'':' · Kilde '+f.feedId
  const runs=f.runs>1?' · '+f.runs+' kørsler i træk':''
  const priority=f.priority?'P'+f.priority+' · ':''
  return '- **'+priority+safe(f.agent)+id+runs+'** '+safe(f.message)+' '+safe(f.action)
}
export function renderReport(report){
  const {approved,at,total,ok,guard:g,source:s,quant:q,chief:c,active,events}=report
  const rows=[
    '# QuantAtlas · Driftsrapport',
    '',
    '**'+(approved?'Godkendt til browsertest':'Udgivelse stoppet')+'** · '+date.format(at)+' dansk tid',
    '',
    '**'+ok+' af '+total+' kilder har status OK.** Se [kildestatus]('+website+'#marked/kildestatus) og [seneste kørsler]('+root+'/actions/workflows/pages.yml).',
    '',
    ...(Number.isSafeInteger(report.held)&&report.held>0?[report.held+' kilder er sat på pause efter gennemgang af adgang og genbrug; de tælles fortsat som ikke-OK.','']:[]),
    '## Prioriterede opgaver','',
    ...(active.length?active.map(detail):['Ingen åbne fund.']),
    '',
    'P1 stopper udgivelsen. P2 kræver opfølgning. P3 følges ved næste kørsel.',
    '',
    '## Automatisk vedligeholdelse','',
    ...(events.length?events.map(detail):['Ingen nye reparationer eller kildeskift ved denne kørsel.']),
    '',
    '| Agent | Resultat |','| --- | --- |',
    '| Data Guardian | '+g.points+' observationer, '+g.models+' Isolation Forest-modeller, '+g.stale+' forældede serier, '+g.gaps+' brud i timeserier |',
    '| Source Engineer | '+s.alternatives+' offentlige alternativer, '+s.retried+' ekstra forsøg, '+s.repaired+' vellykkede reparationer |',
    '| Quant Auditor | '+q.signals+' signaler, '+q.energyScores+' energiberegninger, '+q.comparisons+' sammenligninger mellem faner, '+q.backtests+' strategitests |',
    '| Chief Maintainer | '+c.examples+' træningseksempler fra tidligere hentninger, '+c.estimates+' kilder med modelestimat, '+c.cleared+' tidligere fund bortfaldet |',
    ''
  ]
  if(q.ridgeForecasts)rows.push('Quant Lab testede '+q.ridgeForecasts+' prognoser fra ridge-regression. Den gennemsnitlige absolutte fejl var '+
    q.ridgeMaeBps.toLocaleString('da-DK')+' basispoint mod '+q.zeroMaeBps.toLocaleString('da-DK')+
    ' ved en prognose om uændret pris. Målingen samler forskellige aktiver og tidsintervaller og bruges til modelkontrol.','')
  rows.push('[Metode og grænser]('+root+'/tree/main/automation/agents) · [Driftshistorik]('+root+'/commits/main/history/maintenance.md)','')
  return rows.join('\n')
}

export function readMemory(directory='history'){
  try{return JSON.parse(readFileSync(join(directory,'maintenance.json'),'utf8'))}
  catch(e){if(e.code==='ENOENT')return null;throw e}
}

// The Pages job records history/ in the same commit as the checked snapshot.
// A rejected run leaves only its Actions summary, never a new public status.
export function record(report,{directory='history',summary=process.env.GITHUB_STEP_SUMMARY}={}){
  const markdown=renderReport(report)
  if(summary)appendFileSync(summary,markdown+'\nFælles agentprotokol: '+knowledge.version+' · Alle kritiske fund stopper publiceringen.\n')
  if(!report.approved)throw Error('Chief Maintainer stoppede udgivelsen. '+report.active
    .filter(f=>f.severity==='critical').map(f=>f.code+(f.feedId==null?'':' #'+f.feedId)).join(', '))
  writeFileSync(join(directory,'maintenance.json'),JSON.stringify(report,null,2)+'\n')
  writeFileSync(join(directory,'maintenance.md'),markdown)
}
