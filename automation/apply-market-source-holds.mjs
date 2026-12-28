import {readFileSync,writeFileSync} from 'node:fs'
import {applyMarketSourceHold} from '../market-source-holds.mjs'
// Apply to the rolling status metadata only. Points, observation times,
// source attempt/success and previous historical archives are not edited.
const path='status.json',snapshot=JSON.parse(readFileSync(path,'utf8'))
const feeds=snapshot.feeds.map(applyMarketSourceHold)
writeFileSync(path,JSON.stringify({...snapshot,feeds})+'\n')
console.log('Public source holds:',feeds.filter(f=>f.refreshHeld===true).length,'; no data collection')
