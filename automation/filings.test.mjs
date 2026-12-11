import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {parse13F,selectReports,refreshFilings} from './filings.mjs'
import {compareHoldings} from '../radar-filings.mjs'

const cik='0001067983'
const meta={period:'2026-09-30',filed:'2026-11-16',accession:'0001193125-26-463399'}
const xml=`<SEC-DOCUMENT><SEC-HEADER>
ACCESSION NUMBER: 0001193125-26-463399
CONFORMED SUBMISSION TYPE: 13F-HR
CONFORMED PERIOD OF REPORT: 20260930
FILED AS OF DATE: 20261116
CENTRAL INDEX KEY: 0001067983
</SEC-HEADER>
<tableEntryTotal>3</tableEntryTotal><tableValueTotal>120</tableValueTotal>
<ns1:informationTable>
${[2,3,7].map(n=>`<ns1:infoTable>
  <ns1:nameOfIssuer>A &amp; B</ns1:nameOfIssuer><ns1:titleOfClass>COM</ns1:titleOfClass>
  <ns1:cusip>000000001</ns1:cusip><ns1:value>${10*n}</ns1:value>
  <ns1:sshPrnamt>${n}</ns1:sshPrnamt><ns1:sshPrnamtType>SH</ns1:sshPrnamtType>
  ${n===7?'<ns1:putCall>Call</ns1:putCall>':''}
</ns1:infoTable>`).join('')}
</ns1:informationTable></SEC-DOCUMENT>`
const recent={
  filingDate:['2026-11-21','2026-11-16','2026-08-14','2026-05-15'],
  form:['13F-HR/A','13F-HR','13F-HR','13F-HR'],
  reportDate:['2026-09-30','2026-09-30','2026-06-30','2026-03-31'],
  accessionNumber:['0001193125-26-463400','0001193125-26-463399','0001193125-26-352200','0001193125-26-000001']
}
test('13F rows are combined by CUSIP without adding calls',()=>{
  const report=parse13F(xml,cik,meta)
  assert.deepEqual(report.positions,[{cusip:'000000001',name:'A & B',kind:'COM',shares:5,value:50}])
  assert.throws(()=>parse13F(xml.replace('>120<','>130<'),cik,meta))
  assert.throws(()=>parse13F(xml,cik,{...meta,filed:meta.period}))
  assert.throws(()=>parse13F(xml.replace('</SEC-DOCUMENT>',''),cik,meta))
})
test('original filings only appear on filing day, with amendments shown separately',()=>{
  const earlier=selectReports(recent,'2026-11-15')
  assert.equal(earlier[1].period,'2026-06-30')
  assert.equal(selectReports(recent,meta.filed)[1].amendments,undefined)
  const latest=selectReports(recent,'2026-11-22')[1]
  assert.equal(latest.accession,meta.accession)
  assert.equal(latest.amendments.length,1)
  assert.throws(()=>selectReports({...recent,reportDate:[meta.period,meta.period,'2026-06-31','2026-03-31']},meta.filed))
})
test('price effects are not position changes, share classes remain distinct, matched periods only',()=>{
  const a={name:'Example',cusip:'000000001',kind:'A',shares:20,value:50}
  const b={...a,cusip:'000000002',kind:'B',shares:10}
  const first={period:'2026-06-30',positions:[a,b]}
  const second={period:'2026-09-30',positions:[{...a,value:80}]}
  const [steady,missing]=compareHoldings(first,second,first)
  assert.equal(steady.delta,0)
  assert.equal(steady.weight,1)
  assert.equal(steady.shared,undefined)
  assert.equal(missing.state,'Udgået')
  assert.equal(missing.delta,-10)
  assert.equal(compareHoldings(first,second,second)[0].shared.shares,20)
})
test('rate limiting preserves the snapshot and one failed manager cannot erase another',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'atlas-13f-'))
  const file=join(dir,'filings.json')
  t.after(()=>{rmSync(file,{force:true});rmdirSync(dir)})
  const original=readFileSync(new URL('../filings.json',import.meta.url),'utf8')
  writeFileSync(file,original)
  let calls=0
  const warnings=[]
  const fixture={file,today:'2026-11-16',contact:'example@example.org',pause:async()=>{},warn:message=>warnings.push(message)}
  await refreshFilings({...fixture,contact:'',request:async()=>{calls++}})
  assert.equal(calls,0)
  await refreshFilings({...fixture,request:async()=>{calls++;return {ok:false,status:429}}})
  assert.equal(calls,1)
  assert.match(warnings[0],/429/)
  assert.ok(!warnings[0].includes(fixture.contact))
  assert.equal(readFileSync(file,'utf8'),original)
  const sample={managers:[{cik,name:'Fixture',reports:[{period:'2026-06-30',filed:'2026-08-14',accession:recent.accessionNumber[2]}]},{cik:'0001709323',name:'Second fixture',reports:[]}]}
  writeFileSync(file,JSON.stringify(sample))
  await refreshFilings({...fixture,request:async url=>new Response(url.endsWith('.json')?JSON.stringify({cik,filings:{recent}}):xml)})
  const result=JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(result.managers[0].reports[1],parse13F(xml,cik,meta))
  assert.deepEqual(result.managers[1],sample.managers[1])
})
