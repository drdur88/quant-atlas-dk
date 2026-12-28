import test from 'node:test'
import assert from 'node:assert/strict'
import {corn} from './feeds/corn.mjs'

const table = 'Table 9--Corn and sorghum: Prices received by farmers, United States'
const header = ['table_group','table_name','commodity_group','commodity','attribute','geography','year','frequency','timeperiod','unit','amount']
const point = (year,month,value,commodity='Corn',frequency='Monthly',unit='Dollars per bushel')=>
  ['Domestic and international prices',table,commodity,commodity,'Price received by farmers','United States',String(year),frequency,month,unit,String(value)]
const read = rows=>corn({
  get:async(url,{linesMatching})=>{
    assert.equal(new URL(url).hostname,'www.ers.usda.gov')
    assert.ok(linesMatching('prices,"'+table+'",Corn,Corn'))
    assert.ok(!linesMatching('Table 12--Corn: Cash prices'))
    return [header,...rows]
  },csv:v=>v
})

test('USDA corn uses only national monthly farm prices in the calendar year',async()=>{
  const rows = [
    point(2024,'Sep','3.9700'),point(2024,'Aug','3.8400'),point(2026,'Sep','4.8100'),
    point(2026,'Marketing year Sep-Aug','4.6000','Corn','Annual'),
    point(2026,'Oct',''),point(2026,'Oct',4,'Sorghum'),point(2026,'Oct',4,'Corn','Monthly','Dollars per ton')
  ]
  assert.deepEqual(await read(rows),[['2024-08-01',3.84],['2024-09-01',3.97],['2026-09-01',4.81]])
})
test('USDA corn rejects conflicting observations and missing data',async()=>{
  await assert.rejects(read([point(2024,'Aug',3.84),point(2024,'Aug',4.2)]),/Conflicting/)
  await assert.rejects(read([]),/nodata/)
})
