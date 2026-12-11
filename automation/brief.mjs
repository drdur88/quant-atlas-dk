import {checkedFeeds} from '../radar-quality.mjs'
import {digest} from '../radar-data.mjs'
import {validatedHypotheses} from '../radar-test.mjs'
import {screenPapers} from '../radar-research.mjs'

// Shared background run. Ranking sees only development data. The separate
// holdout is recorded afterwards and never used to promote candidates.
export function makeBrief({status,papers}){
  const {tested,candidates,confirmed}=validatedHypotheses(checkedFeeds(status))
  const titles=screenPapers(papers)
  return {...digest(status),version:2,tested,candidates,confirmed,screened:titles.length,
    research:titles.filter(p=>p.rule).map(p=>[p.url,p.feedId,p.rule])}
}
