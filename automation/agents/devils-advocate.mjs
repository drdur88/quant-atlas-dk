import {knowledge} from './knowledge.mjs'
const policy=knowledge.devilsAdvocate
// Challenge preselected hypotheses on chronological, paired holdout forecasts.
// A positive difference means lower MAE for the model, in percentage points.
// The reference forecast is supplied by the experiment, never fit on this set.
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const {alpha}=policy

// Under the null, exchanging the model and reference losses within whole
// blocks leaves the joint distribution unchanged (independent symmetric
// block signs). Enumerate all assignments, including the observed one and
// all ties. Long memory across blocks or a regime change can invalidate this
// approximation. Blocks follow observation order, not elapsed calendar time.
function blockTest(deltas,blocks){
  const sums=[]
  for(let i=0;i<blocks;i++){
    const start=Math.floor(i*deltas.length/blocks)
    const end=Math.floor((i+1)*deltas.length/blocks)
    sums.push(sum(deltas.slice(start,end)))
  }
  // Flipping a subset subtracts twice its sum from the observed gain.
  // Count every subset whose gain is at least the observed gain.
  const tolerance=64*Number.EPSILON*sum(deltas.map(Math.abs))
  function count(i,flipped){
    if(i===blocks)return Number(flipped<=tolerance)
    return count(i+1,flipped)+count(i+1,flipped+sums[i])
  }
  return count(0,0)/(2**blocks)
}

function evaluate({id,test}){
  const result={id,p:1,adjusted:1,blocks:0,first:null,second:null,withoutLargest:null,
    verdict:'Usikkert',concerns:[]}
  const deltas=[]
  if(!Array.isArray(test)||test.length<2){
    result.concerns.push('Der mangler parrede prognoser i testperioden.')
    return result
  }
  for(const [i,row] of test.entries()){
    if(!row||![row.time,row.actual,row.prediction,row.baseline].every(Number.isFinite)||
        row.actual<0||(i>0&&row.time<=test[i-1].time)){
      result.concerns.push('En måling er ugyldig, gentaget eller ude af rækkefølge.')
      return result
    }
    const delta=Math.abs(row.baseline-row.actual)-Math.abs(row.prediction-row.actual)
    // Equal decimal distances can differ by one rounding step in binary.
    const roundoff=16*Number.EPSILON*Math.max(row.actual,Math.abs(row.prediction),Math.abs(row.baseline))
    deltas.push(Math.abs(delta)<=roundoff?0:delta)
  }
  if(!Number.isFinite(sum(deltas.map(Math.abs)))){
    result.concerns.push('Prognosefejlene kan ikke sammenlignes på denne skala.')
    return result
  }
  const split=Math.floor(deltas.length/2)
  result.first=mean(deltas.slice(0,split))
  result.second=mean(deltas.slice(split))
  const rest=deltas.slice()
  const best=deltas.reduce((j,d,i)=>d>deltas[j]?i:j,0)
  rest.splice(best,1)
  result.withoutLargest=mean(rest)
  // At least eight contiguous blocks, at least four observations per block.
  // Short or unusable tests count in the family with a conservative p of 1.
  if(deltas.length<policy.minTestRows){
    result.concerns.push('Der kræves mindst 32 testobservationer til bloktesten.')
    return result
  }
  result.blocks=Math.min(policy.maxBlocks,Math.max(policy.minBlocks,Math.floor(deltas.length/policy.minRowsPerBlock)))
  result.p=blockTest(deltas,result.blocks)
  if(mean(deltas)<=0){
    result.verdict='Ingen forbedring'
    result.concerns.push('Modellens gennemsnitlige absolutte fejl er mindst lige så stor som referencens.')
  }else{
    if(result.first<=0||result.second<=0)
      result.concerns.push('Forbedringen ses kun i én halvdel af testperioden.')
    if(result.withoutLargest<=0)
      result.concerns.push('Fordelen forsvinder, når den mest fordelagtige observation udelades.')
  }
  return result
}

// Holm step-down covers all supplied hypotheses in this report, including
// failed tests. It does not account for repeated releases or prior exploration.
export function challenge(cases){
  const results=cases.map(evaluate)
  const sorted=results.slice().sort((a,b)=>a.p-b.p)
  let adjusted=0
  for(const [i,item] of sorted.entries()){
    adjusted=Math.max(adjusted,Math.min(1,item.p*(sorted.length-i)))
    item.adjusted=adjusted
    if(!item.blocks||item.verdict==='Ingen forbedring')continue
    if(adjusted>alpha)
      item.concerns.push('Efter Holms korrektion er p-værdien over 0,05.')
    if(!item.concerns.length)item.verdict='Robust i historisk test'
  }
  return results
}
