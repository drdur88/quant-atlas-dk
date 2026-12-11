const day=86400000
const num=n=>n.toLocaleString('da-DK',{maximumFractionDigits:1})
export function change(a){
 if(!Number.isFinite(a.value)||!Number.isFinite(a.previous))return null
 return a.unit==='%'?a.value-a.previous:a.previous>0?(a.value-a.previous)/a.previous*100:null
}
export function deltaText(a){
 const n=change(a)
 return n===null?'–':(n>0?'+':'')+num(n)+(a.unit==='%'?' pp.':' %')
}
export function onDate(a,date){
 const i=13-Math.round((Date.parse(a.date)-Date.parse(date))/day)
 if(!(i>=7&&i<=13)||a.points?.length!==14)return null
 return {...a,value:a.points[i],previous:a.points[i-7],date,periodEnd:a.date}
}
export function mapSignal(a,now){
 if(a.state){
  const n=Math.max(0,Math.ceil((a.next-now)/60000))
  const t=n<60?n+' min':n<1440?Math.floor(n/60)+' t '+(n%60)+' min':Math.floor(n/1440)+' d'
  return {label:a.city+' · '+t,level:n<=60?1:n<=240?.55:.1}
 }
 if(a.stories)return {label:a.city,level:Math.min(1,a.value/10)}
 if(a.detail&&a.date&&!Number.isFinite(a.value))return {label:a.city+' · '+new Date(a.date).toLocaleDateString('da-DK',{day:'numeric',month:'short'}),level:Math.max(.1,1-(now-Date.parse(a.date))/(30*day))}
 const n=change(a)
 return {label:a.city+' · '+deltaText(a),level:n===null?0:Math.min(1,Math.abs(n)/(a.unit==='%'?5:20))}
}
export function strongest(rows){
 return (rows||[]).filter(r=>change(r)!==null&&!r.cached).sort((a,b)=>Math.abs(change(b))-Math.abs(change(a)))[0]
}
