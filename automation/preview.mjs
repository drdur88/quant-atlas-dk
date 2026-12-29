// Run node automation/preview.mjs [output-directory]. Keep both HTML files
// together so that navigation between the atlas and investor profiles works.
import {mkdirSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const output=resolve(process.argv[2]||join(root,'automation','preview'))
mkdirSync(output,{recursive:true})
if(realpathSync(root)===realpathSync(output))throw Error('Vælg en separat mappe til forhåndsvisning.')
const read=name=>readFileSync(join(root,name),'utf8')
const uri=(type,bytes)=>'data:'+type+';base64,'+Buffer.from(bytes).toString('base64')
const asset=(type,name)=>uri(type,readFileSync(join(root,name)))
const brand=asset('image/svg+xml','brand.svg')
const texture=asset('image/jpeg','earth-texture.jpg')
const font=asset('font/woff2','Inter.woff2')
const licenses=asset('text/plain;charset=utf-8','globe-licenses.txt')
const embedded=value=>JSON.stringify(value).replaceAll('<','\\u003c')

const snapshots={'investorer.html':read('investorer.html')}
for(const name of ['archive','energy','filings','monitor','papers','status','world','world-50m']){
  snapshots[name+'.json']=read(name+'.json')
}
for(const dir of ['history','arena']){
  for(const name of readdirSync(join(root,dir))){
    if(/^(?:index|research|maintenance|globe|coverage|impact|\d{4}-\d\d)\.json$/.test(name))snapshots[dir+'/'+name]=read(dir+'/'+name)
  }
}

// Only serve the embedded responses. Keep the same Response interface as the
// live site, including cancellation, repeated reads and JSON integrity checks.
function offlineFetch(files){
  const base=new URL('./',location.href).href
  window.fetch=async (input,options={})=>{
    const signal=options.signal||input?.signal
    signal?.throwIfAborted()
    const url=new URL(input instanceof Request?input.url:input,location.href)
    url.hash=url.search=''
    const key=url.href.startsWith(base)?url.href.slice(base.length):''
    if(!Object.hasOwn(files,key))return new Response(null,{status:404})
    return new Response(files[key],{headers:{'Content-Type':key.endsWith('.html')?'text/html':'application/json'}})
  }
}

// Relative imports cannot resolve from data URLs. Give each module one stable
// bare specifier, including lazy routes and imports with cache-busting queries.
const imports={}
for(const name of readdirSync(root).filter(n=>/^[\w.-]+\.mjs$/.test(n))){
  const js=read(name)
    .replace(/(['"])\.\/([\w.-]+\.mjs)(?:\?[^'"]*)?\1/g,'$1qa/$2$1')
    .replace(/(import\(\s*['"])\.\/radar-/g,'$1qa/radar-')
    .replace(/(import\(\s*['"]qa\/radar-['"]\s*\+\s*\w+\s*\+\s*['"]\.mjs)\?[^'"]+(['"]\))/g,'$1$2')
    .replaceAll('./earth-texture.jpg',texture)
    .replaceAll('./earth-night.jpg',asset('image/jpeg','earth-night.jpg'))
    .replace('id="show3d">Google Maps 3D','id="show3d" disabled>Google Maps 3D kræver netadgang')
    .replaceAll('href="./globe-licenses.txt"','download="globe-licenses.txt" href="'+licenses+'"')
  imports['qa/'+name]=uri('text/javascript',js)
}

function classic(name){
  let js=read(name)
  if(name==='navigation.js'){
    js=js.replace(/(const home\s*=\s*people\s*\?\s*)['"]\.\/['"]/,"$1'./index.html'")
      .replaceAll('./brand.svg',brand)
  }
  if(name==='market.js'){
    js=js.replace(/^function openStream\(\w+\)\s*\{[\s\S]*?^\}/m,'function openStream(){}')
      .replace(/Live viser handler fra [^']+/,'Forhåndsvisningen viser seneste gemte timelukning.')
    if(/\bnew\s+WebSocket\s*\(/.test(js))throw Error('Kunne ikke deaktivere livekurser i forhåndsvisningen.')
  }
  return uri('text/javascript',js.replaceAll('./#','./index.html#'))
}

function page(name){
  const main=name==='index.html'
  const setup='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' data:; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; connect-src \'none\'; base-uri \'none\'">'+
    '<script type="text/plain" id="inter-license">'+read('Inter-OFL.txt')+'</script>'+
    (main?'<script type="importmap">'+embedded({imports})+'</script>'+
      '<script>('+offlineFetch.toString()+')('+embedded(snapshots)+')</script>':'')
  const html=read(name)
    .replace(/(name="atlas-snapshot" content=")\d+/,(_,start)=>start+JSON.parse(snapshots['status.json']).now)
    .replace(/<link rel="preload"[^>]+>/g,'')
    .replace(/<link rel="icon"[^>]+>/g,'<link rel="icon" href="'+brand+'">')
    .replace(/<link rel="stylesheet" href="(?:\.\/)?([\w.-]+\.css)(?:\?[^"]*)?">/g,
      (_,file)=>'<style>'+read(file).replaceAll('Inter.woff2',font)+'</style>')
    .replace(/<script([^>]*) src="(?:\.\/)?([\w.-]+)(?:\?[^"]*)?"><\/script>/g,(_,attrs,file)=>{
      if(file.endsWith('.mjs')){
        if(!imports['qa/'+file])throw Error('Ukendt modul '+file)
        return '<script type="module">import "qa/'+file+'"</script>'
      }
      // Preserve defer and execution order for scripts sharing a global scope.
      return '<script'+attrs+' src="'+classic(file)+'"></script>'
    })
    .replace(/<meta charset="utf-8">/,meta=>meta+setup)
    .replace('<body>','<body><div style="background:#07564f;color:white;text-align:center;padding:4px 8px;font:550 12px/1.35 Inter,sans-serif">Forhåndsvisning · gemt udtræk</div>')
  writeFileSync(join(output,name),html)
  console.log(join(output,name),Math.ceil(Buffer.byteLength(html)/1024)+' kB')
}
page('index.html')
page('investorer.html')
