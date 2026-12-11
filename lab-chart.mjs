const mint = '#008974', slate = '#8495ae';
let chartSerial = 0;
const date = new Intl.DateTimeFormat('da-DK', {day:'numeric',month:'short',timeZone:'UTC'});
const fullDate = new Intl.DateTimeFormat('da-DK', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const hm = t => new Date(t).toISOString().slice(11,16);
const percent = (n,d=2) => {
  const v = +(n*100).toFixed(d);
  return (v>0?'+':v<0?'−':'') + Math.abs(v).toLocaleString('da-DK',{minimumFractionDigits:d,maximumFractionDigits:d}) + ' %';
};
function scale(values, mode) {
  if(mode==='position') return [0, 1, .25];
  const min = Math.min(0,...values), max = Math.max(0,...values);
  const target = (max-min||.01)/4;
  const base = 10**Math.floor(Math.log10(target));
  const step = [1,1.5,2,2.5,3,4,5,7.5,10].find(x=>x*base>=target*.94)*base;
  let lo = Math.floor(min/step), hi = Math.ceil(max/step);
  if(lo===hi) return mode==='dd' ? [-.01,0,.0025] : [-.005,.005,.0025];
  return [lo*step,hi*step,step];
}
// Time runs in observation order, so bank holidays don't introduce synthetic observations.
export function drawLabChart(el, rows, mode='return', hourly=false, benchmarkLabel='Køb og behold', selection) {
  const w = el.clientWidth, h = el.clientHeight;
  el.onclick=el.onpointermove=el.onpointerdown=el.onpointerleave=el.onkeydown=el.onblur=el.onfocus=el.onpointercancel=null;
  el.replaceChildren();
  if(!w || !h || !rows?.length) return;
  const pos = mode==='position', dd = mode==='dd', last = rows.length-1;
  const a = rows.map(r=>pos ? r.position : dd ? r.drawdown : r.equity-1);
  const b = pos ? [] : rows.map(r=>dd ? r.benchmarkDD : r.benchmark-1);
  const [low,high,step] = scale([...a,...b],mode);
  const digits = Math.min(5,Math.max(0,Number((step*100).toPrecision(6)).toString().split('.')[1]?.length || 0));
  const tick = v => pos ? Math.round(v*100)+' %' : percent(v,digits);
  const left = Math.max(45,Math.max(tick(low).length,tick(high).length)*6.2+10);
  const right=w-8, top=12, bottom=h-29, count=Math.round((high-low)/step);
  const x = i => left+(right-left)*i/Math.max(1,last);
  const y = v => bottom-(bottom-top)*(v-low)/(high-low);
  const p = v => v.toFixed(2);
  const path = vs => vs.map((v,i)=> i===0?'M'+p(x(0))+' '+p(y(v)):pos?'V'+p(y(v))+'H'+p(x(i)):'L'+p(x(i))+' '+p(y(v))).join('');
  const stroke = path(a), uid='qaLabFill'+(++chartSerial);
  let svg = '<svg viewBox="0 0 '+w+' '+h+'" width="100%" height="100%" aria-hidden="true" style="display:block;font:11px Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums" fill="#637386">';
  svg+='<defs><linearGradient id="'+uid+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+mint+'" stop-opacity=".14"/><stop offset="1" stop-color="'+mint+'" stop-opacity=".005"/></linearGradient></defs>';
  for(let i=0;i<=count;i++){
    const value=low+step*i, sy=p(y(value));
    svg+='<path d="M'+left+' '+sy+'H'+right+'" stroke="'+(Math.abs(value)<step/10?'#bccad2':'#e6ecf0')+'"/><text x="'+(left-10)+'" y="'+sy+'" dy=".34em" text-anchor="end">'+tick(value)+'</text>';
  }
  const span = rows[last].time-rows[0].time;
  const useTime = hourly && span<86400000;
  const both = hourly && !useTime && w>545;
  // End labels extend inwards. Reserve an extra half-label at both ends.
  const n = Math.min(rows.length, Math.max(2, Math.min(7, Math.floor((right-left)/(both?108:62)))));
  for(let i=0;i<n;i++){
    const k=Math.round(last*i/Math.max(1,n-1)), t=rows[k].time;
    const label=useTime?hm(t):date.format(t)+(both?' '+hm(t):'');
    svg+='<text x="'+p(x(k))+'" y="'+(h-5)+'" text-anchor="'+(!i?'start':i===n-1?'end':'middle')+'">'+label+'</text>';
  }
  svg+='<path d="'+stroke+'L'+right+' '+bottom+'H'+left+'Z" fill="url(#'+uid+')"/>';
  if(!pos) svg+='<path d="'+path(b)+'" fill="none" stroke="'+slate+'" stroke-width="1.8" stroke-dasharray="5 4" stroke-linejoin="round"/>';
  svg+='<path d="'+stroke+'" fill="none" stroke="'+mint+'" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round"/>';
  svg+='<circle cx="'+right+'" cy="'+p(y(a[last]))+'" r="3.8" fill="'+mint+'" stroke="white" stroke-width="1.5"/>';
  svg+='<g visibility="hidden"><line y1="'+top+'" y2="'+bottom+'" stroke="#738697" stroke-dasharray="3 3"/><circle r="4" fill="'+mint+'" stroke="#fff" stroke-width="1.8"/>'+(pos?'':'<circle r="3.7" fill="'+slate+'" stroke="#fff" stroke-width="1.6"/>')+'</g></svg>';
  el.innerHTML=svg+'<div hidden style="pointer-events:none;position:absolute;z-index:2;min-width:158px;padding:10px 12px;border-radius:8px;background:#0c1e2e;color:white;box-shadow:0 3px 12px #0c1e2e22;font:12px/1.5 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap"></div>';
  const tip = el.lastElementChild, cursor = el.querySelector('g');
  const [line,one,two] = cursor.children;
  el.tabIndex=0;
  el.style.touchAction='pan-y';
  el.style.cursor='crosshair';
  el.setAttribute('role','slider');
  el.setAttribute('aria-label',(pos?'Eksponering':dd?'Fald fra seneste top':'Akkumuleret afkast')+'. Brug piletasterne til at se værdier.');
  el.setAttribute('aria-valuemin','0');
  el.setAttribute('aria-valuemax',String(last));
  let index = selection?.index ?? last;
  const value = v => pos ? (v*100).toLocaleString('da-DK',{maximumFractionDigits:2})+' %' : percent(v);
  function select(i,visible=true){
    index=Math.min(last,Math.max(0,i));
    const t=rows[index].time, title=fullDate.format(t)+(hourly?' · '+hm(t)+' UTC':'');
    const label=pos?'Eksponering':selection?'Strategi':'Portefølje';
    el.setAttribute('aria-valuenow',String(index));
    el.setAttribute('aria-valuetext',title+', '+label+' '+value(a[index])+(pos?'':', '+benchmarkLabel+' '+value(b[index])));
    const sx=x(index);
    line.setAttribute('x1',sx);line.setAttribute('x2',sx);
    one.setAttribute('cx',sx);one.setAttribute('cy',y(a[index]));
    if(two){two.setAttribute('cx',sx);two.setAttribute('cy',y(b[index]))}
    cursor.setAttribute('visibility',visible||selection&&index!==last?'visible':'hidden');
    if(!visible){tip.hidden=true;return}
    const entry=(name,v,c)=>'<div style="display:flex;justify-content:space-between;gap:14px"><span>'+name+'</span><b style="color:'+c+'">'+value(v)+'</b></div>';
    tip.innerHTML='<div style="font-size:11px;color:#c5d3df;margin-bottom:5px">'+title+'</div>'+entry(label,a[index],'#66e9ce')+(pos?'':entry(benchmarkLabel,b[index],'#d9e4ee'));
    tip.hidden=false;
    const tw=tip.offsetWidth, th=tip.offsetHeight;
    tip.style.left=Math.max(0,Math.min(w-tw,sx+tw+14<=w?sx+14:sx-tw-14))+'px';
    tip.style.top=Math.max(0,Math.min(h-th,y(a[index])-th/2))+'px';
  }
  function hide(){select(selection?.index??index,false)}
  function commit(){
    if(!selection)return;
    selection.index=index;
    selection.onCommit(index);
  }
  hide();
  el.onpointerdown=el.onpointermove=e=>{
    const x0=e.clientX-el.getBoundingClientRect().left;
    select(Math.round(last*(x0-left)/(right-left)));
  };
  el.onpointerleave=el.onpointercancel=el.onblur=hide;
  if(selection)el.onclick=e=>{
    // Click commits a date. Merely moving a mouse or scrolling on touch never does.
    const x0=e.clientX-el.getBoundingClientRect().left;
    select(Math.round(last*(x0-left)/(right-left)));
    commit();hide();
  };
  el.onfocus=()=>select(index);
  el.onkeydown=e=>{
    if(e.key==='Escape'){ hide();return }
    const next={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index+1,ArrowDown:index-1,Home:0,End:last};
    if(Object.hasOwn(next,e.key)){e.preventDefault();select(next[e.key]);commit()}
  };
}
