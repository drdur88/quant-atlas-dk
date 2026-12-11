// Compare original 13F-HR disclosures. Amendments may be partial additions,
// so link them separately rather than silently replacing a full portfolio.
import {readFileSync, writeFileSync, renameSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'

const date = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
const key = s => /^\d{10}-\d{2}-\d{6}$/.test(s)
const integer = s => {
  if (!/^\d+$/.test(s) || !Number.isSafeInteger(Number(s))) throw Error('Ugyldigt heltal')
  return Number(s)
}
const field = (xml, tag) => {
  const match = xml.match(new RegExp(`<${tag}>([^<]+)</${tag}>`,'i'))
  if (!match?.[1].trim()) throw Error('Manglende felt')
  return match[1].trim().replaceAll('&amp;','&').replaceAll('&apos;',"'").replaceAll('&quot;','"')
}

export function parse13F(raw, cik, {period,filed,accession}) {
  const header = raw.split('</SEC-HEADER>')[0]
  const headerValue = name => header.match(new RegExp('^\\s*'+name+':\\s*([^\\s]+)','m'))?.[1]
  if (headerValue('ACCESSION NUMBER') !== accession || headerValue('CENTRAL INDEX KEY') !== cik ||
      headerValue('FILED AS OF DATE') !== filed.replaceAll('-','') ||
      headerValue('CONFORMED PERIOD OF REPORT') !== period.replaceAll('-','') ||
      headerValue('CONFORMED SUBMISSION TYPE') !== '13F-HR') throw Error('Forkert rapport')
  // Only numeric fields and plain text from SEC's fixed-format filing are read.
  const xml = raw.replace(/<(\/?)[\w.-]+:/g,'<$1')
  const entries = integer(field(xml,'tableEntryTotal')), total = integer(field(xml,'tableValueTotal'))
  const table = xml.match(/<informationTable\b[^>]*>([\s\S]+?)<\/informationTable>/i)?.[1]
  if (!table || !entries || !total || !raw.includes('</SEC-DOCUMENT>')) throw Error('Ufuldstændig tabel')
  const grouped = new Map()
  let count = 0, sum = 0
  for (const [,row] of table.matchAll(/<infoTable\b[^>]*>([\s\S]*?)<\/infoTable>/gi)) {
    const value = integer(field(row,'value'))
    count++
    sum += value
    if (field(row,'sshPrnamtType') !== 'SH' || /<putCall\b/i.test(row)) continue
    const shares = integer(field(row,'sshPrnamt')), cusip = field(row,'cusip')
    if (!/^[\dA-Z]{9}$/.test(cusip)) throw Error('Ugyldig CUSIP')
    if (!shares) continue
    const position = grouped.get(cusip) || {cusip,name:field(row,'nameOfIssuer'),kind:field(row,'titleOfClass'),shares:0,value:0}
    position.shares += shares
    position.value += value
    if (!Number.isSafeInteger(position.shares)) throw Error('Ugyldigt antal')
    grouped.set(cusip,position)
  }
  // The cover and individual rows may round their dollar totals independently.
  if (!grouped.size || count !== entries || !Number.isSafeInteger(sum) || Math.abs(sum-total) > Math.ceil(entries/2)) throw Error('Kontrolsum afviger')
  return {period,filed,accession,entries,total,positions:[...grouped.values()].sort((a,b)=>b.value-a.value)}
}

export function selectReports(recent, today) {
  const originals = new Map(), amendments = new Map()
  for (const [i,form] of recent.form.entries()) {
    if (form !== '13F-HR' && form !== '13F-HR/A') continue
    const filed = recent.filingDate[i], period = recent.reportDate[i], accession = recent.accessionNumber[i]
    if (!date(filed) || filed > today || filed < '2023-02-01' || !date(period) || period > filed ||
        !/(03-31|06-30|09-30|12-31)$/.test(period) || !key(accession)) continue
    if (form === '13F-HR') originals.set(period,{period,filed,accession})
    else amendments.set(period,[...(amendments.get(period)||[]),{filed,accession}])
  }
  const pair = [...originals.values()].sort((a,b)=>a.period.localeCompare(b.period)).slice(-2)
  if (pair.length !== 2 || Math.abs((Date.parse(pair[1].period)-Date.parse(pair[0].period))/864e5-91)>1) throw Error('Der mangler et kvartal')
  return pair.map(report=>({...report,amendments:amendments.get(report.period)}))
}

async function updateManager(manager,get,today) {
  const {cik,reports} = manager
  if (!/^\d{10}$/.test(cik)) throw Error('Ugyldigt CIK')
  const data = JSON.parse(await get(`https://data.sec.gov/submissions/CIK${cik}.json`))
  if (Number(data.cik)!==Number(cik)) throw Error('Forkert forvalter')
  const pair = selectReports(data.filings.recent,today)
  if (pair[1].period < reports.at(-1).period) return manager
  const next = new Map(reports.map(r=>[r.period,r]))
  for (const meta of pair) {
    const {period,filed,accession,amendments} = meta
    const cached = next.get(period)
    let report = cached
    if (!cached || cached.accession !== accession || cached.filed !== filed) {
      const url = `https://www.sec.gov/Archives/edgar/data/${Number(cik)}/${accession.replaceAll('-','')}/${accession}.txt`
      report = parse13F(await get(url),cik,meta)
    }
    next.set(period,{...report,amendments:amendments||report.amendments})
  }
  return {...manager,reports:[...next.values()].sort((a,b)=>a.period.localeCompare(b.period))}
}

export async function refreshFilings({contact=process.env.SEC_CONTACT?.trim(), file='filings.json', request=fetch, pause=wait, today=new Date().toISOString().slice(0,10),warn=console.warn}={}) {
  if (!contact) return
  const get = async url=>{
    await pause(600)
    const response = await request(url,{
      headers:{'User-Agent':'QuantAtlas Finance Research '+contact,Accept:'application/json, text/plain'},
      redirect:'error',signal:AbortSignal.timeout(18000)
    })
    if (!response.ok) throw Error('SEC HTTP '+response.status)
    return response.text()
  }
  const current = JSON.parse(readFileSync(file,'utf8'))
  const managers = [...current.managers]
  for (const [i,manager] of managers.entries()) {
    try {
      managers[i] = await updateManager(manager,get,today)
    } catch (error) {
      const status = /^SEC HTTP \d{3}$/.test(error.message) ? error.message : 'Hentning eller kontrol mislykkedes'
      warn('13F · '+manager.name+' · '+status+' · beholder seneste kontrollerede data')
      if (/SEC HTTP (403|429)/.test(status)) break
    }
  }
  if (JSON.stringify(managers) === JSON.stringify(current.managers)) return
  const out = JSON.stringify({managers},null,2).replace(/\{\n\s*"cusip":[^{}]+\n\s*\}/g,a=>JSON.stringify(JSON.parse(a)))
  writeFileSync(file+'.tmp',out+'\n')
  renameSync(file+'.tmp',file)
}
