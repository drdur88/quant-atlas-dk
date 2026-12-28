import {knowledge} from './knowledge.mjs'
const policy=knowledge.explainableAI
// For an additive linear predictor, integrating over the empirical background
// gives the exact interventional Shapley value w_j (x_j - E[X_j]). The model's
// centering constants can differ from a supplied reference population.
const format=new Intl.NumberFormat('da-DK',{maximumSignificantDigits:3})
const vector=(row,n)=>Array.isArray(row)&&row.length===n&&Array.from(row).every(Number.isFinite)
const observed=(row,n)=>vector(row,n)&&row.every(v=>v>=0)
const sum=items=>items.reduce((a,b)=>a+b,0)
const side=(value,threshold)=>Math.abs(value-threshold)<=policy.sideTolerance*Math.max(1,Math.abs(value),Math.abs(threshold))
  ?0:Math.sign(value-threshold)

export function explain({names,features,center,weights,intercept,threshold,background}){
  const n=names?.length
  if(!Array.isArray(names)||!n||new Set(names).size!==n||
    Array.from(names).some(name=>typeof name!=='string'||!name.trim())||
    !observed(features,n)||!vector(center,n)||!vector(weights,n)||
    !Number.isFinite(intercept)||!Number.isFinite(threshold)||threshold<0||
    !Array.isArray(background)||!background.length||!Array.from(background).every(row=>observed(row,n))){
    throw new TypeError('Ugyldige modeldata til SHAP.')
  }
  const predict=row=>intercept+sum(row.map((v,j)=>weights[j]*(v-center[j])))
  const means=features.map((_,j)=>sum(background.map(row=>row[j]))/background.length)
  const base=predict(means),prediction=predict(features)
  const contributions=names.map((name,j)=>({
    name,value:features[j],mean:means[j],effect:weights[j]*(features[j]-means[j])||0
  }))
  if(![base,prediction,...means,...contributions.map(c=>c.effect)].every(Number.isFinite)){
    throw new RangeError('Udefineret bidrag til prognosen.')
  }

  // Restrict each proposal to an observed value, with other coordinates
  // within the training ranges. This does not imply joint historical support.
  // Minimize the fraction of the observed range that changes across features.
  const ranges=features.map((_,j)=>{
    let min=Infinity,max=-Infinity
    for(const row of background){
      min=Math.min(min,row[j])
      max=Math.max(max,row[j])
    }
    return {min,max}
  })
  const before=side(prediction,threshold)
  let counterfactual=null,best=Infinity
  if(before)for(const [j,{min,max}] of ranges.entries()){
    if(!weights[j]||min===max||features.some((v,i)=>i!==j&&(v<ranges[i].min||v>ranges[i].max)))continue
    for(const row of background){
      const to=row[j],distance=Math.abs(to-features[j])/(max-min)
      if(distance>=best)continue
      const changed=features.slice()
      changed[j]=to
      const candidate=predict(changed)
      if(!Number.isFinite(candidate)||candidate<0||side(candidate,threshold)!==-before)continue
      counterfactual={name:names[j],from:features[j],to,prediction:candidate}
      best=distance
    }
  }

  const main=contributions.reduce((a,b)=>Math.abs(b.effect)>Math.abs(a.effect)?b:a)
  const driver=main.effect===0?'Alle bidrag er nul.':
    '»'+main.name+'« bidrog mest og trak skønnet '+format.format(Math.abs(main.effect))+
    ' procentpoint '+(main.effect>0?'op':'ned')+' fra modellens gennemsnit.'
  const summary=driver+' SHAP forklarer modellens skøn. Bidragene kan ikke fastslå årsager.'+
    (counterfactual?' Ved ændring af ét input holdes resten fast, selv om de kan følges ad.':'')
  return {base,prediction,contributions,counterfactual,summary}
}
