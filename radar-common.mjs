export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const num=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('da-DK',{maximumFractionDigits:d}):'–'
export const signed=(v,d=2)=>(v>0?'+':'')+num(v,d)
export const date=(v,time=false)=>v&&Number.isFinite(+new Date(v))?new Date(v).toLocaleString('da-DK',
  time?{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Copenhagen'}:{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'–'
export const score=v=>'<span class="rd-score'+(v.flag?' hot':'')+'">'+num(v.score,1)+'</span>'
export function read(key,fallback){
  try{return JSON.parse(localStorage.getItem('qa-radar-'+key))??fallback}catch{return fallback}
}
export function save(key,value){
  try{localStorage.setItem('qa-radar-'+key,JSON.stringify(value));return true}
  catch{window.toast?.('Browseren kunne ikke gemme ændringen. Hent en lokal kopi.');return false}
}
export function download(name,content,type='text/plain'){
  const url=URL.createObjectURL(new Blob([content],{type:type.includes(';')?type:type+';charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
export function line(points,big=false){
  const values=points.slice(big?-70:-26).map(x=>x[1]).filter(Number.isFinite)
  if(values.length<2)return ''
  const w=big?540:97,h=big?136:35,m=big?10:4
  const lo=Math.min(...values),hi=Math.max(...values)
  const xy=values.map((v,i)=>[+(m+i*(w-2*m)/(values.length-1)).toFixed(1),lo===hi?h/2:+(m+(hi-v)*(h-2*m)/(hi-lo)).toFixed(1)])
  const path='M'+xy.join('L'),[x,y]=xy.at(-1)
  return `<svg class="rd-line" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    ${big?[10,39,68,97,126].map(n=>'<path d="M10 '+n+'H530" stroke="currentColor" opacity=".18" stroke-dasharray="3 4"/>').join(''):''}
    <path d="${path}V${h}H${m}Z" fill="currentColor" opacity=".085"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="${big?2.45:1.75}" stroke-linejoin="round"/>
    <circle cx="${x}" cy="${y}" r="${big?5:3}" fill="currentColor"/></svg>`
}
export function watchlist(){
  const values=read('watch',[])
  return Array.isArray(values)?values.filter(Number.isInteger):[]
}
export function toggleWatch(id){
  const ids=watchlist()
  return save('watch',ids.includes(id)?ids.filter(i=>i!==id):[...ids,id])
}
export const noteKey='journal-v1'
export function notes(){
  const entries=read(noteKey,[])
  return Array.isArray(entries)?entries.filter(x=>x&&typeof x.title==='string'&&typeof x.body==='string'):[]
}
