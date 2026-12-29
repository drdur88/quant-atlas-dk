import {globalNewsSources,collectionKey,globalNewsMaxAge,globalNewsLanguages,globalNewsRegions,newsArticleUrl,newsSourceCredit} from './global-news-sources.mjs?v=6'
const $=id=>document.getElementById(id)
const stamp=t=>Number.isFinite(t)&&t>0?new Date(t).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',dateStyle:'medium',timeStyle:'short'}):'Ikke endnu'
const normalized=s=>s.normalize('NFKC').toLowerCase()
function element(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
function anchor(url,text){const a=element('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function opts(select,all,items){select.replaceChildren(new Option(all,''),...items.map(([v,t])=>new Option(t,v)))}
export function newsSnapshot(world,now=Date.now()){
 return globalNewsSources.map(s=>{
  const g=world?.[collectionKey(s)]??{},items=(Array.isArray(g.items)?g.items:[]).filter(a=>a?.sourceId===s.id&&a.lang===s.lang&&typeof a.title==='string'&&a.title.length<=360&&newsArticleUrl(a.url,s)&&Number.isFinite(a.time)&&a.time<=now&&now-a.time<=globalNewsMaxAge&&Array.isArray(a.regions)&&a.regions.every(r=>globalNewsRegions.includes(r))&&['published','updated','source-date'].includes(a.timeKind)&&typeof a.author==='string'&&(!s.authorRequired||a.author))
  const status=!g.attempted?'Afventer første hentning':!g.success?'Ingen validerede overskrifter':g.attempted>g.success?'Senest gemt · nyere forsøg uden validerede overskrifter':now-g.success>2*s.periodHours*3600000?'Senest gemt · forsinket':!items.length?'Ingen aktuelle overskrifter':'Hentet'
  return {s,g,items,status}
 })
}
export async function translateHeadline(title,sourceLanguage,targetLanguage,api=globalThis.Translator,onProgress=()=>{}){
 if(!api?.create||sourceLanguage===targetLanguage)return null
 let translator
 try{
  // Called directly from a click handler; any model download is explicitly initiated.
  translator=await api.create({sourceLanguage,targetLanguage,monitor(m){m.addEventListener('downloadprogress',e=>onProgress(Math.round(e.loaded*100)))}})
  const result=await translator.translate(title)
  return typeof result==='string'&&result.trim()&&result.trim()!==title.trim()?result.trim():null
 }catch{return null}
 finally{translator?.destroy?.()}
}
let snapshot=[],limit=20,mounted=false,full=false,pendingHeadline=null
// A country-panel link can prefill the existing news filters once. The
// original public title stays in memory; no query parameters, location,
// personal state, request, or automatic translation are added.
export function queueNewsHeadline({sourceId,title,url}={}){
 const source=globalNewsSources.find(s=>s.id===sourceId)
 if(!source||typeof title!=='string'||!title.trim()||title.length>360)return false
 const canonical=newsArticleUrl(url,source);if(!canonical)return false
 pendingHeadline={title,url:canonical,lang:source.lang,publisher:source.publisher}
 return true
}
const translations=new Map()
function render(){
 if(!full)return
 const q=normalized($('globalNewsQuery').value.trim()),lang=$('globalNewsLang').value,region=$('globalNewsRegion').value,source=$('globalNewsPublisher').value,target=$('globalNewsTarget').value
 const activeFilters=[q,lang,region,source].filter(Boolean).length
 $('globalNewsFilterSummary').textContent='Filtrér og oversæt'+(activeFilters===1?' · 1 aktivt filter':activeFilters?' · '+activeFilters+' aktive filtre':'')
 const all=snapshot.flatMap(row=>row.items.map(a=>({a,row}))).sort((x,y)=>y.a.time-x.a.time)
 const matches=all.filter(({a,row})=>(!lang||a.lang===lang)&&(!region||a.regions.includes(region))&&(!source||row.s.publisher===source)&&normalized(a.title+' '+a.author+' '+row.s.label).includes(q))
 $('globalNewsSummary').textContent=matches.length+' af '+all.length+' overskrifter · '+new Set(snapshot.filter(x=>x.items.length).map(x=>x.s.publisher)).size+' udgivere med aktuelle overskrifter · '+snapshot.filter(x=>x.items.length).length+' sprogudgaver/kilder'+(snapshot.some(x=>Number.isFinite(x.g.success)&&x.g.success>0)?' · Seneste validerede hentning '+stamp(Math.max(...snapshot.map(x=>Number.isFinite(x.g.success)?x.g.success:0))):' · Ingen valideret hentning endnu')
 const list=$('globalNewsList');list.replaceChildren()
 for(const {a,row:{s,status}} of matches.slice(0,limit)){
  const card=element('article',null,'global-news-card')
  const meta=element('div',null,'global-news-meta')
  meta.append(element('span',s.label),element('span',s.kind),element('span',a.regions.join(' / ')+' · '+({ 'publisher-category':'Udgivers kategori','editorial-scope':'Udgivers regionalt fokus',unknown:'Region ukendt'}[a.regionBasis]||'Region ukendt')))
  const time=element('time',({published:'Publiceret ',updated:'Opdateret ','source-date':'Kildedato '}[a.timeKind])+stamp(a.time));time.dateTime=new Date(a.time).toISOString();meta.append(time);card.append(meta)
  const title=anchor(a.url,a.title);title.className='global-news-title';title.lang=a.lang;title.dir='auto';card.append(title)
  const credit=element('div',null,'global-news-meta');credit.append(element('span',newsSourceCredit(s,a)),anchor(s.licenseUrl||s.rights,s.license),element('span',status));card.append(credit)
  if(s.translateAllowed&&a.lang!==target){
   const key=a.url+'|'+target+'|'+a.title,out=element('p',null,'global-news-translation');out.setAttribute('aria-live','polite')
   const button=element('button','Oversæt overskrift','outlined');button.type='button'
   const fallback=()=>{out.replaceChildren(element('span','Ingen maskinoversættelse til det valgte sprog tilgængelig her. '),anchor(a.url,'Åbn originalen'),element('span',' og brug eventuelt browserens Oversæt-funktion.'))}
   if(translations.has(key)){out.textContent='Maskinoversættelse via QuantAtlas’ browserfunktion (ikke verificeret): '+translations.get(key);out.lang=target;out.dir='auto'}
   button.onclick=async()=>{button.disabled=true;out.textContent='Oversætter på enheden… (browseren kan hente en sprogpakke)';const result=await translateHeadline(a.title,a.lang,target,globalThis.Translator,p=>{out.textContent='Henter sprogpakke: '+p+' %'});button.disabled=false;if(result){translations.set(key,result);out.textContent='Maskinoversættelse via QuantAtlas’ browserfunktion (ikke verificeret): '+result;out.lang=target;out.dir='auto'}else fallback()}
   card.append(button,out)
  }else if(!s.translateAllowed&&a.lang!==target){card.append(element('p','Oversættelse i QuantAtlas ikke aktiveret for denne kilde. Se originalen.','global-news-translation'))}
  list.append(card)
 }
 if(!matches.length)list.append(element('p','Ingen aktuelle overskrifter matcher. Se kildestatus nedenfor; sprog og regioner er ikke garanteret dækket.','w-empty'))
 $('globalNewsMore').hidden=matches.length<=limit
}
export function paintGlobalNews(world,isFull){
 const panel=$('globalNews');if(!panel)return
 full=isFull;panel.hidden=!full
 if(!full)return
 snapshot=newsSnapshot(world)
 if(!mounted){
  mounted=true;opts($('globalNewsLang'),'Alle sprog',Object.entries(globalNewsLanguages));opts($('globalNewsRegion'),'Alle regioner',globalNewsRegions.map(x=>[x,x]));opts($('globalNewsPublisher'),'Alle udgivere',[...new Set(globalNewsSources.map(s=>s.publisher))].map(x=>[x,x]));opts($('globalNewsTarget'),'Oversættelse', [['da','Dansk'],...Object.entries(globalNewsLanguages).filter(([lang])=>lang!=='da')]);$('globalNewsTarget').remove(0);$('globalNewsTarget').value='da'
  const wide=matchMedia('(min-width: 700px)'),details=$('globalNewsFilterDetails')
  details.open=wide.matches
  wide.addEventListener('change',e=>{details.open=e.matches})
  for(const id of ['globalNewsLang','globalNewsRegion','globalNewsPublisher','globalNewsQuery','globalNewsTarget'])$(id).addEventListener('input',()=>{limit=20;render()})
  $('globalNewsReset').onclick=()=>{for(const id of ['globalNewsLang','globalNewsRegion','globalNewsPublisher','globalNewsQuery'])$(id).value='';limit=20;render()}
  $('globalNewsMore').onclick=()=>{limit+=20;render()}
 }
 const selected=pendingHeadline
 if(selected){
  pendingHeadline=null;limit=20
  $('globalNewsQuery').value=selected.title;$('globalNewsLang').value=selected.lang;$('globalNewsPublisher').value=selected.publisher;$('globalNewsRegion').value=''
  $('globalNewsFilterDetails').open=true
 }
 const statusList=$('globalNewsStatus');statusList.replaceChildren()
 for(const {s,g,items,status} of snapshot){
  const row=element('li');row.append(anchor(s.discovery,s.label),element('span',status+' · '+items.length+' aktuelle · seneste vellykkede '+stamp(g.success)+' · seneste forsøg '+stamp(g.attempted)),anchor(s.rights,'Brugsvilkår'));statusList.append(row)
 }
 render()
 if(selected)requestAnimationFrame(()=>{if(full){const links=[...$('globalNewsList').querySelectorAll('.global-news-title')];const target=links.find(a=>a.href===selected.url)||links[0]||$('globalNewsQuery');target.focus()}})
}
