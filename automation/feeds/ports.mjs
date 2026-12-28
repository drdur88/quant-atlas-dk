// PortWatch_chokepoints_database and PortWatch_ports_database, IMF / Oxford.
// Static coordinates identify reporting sites. Quantities come from the daily tables.
import {csv} from './engine.mjs'

const passages = [
 ['Suezkanalen',32.437,30.593],['Panamakanalen',-79.767,9.121],['Bosporus',29.092,41.169],
 ['Bab el-Mandeb',43.35,12.789],['Malaccastrædet',102.665,1.517],['Hormuzstrædet',56.86,26.297],
 ['Kap det Gode Håb',20.883,-34.927],['Gibraltarstrædet',-5.755,35.942],['Doverstrædet',1.506,51.03],
 ['Øresund',12.851,55.508],['Taiwanstrædet',119.831,24.724],['Koreastrædet',129.209,34.131],
 ['Tsugarustrædet',140.353,41.328],['Luzonstrædet',121.352,20.489],['Lombokstrædet',115.801,-8.419],
 ['Ombaistrædet',125.091,-8.399],['Bohaistrædet',120.9,38.373],['Torresstrædet',142.248,-9.863],
 ['Sundastrædet',105.775,-5.967],['Makassarstrædet',119.257,0.352],['Magellanstrædet',-69.595,-52.64],
 ['Yucatánkanalen',-85.647,21.815],['Windwardpassagen',-73.698,19.986],['Monapassagen',-67.711,18.449],
 ['Balabacstrædet',117.115,7.414],['Beringstrædet',-165.55,65.966],['Mindorostrædet',120.403,12.468],
 ['Kertjstrædet',36.544,45.267]
].map(([name,lon,lat],i)=>({id:'chokepoint'+(i+1),name,lon,lat}))
const ports = [
 [1188,'Shanghai',121.644,31.192],[1114,'Rotterdam',4.215,51.922],[664,'Los Angeles–Long Beach',-118.244,33.756],
 [1201,'Singapore',103.707,1.272],[815,'New York–New Jersey',-74.179,40.633],[446,'Hamborg',9.964,53.516],
 [67,'Aarhus',10.229,56.151],[1065,'Busan',128.939,35.090],[311,'Durban',31.023,-29.882],
 [744,'Jebel Ali',55.078,24.999],[1160,'Santos',-46.337,-23.917],[729,'Melbourne',144.918,-37.828],
 [776,'Mumbai–Nhava Sheva',72.94,18.917],[1350,'Vancouver',-123.029,49.29],[481,'Houston',-95.14,29.72],
 [254,'Colombo',79.84,6.95],[908,'Piræus',23.604,37.952],[1305,'Tokyo',139.793,35.606],
 [184,'Buenos Aires',-58.352,-34.62],[824,'Ningbo',121.882,29.921]
].map(([i,name,lon,lat])=>({id:'port'+i,name,lon,lat}))
const base='https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/'
const sum=vs=>vs.reduce((a,b)=>a+b,0)
async function load(get,sites,service,field,unit){
 const where=field==='n_total'?'1=1':"portid IN ("+sites.map(s=>"'"+s.id+"'").join(',')+")"
 const query=base+service+'/FeatureServer/0/query?where='+encodeURIComponent(where)+'&outFields=date,portid,portname,'+(field==='n_total'?'n_total,n_container,n_dry_bulk,n_general_cargo,n_roro,n_tanker':field)+'&orderByFields=date%20DESC&resultRecordCount='+sites.length*16+'&returnGeometry=false&f=json'
 let data
 try{
  data=JSON.parse(await get(query))
  if(!data?.features?.length) throw Error('PortWatch kunne ikke levere data')
 }catch(error){
  if(field!=='n_total')throw error
  // The ArcGIS FeatureServer sometimes returns a JSON 429. Use the same
  // official Hub export as the Suez feed and retain only the last six weeks.
  const cutoff=new Date(Date.now()-42*86400000).toISOString().slice(0,10).replaceAll('-','/')
  const text=await get('https://hub.arcgis.com/api/v3/datasets/3da2b9ca97684916b75c4013f95d18ab_0/downloads/data?format=csv&spatialRefId=4326&where=1%3D1',
    {linesMatching:line=>line.slice(0,10)>=cutoff,timeoutMs:35000})
  const [header,...rows]=csv(text)
  const fields=['n_total','n_container','n_dry_bulk','n_general_cargo','n_roro','n_tanker']
  const idx=Object.fromEntries(['portid','date',...fields].map(k=>[k,header.indexOf(k)]))
  data={features:rows.map(row=>{
   const attributes={portid:row[idx.portid],date:row[idx.date]?.replaceAll('/','-')}
   for(const k of fields)if(/^\d+$/.test(row[idx[k]]))attributes[k]=Number(row[idx[k]])
   return {attributes}
  })}
 }
 const byId=new Map(sites.map(s=>[s.id,new Map()]))
 for(const row of data.features){
  const a=row.attributes
  if(!a || !byId.has(a.portid) || !Number.isFinite(a[field]) || a[field]<0)continue
  const t=typeof a.date==='number'?a.date:typeof a.date==='string'?Date.parse(a.date):NaN
  if(!Number.isFinite(t) || t<1546300800000 || t>Date.now()+86400000)continue
  byId.get(a.portid).set(Math.floor(t/86400000),a)
 }
 const result=[]
 for(const s of sites){
  const m=byId.get(s.id)
  if(m.size<14)continue
  const end=Math.max(...m.keys())
  const rows=Array.from({length:14},(_,i)=>m.get(end-13+i))
  const points=rows.map(a=>a?.[field])
  if(!points.every(Number.isFinite))continue
  const item={...s,date:new Date(end*86400000).toISOString().slice(0,10),url:'https://portwatch.imf.org/',value:sum(points.slice(7)),previous:sum(points.slice(0,7)),unit,points}
  if(field==='n_total')item.types=rows.map(a=>{
   const classes=[a.n_container,a.n_dry_bulk,a.n_general_cargo,a.n_roro,a.n_tanker]
   return classes.every(v=>Number.isSafeInteger(v)&&v>=0)&&sum(classes)===a.n_total?classes:null
  })
  result.push(item)
 }
 if(!result.length)throw Error('PortWatch mangler to hele ugers observationer')
 return result
}
export async function fetchPassages(get){return load(get,passages,'Daily_Chokepoints_Data','n_total','passager')}
export async function fetchPorts(get){return load(get,ports,'Daily_Ports_Data','import','ton import')}
