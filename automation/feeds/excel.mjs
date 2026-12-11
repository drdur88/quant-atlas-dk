// Small, bounded value reader for downloaded public data. Only the requested sheet
// is materialised. No macros, external references or formulas are executed.
import {unzipSync} from 'fflate';
const MiB=1024*1024, utf8=new TextDecoder();
function check(ok){ if(!ok) throw new Error('Ugyldig, for stor eller ikke understøttet Excel-fil'); }
function view(b){return new DataView(b.buffer,b.byteOffset,b.byteLength)}
function readText(b,wide){
  check(b.length<=131072);
  let s='';
  for(let p=0;p<b.length;p+=wide?2:1)s+=String.fromCharCode(wide?b[p]+256*b[p+1]:b[p]);
  return s;
}
function sheet(sheets,which){
  const s=typeof which==='number'?sheets[which]:sheets.find(s=>s.name.trim().toLowerCase()===String(which).trim().toLowerCase());
  if(!s) throw new Error('Excel-ark ikke fundet');
  return s;
}
function rowStore(){
  const rows=[];let cells=0,slots=0;
  return {
    save(y,x,v){
      if(v==null || typeof v==='number'&&!Number.isFinite(v))return;
      check(++cells<=350000 && Number.isInteger(x)&&x>=0&&x<4096 && Number.isInteger(y)&&y>=0&&y<120000);
      const r=rows[y]??=[];
      slots+=Math.max(0,x+1-r.length);check(slots<=1800000);
      r[x]=v;
    },
    finish(){check(cells>0);for(let i=0;i<rows.length;i++)rows[i]??=[];return rows}
  }
}
function unesc(s){return s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,k)=>k[0]==='#'?String.fromCodePoint(k[1]==='x'?parseInt(k.slice(2),16):Number(k.slice(1))):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[k])}
function attr(a,k){const m=a.match(new RegExp('(?:^|\\s)'+k+'\\s*=\\s*["\']([^"\']*)["\']'));return m?unesc(m[1]):''}
function rich(xml){
  let text='';
  for(const m of xml.matchAll(/<t\b[^>]*>([^<]*)<\/t>/g))text+=unesc(m[1]);
  return text;
}
function xlsx(b,which){
  let entries=0,total=0;
  const read=paths=>unzipSync(b,{filter:f=>{
    check(++entries<=8000);
    if(!paths.includes(f.name))return false;
    total+=Math.max(f.size,f.originalSize);
    check(total<=19*MiB && f.originalSize<=15*MiB && f.size<=b.length);
    return true;
  }});
  const book='xl/workbook.xml',rels='xl/_rels/workbook.xml.rels',strings='xl/sharedStrings.xml';
  const meta=read([book,rels]);check(meta[book]&&meta[rels]&&meta[book].length+meta[rels].length<MiB);
  const xml=utf8.decode(meta[book]),links=utf8.decode(meta[rels]);
  const sheets=Array.from(xml.matchAll(/<sheet\b([^>]*)>/g),m=>({name:attr(m[1],'name'),id:attr(m[1],'r:id')}));
  const selected=sheet(sheets,which);
  const rel=Array.from(links.matchAll(/<Relationship\b([^>]*)>/g)).find(m=>attr(m[1],'Id')===selected.id);
  check(rel);
  let path=attr(rel[1],'Target');
  path=path.startsWith('/')?path.slice(1):'xl/'+path.replace(/^\.\//,'');
  check(/^xl\/worksheets\/[\w.-]+\.xml$/i.test(path));
  const data=read([strings,path]);check(data[path]);
  const ss=[];
  if(data[strings]) {
    const items=utf8.decode(data[strings]).split(/<si\b[^>]*>/);check(items.length<=140001);
    for(let i=1;i<items.length;i++)ss.push(rich(items[i].split('</si>')[0]));
  }
  const table=rowStore(),body=utf8.decode(data[path]);
  // Scan cell openings once. Skip self-closing cells rather than consuming the next value.
  const tag=/<c\b([^>]*)>/g; let m;
  while((m=tag.exec(body))){
    const a=m[1]; if(a.endsWith('/'))continue;
    const end=body.indexOf('</c>',tag.lastIndex);check(end>=0);
    const c=body.slice(tag.lastIndex,end);tag.lastIndex=end+4;
    const ref=/^([A-Z]+)(\d+)$/.exec(attr(a,'r')); if(!ref)continue;
    let col=0;for(const ch of ref[1])col=col*26+ch.charCodeAt(0)-64;
    const t=attr(a,'t'),raw=c.match(/<v\b[^>]*>([^<]*)<\/v>/)?.[1];
    if(t==='e'||(t!=='inlineStr'&&(raw==null||raw==='')))continue;
    const v=t==='inlineStr'?rich(c):t==='s'?ss[+raw]:t==='b'?raw==='1':t==='d'?(Date.parse(raw)/86400000+25569):t==='str'?unesc(raw):Number(raw);
    table.save(Number(ref[2])-1,col-1,v);
  }
  return table.finish();
}
// CFB allocation tables, including the mini stream used by short workbooks.
function workbook(b){
  const d=view(b),u=p=>d.getUint32(p,true);
  if(d.getUint16(0,true)===0x0809)return b;
  check(u(0)===0xe011cfd0 && u(4)===0xe11ab1a1);
  const size=2**d.getUint16(30,true);check((size===512||size===4096)&&d.getUint16(32,true)===6);
  const N=Math.floor(b.length/size)-1;check(N>1);
  const pos=i=>{check(i>=0&&i<N);return (i+1)*size};
  let ids=[],di=u(68);
  for(let p=76;p<512;p+=4)if(u(p)<N)ids.push(u(p));
  check(u(72)<=64);
  for(let j=0;j<u(72);j++){
    const p=pos(di);
    for(let q=p;q<p+size-4;q+=4)if(u(q)<N)ids.push(u(q));
    di=u(p+size-4);
  }
  check(ids.length>=u(44)&&u(44)<=Math.ceil(N*4/size)+8);
  const fat=i=>u(pos(ids[Math.floor(i*4/size)])+i*4%size);
  function chain(id,n,small=false,mini,mt){
    check(n<=b.length);
    const block=small?64:size,seen=new Set(),out=new Uint8Array(n);let p=0;
    while(p<n&&id!==0xfffffffe){
      check(!seen.has(id));seen.add(id);
      const source=small?mini:b,o=small?id*64:pos(id);
      check(o+block<=source.length);
      const len=Math.min(n-p,block);out.set(source.subarray(o,o+len),p);p+=len;
      id=small?mt.getUint32(id*4,true):fat(id);
    }
    return out.subarray(0,p);
  }
  const dir=chain(u(48),Math.min(b.length,MiB)),dv=view(dir);let root,wb;
  for(let p=0;p+128<=dir.length;p+=128){
    const len=dv.getUint16(p+64,true);if(len<2||len>64)continue;
    const name=readText(dir.subarray(p,p+len-2),true);
    const entry=[dv.getUint32(p+116,true),dv.getUint32(p+120,true)];
    if(dir[p+66]===5)root=entry;
    if(dir[p+66]===2&&/^(Workbook|Book)$/i.test(name))wb=entry;
  }
  check(wb&&wb[1]>0);
  if(wb[1]>=u(56))return chain(...wb);
  check(root);return chain(...wb,true,chain(...root),view(chain(u(60),u(64)*size)));
}
// BIFF8 shared strings may switch encodings over CONTINUE records.
function stringsOf(chunks){
  let idx=0,at=0,chunk=chunks[0];const ss=[];
  function next(){chunk=chunks[++idx];at=0;check(chunk&&chunk.length)}
  const byte=()=>{if(at===chunk.length)next();return chunk[at++]};
  const word=()=>byte()+256*byte(),dword=()=>word()+65536*word();
  dword();const n=dword();check(n<140000);
  for(let i=0;i<n;i++){
    let chars=word(),flags=byte(),rich=flags&8?word():0,ext=flags&4?dword():0,s='';
    while(chars){
      if(at===chunk.length){next();flags=byte()}
      const w=flags&1?2:1,take=Math.min(chars,Math.floor((chunk.length-at)/w));check(take>0);
      s+=readText(chunk.subarray(at,at+take*w),w===2);
      at+=take*w;chars-=take;
    }
    let skip=rich*4+ext;
    while(skip){if(at===chunk.length)next();const k=Math.min(chunk.length-at,skip);skip-=k;at+=k}
    ss.push(s);
  }
  return ss;
}
function xls(b,which){
  const a=workbook(b),d=view(a),u=p=>d.getUint32(p,true),w=p=>d.getUint16(p,true);
  const sheets=[];let ss=[],table=rowStore();
  const flt=new DataView(new ArrayBuffer(8));
  function rk(n){flt.setUint32(4,n&~3,true);return ((n&2)?n>>2:flt.getFloat64(0,true))/(n&1?100:1)}
  function scan(off,meta){
    while(off+4<=a.length){
      const id=w(off),len=w(off+2),p=off+4;off=p+len;check(off<=a.length);
      if(id===10)break;
      if(meta){
        if(id===0x2f)throw new Error('Krypteret regneark');
        if(id===0x85&&len>=8&&a[p+5]===0){
          const wide=a[p+7]&1,size=a[p+6]*(wide?2:1);
          check(8+size<=len);sheets.push({name:readText(a.subarray(p+8,p+8+size),wide),offset:u(p)});
        }
        if(id===0xfc){
          const chunks=[a.subarray(p,off)];
          while(off+4<=a.length&&w(off)===0x3c){const next=off+4+w(off+2);check(next<=a.length&&chunks.length<2048);chunks.push(a.subarray(off+4,next));off=next}
          ss=stringsOf(chunks);
        }
      }else if(len>=6){
        let y=w(p),x=w(p+2),v;
        if(id===0x203&&len>=14)v=d.getFloat64(p+6,true);
        else if(id===6&&len>=14&&w(p+12)!==65535)v=d.getFloat64(p+6,true);
        else if(id===0x27e&&len>=10)v=rk(u(p+6));
        else if(id===0xfd&&len>=10)v=ss[u(p+6)];
        else if(id===0x205&&len>=8&&!a[p+7])v=!!a[p+6];
        else if(id===0x204&&len>=9){const wide=a[p+8]&1,n=w(p+6)*(wide?2:1);check(n+9<=len);v=readText(a.subarray(p+9,p+9+n),wide)}
        else if(id===0xbd){for(let z=p+4;z+6<=off-2;z+=6)table.save(y,x++,rk(u(z+2)))}
        table.save(y,x,v);
      }
    }
  }
  scan(0,true);scan(sheet(sheets,which).offset,false);
  return table.finish();
}
export function excel(bytes,sheetNameOrZeroBasedNumber=0){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  check(b.length>32&&b.length<=8*MiB);
  return b[0]===0x50&&b[1]===0x4b?xlsx(b,sheetNameOrZeroBasedNumber):xls(b,sheetNameOrZeroBasedNumber);
}
