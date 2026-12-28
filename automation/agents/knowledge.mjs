// Reviewed, repository-owned protocol shared by the nine QuantAtlas agents.
// This is executable policy, not private knowledge, a model prompt, or an
// automatically editable memory. Keep changes in version control and rerun
// tests before changing the version or parameters. No external dependencies.
function freeze(o) {
  Object.values(o).filter(x=>x&&typeof x==='object').forEach(freeze)
  return Object.freeze(o)
}

export const knowledge=freeze({
  version:'1.0.0',
  researchAnalyst:{maxPaperAgeDays:365,maxAbstractChars:12000,minAbstractChars:45,maxItems:5,
    recencyDays:120,
    rule:'A title or abstract cue is evidence of a mention, not a result or proof. Keep source, date and scope.'},
  hypothesisGenerator:{minPrices:130,maxHourlyAgeHours:2.1,maxDailyAgeDays:10,maxDailyGapDays:7,
    innerStart:0.5,holdoutStart:0.7,maxMissingFraction:0.15,
    rule:'Select hypotheses using development data only. Compare exact matching intervals; never fill holiday gaps as flat prices.'},
  strategyScientist:{minTrainingRows:24,penaltyFraction:0.01,gradientSteps:160,
    rule:'Use chronological walk-forward fitting and only labels available at the decision time. Compare against a simple baseline.'},
  explainableAI:{sideTolerance:1e-12,additivityTolerance:1e-8,
    rule:'SHAP explains model output, not causation. A one-feature counterfactual is constrained to observed values; joint realism is not guaranteed.'},
  devilsAdvocate:{alpha:0.05,minTestRows:32,minBlocks:8,maxBlocks:14,minRowsPerBlock:4,
    rule:'Correct for multiple tests; require a gain in both halves and without the best observation. Repeated overlapping releases are not independent replications.'},
  dataGuardian:{isolationSampleSize:48,isolationTrees:48,anomalyThreshold:0.6,jumpMultiplier:3,
    snapshotSkewMinutes:5,
    rule:'Separate observation, missing data, stale data and model inference. A statistical anomaly can be real news; preserve first-release values and forbid silent unit changes.'},
  sourceEngineer:{retryBudget:2,retryWindowMinutes:15,minMatchingObservations:10,
    rule:'Retry only reviewed public reads after fresh transport failures. Respect provider refusals and limits. Compare identity, unit, source and overlapping observations before any reserve use.'},
  quantAuditor:{zLookback:20,zThreshold:2,comparisonTolerance:1e-8,minBacktestRows:80,
    rule:'Recalculate independently. Test truncation and future-input perturbation; stop on lookahead or invalid signals. Forecast error is not trading profit.'},
  chiefMaintainer:{repeatEscalationRuns:3,recoveryProbabilityThreshold:0.35,recoveryHistoryLength:30,
    rule:'Prior forecasts and incident histories inform subsequent review, not permissions. Critical findings block publication, and no agent edits code, trades, exposes credentials or incurs new costs.'},
  ledger:{minimumLeadMinutes:5,maxRecordsPerMarket:120,
    rule:'Preserve first forecast, baseline, and first realized outcome. Unobserved or missing intervals are not zero and are not scored.'}
})

// Enforce the cross-agent protocol where one module hands off data to another.
// These are independent assertions on the result; they do not train a model,
// adjust a threshold, repair a failed score, or silently redefine a test.
export function checkResearchEvidence(study,at) {
  const fail=message=>{throw Error('Forskningsrapport · '+study.id+' · '+message)}
  const {test,validationEnd,review,explanation}=study
  if(!Array.isArray(test)||test.length<knowledge.devilsAdvocate.minTestRows||
    !Number.isSafeInteger(validationEnd)||validationEnd>test[0]?.origin||
    test.some((r,i)=>!Number.isSafeInteger(r.origin)||!Number.isSafeInteger(r.time)||
      r.time<=r.origin||r.time>at||(i>0&&r.origin<=test[i-1].origin)||
      (i>0&&r.time<=test[i-1].time)||
      ![r.actual,r.prediction,r.baseline].every(v=>Number.isFinite(v)&&v>=0)))fail('Ugyldig tidsmæssig testprotokol')
  const reconstruction=explanation?.contributions?.reduce((a,c)=>a+c.effect,explanation.base)
  if(!Number.isFinite(reconstruction)||!Number.isFinite(explanation?.prediction)||
      Math.abs(reconstruction-explanation.prediction)>=knowledge.explainableAI.additivityTolerance)
    fail('Forklaringsbidrag stemmer ikke')
  if(!review||review.id!==study.id||!(review.p>=0&&review.p<=review.adjusted&&review.adjusted<=1))
    fail('Ugyldig statistisk kontrol')
  // Independently recalculate the conditions for the strongest claim.
  if(review.verdict==='Robust i historisk test'){
    const deltas=test.map(r=>Math.abs(r.actual-r.baseline)-Math.abs(r.actual-r.prediction))
    const sum=xs=>xs.reduce((a,b)=>a+b,0),mid=Math.floor(deltas.length/2)
    if(review.adjusted>knowledge.devilsAdvocate.alpha||
      sum(deltas.slice(0,mid))<=0||sum(deltas.slice(mid))<=0||
      sum(deltas)-Math.max(...deltas)<=0)fail('For stærk konklusion for det målte belæg')
  }
}

// Outcome-only feedback. Use available paired observations; never score
// pending/missing outcomes or aggregate unlike markets into one success rate.
// For a model change, these are diagnostics (no automatic parameter tuning).
export function summarizeLearning(ledger) {
  const markets=new Map()
  for(const entry of ledger){
    if(!entry||typeof entry.id!=='string')continue
    let row=markets.get(entry.id)
    if(!row){row={id:entry.id,scored:0,unscored:0,modelError:0,baselineError:0};markets.set(entry.id,row)}
    if(![entry.actual,entry.prediction,entry.baseline].every(v=>Number.isFinite(v)&&v>=0)){
      row.unscored++;continue
    }
    row.scored++
    row.modelError+=Math.abs(entry.actual-entry.prediction)
    row.baselineError+=Math.abs(entry.actual-entry.baseline)
  }
  return [...markets.values()].sort((a,b)=>a.id.localeCompare(b.id)).map(row=>({
    id:row.id,scored:row.scored,unscored:row.unscored,
    modelMAE:row.scored?row.modelError/row.scored:null,
    baselineMAE:row.scored?row.baselineError/row.scored:null
  }))
}
