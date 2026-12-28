import test from 'node:test'
import assert from 'node:assert/strict'
import {macro} from './feeds/macro.mjs'
import {alt} from './feeds/alt.mjs'

// Simple, unquoted fixture rows. Production uses the CSV reader in engine.mjs.
const csv=(s,sep=',')=>s.trim().split(/\r?\n/).map(x=>x.split(sep))
const unavailable=async()=>{throw Error('HTTP 403')}

test('PRIS01 accepts the all-items index, not monthly changes or subgroups',async()=>{
 const get=async()=> 'VAREGR;ENHED;TID;INDHOLD\n000000;100;2024M02;98,2\n000000;200;2024M02;0,2\n01;100;2024M03;95,4'
 assert.deepEqual(await macro[13].run({get,csv}),[['2024-02-01',98.2]])
})

test('OECD fallback requires the unadjusted national monthly CPI at the exact PRIS01 scale',async()=>{
 const header='REF_AREA,FREQ,METHODOLOGY,MEASURE,UNIT_MEASURE,EXPENDITURE,ADJUSTMENT,TRANSFORMATION,TIME_PERIOD,OBS_VALUE,OBS_STATUS,UNIT_MULT,BASE_PER'
 const ok='DNK,M,N,CPI,IX,_T,N,_Z,2025-01,98.75,A,0,2025Y'
 const variants=['2015','HICP','CP01','PA','S','G1','Q','10'].map((value,k)=>{
  const fields=ok.split(',')
  fields[[12,2,5,4,6,7,1,11][k]]=value
  fields[9]='999'
  return fields.join(',')
 })
 const sources=[]
 const get=async url=>{
  sources.push(new URL(url).hostname)
  if(url.includes('api.statbank'))return unavailable()
  return [header,ok,...variants].join('\n')
 }
 assert.deepEqual(await macro[13].run({get,csv}),[['2025-01-01',98.75]])
 assert.deepEqual(sources,['api.statbank.dk','sdmx.oecd.org'])
})

test('DST table preserves month positions and rejects another base year',async()=>{
 const header='Jan Feb Mar Apr Maj Jun Jul Aug Sep Okt Nov Dec'.split(' ').map(m=>'<th>'+m+'</th>').join('')
 const body='<table><caption>Forbrugerprisindeks</caption><tr>'+header+'</tr><tr><td><strong>2024</strong></td><td>97,5</td><td>&nbsp;</td><td>98,1</td>'+'<td></td>'.repeat(9)+'</tr></table>'
 const ctx=base=>({get:async url=>url.includes('api.statbank')?unavailable():base+body,csv})
 assert.deepEqual(await macro[13].run(ctx('2025 = 100')),[['2024-01-01',97.5],['2024-03-01',98.1]])
 await assert.rejects(macro[13].run(ctx('2015 = 100')),/nodata/)
})

test('BIS bulk recovery picks M.US and skips daily columns, blanks and other countries',async()=>{
 const y=new Date().getUTCFullYear()-1
 const bulk='FREQ,Frequency,REF_AREA,Series,'+y+'-01,'+y+'-01-01,'+y+'-02,'+y+'-03\nM,Monthly,DK,M:DK,10,,11,12\nM,Monthly,US,M:US,3.75,8,,0'
 const ctx={get:async url=>url.includes('stats.bis')?unavailable():new Uint8Array(),unzip:()=>({'WS_CBPOL_csv_col.csv':new TextEncoder().encode(bulk)}),csv}
 assert.deepEqual(await macro[18].run(ctx),[[y+'-01-01',3.75],[y+'-03-01',0]])
 await assert.rejects(macro[18].run({...ctx,unzip:()=>({})}),/nodata/)
})

test('Baker Hughes alternate summary requires an International row and preserves access errors',async()=>{
 const row=x=>'<tr>'+x.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 const get=async url=>url.includes('gcs-web')?row(['U.S.','Dec 2024','620'])+row(['International&nbsp;','Nov 2024','1,011','−4','Oct 2024']):unavailable()
 assert.deepEqual(await alt[73].run({get}),[['2024-10-01',1015],['2024-11-01',1011]])
 await assert.rejects(alt[73].run({get:unavailable}),/HTTP 403/)
})

test('PortWatch 429 in JSON falls back to the exact Suez daily count, including zero',async()=>{
 const get=async (url,opts)=>opts?.linesMatching?'year,month,day,portid,n_total\n2024,5,2,chokepoint1,0\n2024,5,1,chokepoint1,12\n2024,5,3,chokepoint10,900\n2024,5,4,chokepoint1,-1':'{"error":{"code":429}}'
 assert.deepEqual(await alt[79].run({get,csv}),[['2024-05-01',12],['2024-05-02',0]])
})
