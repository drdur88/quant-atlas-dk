import test from 'node:test'
import assert from 'node:assert/strict'
import {summarizeRelease} from './release-audit.mjs'
const good={maintenance:{approved:true,total:74,ok:72,at:1798494912261,guard:{points:6073,stale:0,gaps:0}},
 security:{status:'no-blocking-findings',files:290,findings:[{severity:'low',file:'private-source-location',message:'do not disclose'}],audit:{status:'not-requested'}},
 research:{outcome:'reproduced-with-limitations',summary:{studies:6,errors:0,limitations:15}},
 discovery:{summary:{candidates:1,manualReview:1,needsEvidence:0},candidates:[{autoIngest:false}]}}
test('Coordinator preserves qualified evidence and marks omitted browser checks not run',()=>{
 const r=summarizeRelease(good)
 assert.equal(r.status,'ready-for-human-review')
 assert.equal(r.checks.find(c=>c.id==='maintenance').metrics.sourceNotOK,2)
 assert.equal(r.checks.find(c=>c.id==='synthetic-usability').status,'not-run')
 assert.doesNotMatch(JSON.stringify(r),/private-source-location|do not disclose/)
})
test('Any existing critical failure blocks review without discarding other results',()=>{
 const r=summarizeRelease({...good,security:{...good.security,status:'review-required',findings:[{severity:'high'}]}})
 assert.equal(r.status,'blocked')
 assert.equal(r.checks.find(c=>c.id==='scientific-review').status,'pass')
 assert.equal(summarizeRelease({...good,research:{outcome:'invalid',summary:{errors:1}}}).status,'blocked')
 assert.equal(summarizeRelease({...good,discovery:{...good.discovery,candidates:[{autoIngest:true}]}}).status,'blocked')
})
test('Missing or unverified inputs cannot be silently marked as passed',()=>{
 assert.equal(summarizeRelease({...good,maintenance:null}).status,'incomplete')
 assert.equal(summarizeRelease({...good,research:{outcome:'not-verifiable',summary:{errors:0}}}).status,'incomplete')
 assert.equal(summarizeRelease({...good,runBrowser:true,product:null}).status,'incomplete')
})
test('Synthetic usability failure is a blocker and counts only executed assertions',()=>{
 const product={usability:{results:[{status:'fail',configuredChecks:3,checks:[{passed:true},{passed:false}],pageErrors:0}]}}
 const r=summarizeRelease({...good,runBrowser:true,product})
 assert.equal(r.status,'blocked')
 assert.deepEqual(r.checks.at(-1).metrics,{scenarios:1,passedScenarios:0,configuredChecks:3,passedChecks:1})
})
