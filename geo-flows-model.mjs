import {countries} from './globe-gazetteer.mjs'
import {goods,tradeSource} from './geo-flows-data.mjs'

const names=Intl.DisplayNames?new Intl.DisplayNames('da',{type:'region',style:'short',fallback:'none'}):null
const areas=new Map(countries.map(([id,lat,lon,en])=>[id,{id,lat,lon,name:names?.of(id)||en}]))
export const denmark=areas.get('DK')
export function tradeRows(source,group='TOT',direction='1',prior=false){
  const data=tradeSource(source)
  const g=goods.findIndex(([code])=>group===code)
  if(g<0||!['1','2'].includes(direction))throw Error('Ukendt varesnit')
  const offset=1+4*g+(direction==='2'?2:0)
  const index=offset+(prior?1:0)
  const total=data.items.find(row=>row[0]==='W1')[index]
  const rows=data.items.filter(row=>areas.has(row[0])&&row[index]>0).map(row=>({
    ...areas.get(row[0]),value:row[index],previous:prior?null:row[offset+1],
    share:total>0?row[index]/total*100:null
  })).sort((a,b)=>b.value-a.value)
  return {rows,total}
}

// Schematic maritime itineraries for comparing travel distances. These are
// hand-drawn examples, not observations of individual ships or navigational aids.
const suez=[32.437,30.593],bab=[43.35,12.789],cape=[18.5,-35.7],panama=[-79.767,9.121]
const sing=[[103.707,1.272],[103.65,1.15],[103.4,1.23],[102.68,1.52],[100.3,3.8],[98,5.8],[95,6.6],[80.6,5]]
const rot=[[0,50.35],[1.5,50.97],[2,51.58],[3.6,52],[4.07,51.99]]
const red=[...sing,[60,10],[51.8,12.45],[45,12.25],[43.48,12.55],bab,[42.65,14],[40,19.5],[37.3,23.5],[34.1,27.3],[33.68,27.93],[33.08,28.6],[32.7,29.28],[32.53,29.86],suez,[32.33,31.36],[32.2,32.4],[25,34],[15,35.32],[11.3,37.31],[9.2,37.75],[5,38],[-1,36.6],[-5.755,35.942],[-9.65,36.5],[-10,43.6],[-5.7,49],...rot]
const africa=[...sing,[52,-25],[32,-35.3],[22,-35.8],cape,[12,-33],[-5,-10],[-13,3],[-18.68,14.7],[-18.5,24],[-19,29],[-14.5,33],[-10,43.6],[-5.7,49],...rot]
const atlantic=[[-74.05,40.65],[-74.02,40.58],[-73.85,40.37],[-73.2,36.5],[-72.8,32],[-73,25],[-73.4,22.2],[-74.1,20.13],[-75.2,18.55],[-79.96,9.6],[-79.9,9.32]]
const pacific=[[-104,16],[-116,25],[-117.65,32.4],[-118.244,33.756]]
const canal=[...atlantic,panama,[-79.51,8.85],[-79.7,7.05],[-80.5,6.6],[-85,8],[-95,12],...pacific]
const horn=[...atlantic.slice(0,4),[-58,12],[-48,6],[-34,-4],[-34,-12],[-40,-24],[-52,-37],[-63,-53],[-67.3,-56.65],[-75,-56.55],[-79,-46],[-82,-18],[-88,1],[-100,12],...pacific]
const baltic=[[13.22,55.15],[12.72,55.27]]
const north=[[12.17,56.32],[11.65,56.7],[11.3,57.55]]
const sound=[...baltic,[12.851,55.508],[12.77,55.78],[12.65,56.035],...north]
const belt=[...baltic,[12.7,54.86],[12.35,54.53],[11.6,54.5],[11.17,54.55],[10.97,54.87],[10.95,55.34],[10.92,55.62],[10.84,55.81],[11.06,56.13],[11.25,56.55],...north.slice(-1)]
const asia={from:'Singapore',to:'Rotterdam',via:'Kap det Gode Håb',viaPoint:cape,normal:red,detour:africa,center:[44,9,1.05]}
export const corridors={
  chokepoint1:{...asia,name:'Suezkanalen',blocked:suez},
  chokepoint4:{...asia,name:'Bab el-Mandeb',blocked:bab},
  chokepoint2:{name:'Panamakanalen',from:'New York',to:'Los Angeles',via:'Kap Horn',viaPoint:[-67.3,-56.65],normal:canal,detour:horn,blocked:panama,center:[-78,-8,1.07]},
  chokepoint10:{name:'Øresund',from:'Syd for Skåne',to:'Kattegat',via:'Storebælt',viaPoint:[10.95,55.34],normal:sound,detour:belt,blocked:[12.851,55.508],center:[12,56.08,26]}
}
const rad=Math.PI/180
export function miles(path){
  let distance=0
  for(let i=1;i<path.length;i++){
    const [lon,lat]=path[i-1],[x,y]=path[i]
    const h=Math.sin((y-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(y*rad)*Math.sin((x-lon)*rad/2)**2
    distance+=2*6371.0088*Math.asin(Math.sqrt(Math.min(1,h)))/1.852
  }
  return distance
}
export const defaults={closed:100,days:7,divert:50,knots:16}
export function impact(id,passages,settings={}){
  if(!Object.hasOwn(corridors,id))throw Error('Ukendt passage')
  const {normal,detour}=corridors[id]
  const params={...defaults,...settings}
  const {closed,days,divert,knots}=params
  for(const [key,min,max] of [['closed',0,100],['days',1,30],['divert',0,100],['knots',8,25]]){
    if(!Number.isFinite(params[key])||params[key]<min||params[key]>max)throw Error('Ugyldig antagelse')
  }
  const short=miles(normal),long=miles(detour),extra=long-short
  const hours=extra/knots
  const counts=Number.isFinite(passages)&&passages>=0
  const affected=counts?passages/7*days*closed/100:null
  const rerouted=counts?affected*divert/100:null
  const waiting=counts?affected-rerouted:null
  const vesselDays=counts?rerouted*hours/24+waiting*days/2:null
  return {short,long,extra,hours,affected,rerouted,waiting,vesselDays}
}
