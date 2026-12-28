import test from 'node:test'
import assert from 'node:assert/strict'
import {unemployment,unemploymentSource} from './feeds/unemployment.mjs'

const page=`<title> Table A-1.  Employment status of the civilian population by sex and age
 - 2026 M11 Results </title>
<table id="cps_empsit_a01">
 <th id="cps_empsit_a01.h.1.2">Not seasonally adjusted</th>
 <th id="cps_empsit_a01.h.1.5">Seasonally adjusted<span>(<a>1</a>)</span></th>
 <th headers="cps_empsit_a01.h.1.2" id="cps_empsit_a01.h.2.4">Nov.<br />2026</th>
 <th headers="cps_empsit_a01.h.1.5" id="cps_empsit_a01.h.2.9">Oct.<br />2026</th>
 <th headers="cps_empsit_a01.h.1.5" id="cps_empsit_a01.h.2.10">Nov.<br />2026</th>
 <th id="cps_empsit_a01.r.1"><p>TOTAL</p></th>
 <th id="cps_empsit_a01.r.2.1.3.1"><p>Unemployment rate</p></th>
 <td headers="cps_empsit_a01.r.2.1.3.1 cps_empsit_a01.h.1.2 cps_empsit_a01.h.2.4">3.8</td>
 <td headers="cps_empsit_a01.r.2.1.3.1 cps_empsit_a01.h.1.5 cps_empsit_a01.h.2.9">4.1</td>
 <td headers="cps_empsit_a01.r.2.1.3.1 cps_empsit_a01.h.1.5 cps_empsit_a01.h.2.10"><span>4.0</span></td>
 <th id="cps_empsit_a01.r.6.1.3.1"><p>Unemployment rate</p></th>
 <td headers="cps_empsit_a01.r.6.1.3.1 cps_empsit_a01.h.1.5 cps_empsit_a01.h.2.10">3.7</td>
</table>`
const load=html=>unemployment({get:async url=>{
  assert.equal(url,unemploymentSource.sourceUrl)
  return html
}})

test('BLS A-1 only emits the release month for the seasonally adjusted total population',async()=>{
  assert.deepEqual(await load(page),[['2026-11-01',4]])
  assert.deepEqual(await load(page.replace('M11','M01').replaceAll('Nov.','Jan.').replaceAll('Oct.<br />2026','Dec.<br />2025')),[['2026-01-01',4]])
})
test('BLS A-1 rejects ambiguous, corrected, missing and unadjusted values',async()=>{
  for(const html of [page.replace('M11','M10'),page.replace('M11','M12'),page.replace('TOTAL','Men'),
    page.replace('Seasonally adjusted','Not seasonally adjusted'),page.replace('4.0','4.0 (r)'),
    page.replace('4.0','-'),page.replace('4.0','100.1'),page.replace('Oct.','Nov.'),
    page.replace('r.6.1.3.1 cps','r.2.1.3.1 cps'),page+'Corrected release','Access denied']){
    await assert.rejects(load(html),/BLS A-1/)
  }
})

import {initialVintage} from './feeds/unemployment.mjs'
import {csv} from './feeds/engine.mjs'
test('ALFRED compares consecutive release files and ignores a revision to the same month',async()=>{
  const html='<select id="form_selected_vintage_dates">'+['2025-11-07','2025-12-05','2025-12-12']
    .map(d=>'<option value="'+d+'">'+d+'</option>').join('')+'</select>'
  const get=async url=>{
    if(url.includes('downloaddata'))return html
    const date=url.split('=').at(-1)
    const series='observation_date,UNRATE_'+date.replaceAll('-','')+'\n2025-09-01,4.0\n2025-10-01,4.1\n'
    return series+(date==='2025-11-07'?'':'2025-11-01,'+(date==='2025-12-05'?'4.2':'4.3'))
  }
  assert.deepEqual(await initialVintage({get,csv}),[['2025-11-01',4.2]])
  await assert.rejects(initialVintage({get:async url=>(await get(url)).replace('UNRATE_','other_'),csv}))
})
