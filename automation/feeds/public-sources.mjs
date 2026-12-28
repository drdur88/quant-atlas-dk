import {fetchQuarterPower} from './power.mjs'
import {unemployment,unemploymentSource,initialVintage} from './unemployment.mjs'
import {corn,cornSource} from './corn.mjs'

// Preserve the catalogue's measurement, frequency and units. Only select these
// public readers when the corresponding provider credential is absent.
const fred=(id,since,source)=>({
  sourceUrl:'https://fred.stlouisfed.org/series/'+id,
  attribution:source+' via FRED · '+id,
  run:async({get,csv})=>{
    const [header,...body]=csv(await get('https://fred.stlouisfed.org/graph/fredgraph.csv?id='+id+'&cosd='+since+'-01-01'))
    if(!['observation_date','DATE'].includes(header?.[0])||header[1]!==id)throw Error('FRED column mismatch')
    return body.flatMap(([t,raw])=>{
      if(!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(t)||!/^[-+]?\d+(?:\.\d+)?$/.test(raw))return []
      if(id==='A191RL1Q225SBEA'&&![1,4,7,10].includes(Number(t.slice(5,7))))return []
      return [[t,Number(raw)]]
    })
  }
})
const register='https://find-and-update.company-information.service.gov.uk/advanced-search/get-results?status=active&type=plc'
async function companies({get}){
  const html=await get(register)
  // Never count rows on page one. Verify both active filters and use only
  // the total count shown by Companies House, which repeats above and below.
  const inputs=html.match(/<input\b[^>]*>/gi)||[]
  for(const [name,value] of [['status','active'],['type','plc']]){
    const checked=inputs.filter(tag=>/\schecked(?=[\s=>])/i.test(tag)&&new RegExp('\\bname=["\x27]'+name+'["\x27]','i').test(tag))
    if(!checked.length||checked.some(tag=>!new RegExp('\\bvalue=["\x27]'+value+'["\x27]','i').test(tag)))throw Error('Companies House filter mismatch')
  }
  const totals=[...html.matchAll(/<p\b[^>]*class=["'][^"']*govuk-heading-m[^"']*["'][^>]*>\s*([\d,]+) results\s*<\/p>/gi)]
    .map(m=>Number(m[1].replaceAll(',','')))
  if(new Set(totals).size!==1||!Number.isSafeInteger(totals[0])||totals[0]<=0)throw Error('Invalid Companies House result count')
  return [[new Date().toISOString().slice(0,10),totals[0]]]
}
export const publicSources={
  24:{
    sourceUrl:'https://alfred.stlouisfed.org/series?seid=UNRATE',
    attribution:unemploymentSource.attribution+'. Direkte fra BLS eller ved sammenligning af to på hinanden følgende udgivelser hos ALFRED.',
    run:async ctx=>{
      try{return await unemployment(ctx)}catch{return initialVintage(ctx)}
    }
  },
  32:fred('A191RL1Q225SBEA',2000,'Bureau of Economic Analysis · realt BNP, årliggjort kvartalsvækst'),
  38:fred('RSAFS',2021,'U.S. Census Bureau · sæsonkorrigeret detailhandel og restauranter'),
  59:{sourceUrl:register,attribution:'Companies House · offentligt register, aktive PLC-selskaber',run:companies},
  70:{
    sourceUrl:'https://www.energidataservice.dk/tso-electricity/DayAheadPrices',
    licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    attribution:'Energinet, Energi Data Service · DK1 i EUR/MWh ved starten af hvert kvarter',
    run:async({get})=>{
      const now=Date.now(),zones=await fetchQuarterPower(get,now,'EUR')
      return zones.find(v=>v.id==='DK1')?.points.filter(([t])=>t<=now).slice(-120)||[]
    }
  },
  71:{...cornSource,run:corn}
}

export function selectSource(spec,env){
  const fallback=publicSources[spec.id]
  if(!fallback||!spec.secret||env[spec.secret])return spec
  return {...spec,...fallback,secret:null,publicAlternative:true}
}
