import {readFileSync} from 'node:fs'

// Search the curated catalogue as data. Never execute it or make requests to
// guessed endpoints. Similarity suggests providers to review, not substitutes.
const text=readFileSync(new URL('../../data.js',import.meta.url),'utf8')
let catalogue=[]
try{
  const rows=JSON.parse(text.trim().replace(/^const\s+data\s*=\s*/,'').replace(/;$/,''))
  if(Array.isArray(rows)&&rows.every(r=>typeof r?.[0]==='string'&&Array.isArray(r[6])&&Array.isArray(r[10])&&
    r[10].every(t=>typeof t==='string')))catalogue=rows
}catch{/* Catalogue suggestions are optional. */}
const tags=row=>new Set(row[10].map(word=>word.toLowerCase().trim()).filter(t=>t.length>=3&&
  !['api-nøgle','api','csv','data','gratis','global','usa','olie','oil','gas','crypto'].includes(t)))
const vectors=catalogue.map(tags)
const counts=new Map()
for(const vec of vectors)for(const term of vec)counts.set(term,(counts.get(term)||0)+1)
const weight=t=>Math.log((1+vectors.length)/(1+counts.get(t)))**2
const norm=vec=>Math.sqrt([...vec].reduce((s,t)=>s+weight(t),0))
export function relatedProviders(id){
  const origin=catalogue[id]
  if(!origin)return []
  const hits=[]
  for(const [index,other] of catalogue.entries()){
    if(id===index||other[1]===origin[1]||other[2]!==origin[2]||other[4]!=='Gratis'||
       !other[6].some(type=>['API','Excel','CSV','JSON'].includes(type)))continue
    if(other[3]!==origin[3]&&other[3]!=='Global'&&origin[3]!=='Global')continue
    const overlap=[...vectors[id]].filter(t=>vectors[index].has(t))
    if(overlap.length<2)continue
    const similarity=overlap.reduce((s,t)=>s+weight(t),0)/(norm(vectors[id])*norm(vectors[index]))
    if(similarity>=0.28)hits.push({id:index,name:other[0],similarity})
  }
  return hits.sort((a,b)=>b.similarity-a.similarity).slice(0,2)
}
