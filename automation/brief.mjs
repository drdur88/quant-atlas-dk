import {digest} from '../radar-data.mjs'
import {hypothesisSummary,testHypothesis} from '../radar-test.mjs'
import {screenPapers} from '../radar-research.mjs'

// Shared background run. Ranking sees only development data. The separate
// holdout is recorded afterwards and never used to promote candidates.
export function makeBrief({status,papers}){
  const summary=hypothesisSummary(status.feeds)
  const candidates=summary.candidates.map(c=>{
    const f=status.feeds.find(row=>row.id===c.feedId)
    const {test}=testHypothesis(f,{rule:c.rule,fee:c.fee})
    return {...c,holdout:{n:test.rows.length,events:test.events,hits:test.hits}}
  })
  const titles=screenPapers(papers)
  return {...digest(status),tested:summary.tested,candidates,screened:titles.length,
    research:titles.filter(p=>p.rule).map(p=>[p.url,p.feedId,p.rule])}
}
