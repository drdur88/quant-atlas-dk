import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  areas,levels,topics,byTopic,paths,byPath,url,overlap,progress,values,matches
} from '../learning-model.mjs'
import {resources,byLesson,languages,linkedLesson,resourceUrl,filterResources,subjects} from '../learning-resources.mjs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
const filled=value=>typeof value==='string'&&value.trim().length>0
const ids=list=>new Set(list.map(item=>item.id))

test('Learning: every indexed lesson has an exercise, a worked check and a usable reading link',()=>{
  assert.ok(topics.length>=50)
  assert.equal(byTopic.size,topics.length)
  for(const t of topics){
    assert.match(t.id,slug)
    assert.notEqual(t.id,'projekt')
    assert.equal(byTopic.get(t.id),t)
    for(const key of ['title','body','task','check','action'])assert.ok(filled(t[key]),t.id+' '+key)
    assert.ok(Number.isInteger(t.minutes)&&t.minutes>0,t.id)
    assert.equal(t.source.length,2,t.id)
    const [label,href]=t.source
    assert.ok(filled(label),t.id)
    const source=new URL(href)
    assert.equal(source.protocol,'https:',t.id)
    assert.ok(source.hostname.includes('.')&&!source.username&&!source.password,t.id)
    assert.doesNotMatch(href,/\s/)
  }
})

test('Learning: every lesson gets an extra open link distinct from the original references',()=>{
  const existing=new Set(topics.map(t=>t.source[1]))
  assert.equal(byLesson.size,topics.length)
  assert.equal(new Set(resources.map(r=>r.url)).size,resources.length)
  for(const item of resources){
    assert.ok(!existing.has(item.url),item.url)
    const address=new URL(item.url)
    assert.equal(address.protocol,'https:')
    assert.ok(!address.username&&!address.password)
    assert.doesNotMatch(item.url,/\s|utm_|\btoken=/i)
    assert.ok(['Guide','Kursus','Video','Bogkapitel','Værktøj','Øvelse','PDF'].includes(item.type))
    assert.ok(languages[item.lang])
    for(const field of ['title','provider','hint'])assert.ok(filled(item[field]))
    assert.ok(subjects(item).length>0)
    for(const id of subjects(item))assert.ok(byTopic.has(id),id)
    const [,path,id]=linkedLesson(item).href.split('/')
    assert.ok(byPath.get(path).ids.includes(id)&&subjects(item).includes(id))
  }
  for(const t of topics)assert.equal(byLesson.get(t.id).id,t.id)
})

test('Learning: the resource library keeps lesson order and links back to the selected track',()=>{
  assert.equal(resourceUrl(),'#learning-paths/resources')
  for(const track of paths){
    assert.equal(resourceUrl(track),resourceUrl()+'/'+track.id)
    const matches=filterResources({track})
    assert.deepEqual(matches.filter(r=>r.id).map(r=>r.id),track.ids)
    for(const item of matches){
      const id=track.ids.find(k=>subjects(item).includes(k))
      assert.ok(id)
      assert.deepEqual(linkedLesson(item,track),{title:byTopic.get(id).title,href:url(track,id)})
    }
  }
})

test('Learning: combine language, provider, format and track filters',()=>{
  assert.deepEqual(filterResources(),resources)
  const track=byPath.get('financial-data-scientist')
  const found=filterResources({track,lang:'EN',format:'Guide',term:'  SHAP xai '})
  assert.deepEqual(found,[byLesson.get('xai')])
  assert.deepEqual(filterResources({lang:'DA',term:'SHAP'}),[])
  assert.deepEqual(filterResources({lang:'DA',term:'Harvard'}),[])
  assert.ok(filterResources({term:'harvard',format:'Kursus'}).length>=2)
  assert.ok(filterResources({term:'renter',lang:'DA'}).includes(byLesson.get('rente')))
  assert.ok(filterResources({term:'okonomi'}).includes(byLesson.get('makro')))
  assert.ok(!filterResources({term:'ML'}).includes(byLesson.get('afkast')))
})

test('Learning: quizzes have distinct questions and options, one answer key and an explanation',()=>{
  assert.equal(new Set(topics.map(t=>t.q)).size,topics.length)
  for(const t of topics){
    assert.ok(filled(t.q)&&filled(t.why),t.id)
    assert.equal(t.answers.length,3,t.id)
    assert.ok(t.answers.every(filled),t.id)
    assert.equal(new Set(t.answers.map(s=>s.trim().toLowerCase())).size,3,t.id)
    assert.ok(Number.isInteger(t.correct)&&t.correct>=0&&t.correct<t.answers.length,t.id)
  }
})

test('Learning: lesson actions resolve to known views, actual entries, feed IDs and People profiles',()=>{
  // The two classic script datasets contain one JSON array each. Read them
  // as data so these checks run without a DOM, a server or third-party calls.
  const array=name=>JSON.parse(read(name).replace(/^[^=]*=\s*/,'').replace(/;?\s*$/,''))
  const targets=new Set([
    '#marked','#marked/centralbanker','#katalog','#lab/portefolje',
    '#energi/lagre/euGas','#energi/el/DK1/1/DK2',
    ...array('knowledge-data.js').map(x=>'#viden/'+x.id),
    ...array('data.js').map((_,id)=>'#katalog/kilde/'+id)
  ])
  for(const [,name] of read('investorer.html').matchAll(/<h3>([^<]+)<\/h3>/g)){
    targets.add('./investorer.html#profil/'+encodeURIComponent(name))
  }
  for(const [,tab] of read('radar.mjs').matchAll(/^\s*\['([a-z-]+)','[^']+','[a-z]+'\]/gm)){
    targets.add('#radar/'+tab)
  }
  for(const {id} of JSON.parse(read('status.json')).feeds){
    for(const tab of ['replay','afvigelser']){
      const base='#radar/'+tab
      if(targets.has(base))targets.add(base+'/'+id)
    }
  }
  for(const t of topics)assert.ok(targets.has(t.href),t.id+' → '+t.href)
})

test('Learning: every path is navigable, every lesson reachable, projects and total times agree',()=>{
  assert.ok(paths.filter(p=>p.kind==='role').length>=18)
  assert.ok(paths.filter(p=>p.kind==='skill').length>=9)
  assert.equal(byPath.size,paths.length)
  assert.deepEqual(new Set(paths.map(p=>p.area)),new Set(areas))
  assert.deepEqual(new Set(paths.map(p=>p.level)),new Set(levels))
  assert.deepEqual(new Set(paths.flatMap(p=>p.ids)),ids(topics))
  for(const p of paths){
    assert.equal(byPath.get(p.id),p)
    assert.match(p.id,slug)
    assert.ok(['role','skill'].includes(p.kind))
    for(const key of ['title','icon','intro','project','brief','criteria'])assert.ok(filled(p[key]),p.id+' '+key)
    assert.ok(p.stages.length>1&&p.stages.every(stage=>stage.length>0),p.id)
    assert.deepEqual(p.ids,p.stages.flat())
    assert.equal(new Set(p.ids).size,p.ids.length,p.id)
    assert.equal(p.minutes,p.ids.reduce((sum,id)=>sum+byTopic.get(id).minutes,0),p.id)
    assert.equal(url(p),'#learning-paths/'+p.id)
    for(const id of [...p.ids,'projekt'])assert.equal(url(p,id),url(p)+'/'+id)
  }
})

test('Learning: each path advances to its first undone lesson and needs its own project for completion',()=>{
  for(const p of paths){
    const done=new Set(['unknown'])
    const projects=new Set(paths.filter(other=>other!==p).map(other=>other.id))
    for(let i=0;i<=p.ids.length;i++){
      assert.deepEqual(progress(p,done,projects),{
        count:i,next:p.ids[i]??'projekt',finished:false,percent:Math.round(100*i/(p.ids.length+1))
      },p.id)
      if(i<p.ids.length)done.add(p.ids[i])
    }
    projects.add(p.id)
    const complete=progress(p,done,projects)
    assert.equal(complete.finished,true)
    assert.equal(complete.percent,100)
    done.delete(p.ids[0])
    const reopened=progress(p,done,projects)
    assert.equal(reopened.next,p.ids[0])
    assert.equal(reopened.finished,false)
    assert.ok(reopened.percent<100)
  }
})

test('Learning: parallel lessons may be completed out of order and shared work counts across paths',()=>{
  const role=byPath.get('quant-researcher'),skill=byPath.get('python-sql')
  const done=new Set(['python','afkast']),projects=new Set()
  assert.equal(progress(role,done,projects).next,'statistik')
  assert.equal(progress(role,done,projects).count,2)
  assert.equal(progress(skill,done,projects).count,2)
  done.delete('afkast')
  assert.equal(progress(skill,done,projects).count,1)
  assert.equal(progress(role,done,projects).next,'afkast')
})

test('Learning: overlap partitions every pair without double counting or changing lesson order',()=>{
  for(const a of paths)for(const b of paths){
    const {shared,left,right}=overlap(a,b)
    assert.deepEqual(shared,a.ids.filter(id=>b.ids.includes(id)))
    assert.deepEqual(new Set([...shared,...left]),new Set(a.ids))
    assert.deepEqual(new Set([...shared,...right]),new Set(b.ids))
    assert.equal(shared.length+left.length,a.ids.length)
    assert.equal(shared.length+right.length,b.ids.length)
    assert.deepEqual(left,overlap(b,a).right)
  }
})

test('Learning: search folds Danish letters, combines own-title, keyword and lesson matches, and ignores order',()=>{
  const find=query=>paths.filter(p=>matches(p,query)).map(p=>p.id)
  assert.deepEqual(find('  '),paths.map(p=>p.id))
  for(const [native,ascii,id] of [
    ['VÆRDIANSÆTTELSE','vaerdiansaettelse','valuation'],
    ['ØKONOM','okonom','macro-analyst'],
    ['RÅVARER','ravarer','energy-trader']
  ]){
    assert.ok(find(native).includes(id))
    assert.deepEqual(find(ascii),find(native))
  }
  assert.ok(find('  SQL   scientist  ').includes('financial-data-scientist'))
  assert.deepEqual(find('scientist sql'),find('sql scientist'))
  assert.ok(find('SHAP').includes('financial-ml'))
  assert.deepEqual(find('python xyz1234'),[])
  assert.deepEqual(find('.*['),[])
})

test('Learning: untrusted saved values keep only unique known string IDs in their original order',()=>{
  for(const input of [null,undefined,true,4,'afkast',{0:'data',length:1}])assert.deepEqual(values(input,byTopic),[])
  const raw=Object.freeze(['afkast',null,'__proto__',{},['data'],'finans',4,'python','constructor','afkast','<script>'])
  assert.deepEqual(values(raw,byTopic),['afkast','python'])
  assert.deepEqual(values(raw,byPath),['finans'])
})
