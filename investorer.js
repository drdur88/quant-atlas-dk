const search = document.querySelector('#q');
const group = document.querySelector('#sel');
const profiles = [...document.querySelectorAll('article')];
const normalize = text => text.toLocaleLowerCase('da').normalize('NFD').replace(/\p{M}/gu,'');
function filterProfiles() {
  const words = normalize(search.value.trim()).split(/\s+/);
  let count = 0;
  for (const profile of profiles) {
    const matches = words.every(word => normalize(profile.textContent).includes(word));
    profile.hidden = !matches || Boolean(group.value && profile.dataset.group !== group.value);
    if (!profile.hidden) count++;
  }
  document.querySelector('#count').textContent = count ? count + (count === 1 ? ' profil' : ' profiler') : 'Ingen profiler matcher. Prøv et andet søgeord eller en anden gruppe.';
}
search.addEventListener('input', filterProfiles);
group.addEventListener('change', filterProfiles);

const names = profiles.map(el => el.querySelector('h3').textContent);
const palette = ['#7df2bc','#ffbd76','#95c7ff','#f696ab','#d8c0ff','#ffe784','#5ed2e1','#d5ddbc'];
let selected = new Map();
try {
  const values = JSON.parse(localStorage.getItem('quantatlas.people') || '[]');
  selected = new Map(values.filter(([name, points]) => names.includes(name) && Number.isInteger(points) && points >= 1 && points <= 100));
} catch {}
function element(tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
}
const buttons = profiles.map((profile, index) => {
  const name = names[index];
  const button = element('button', '');
  button.className = 'pick';
  button.onclick = () => {
    if (selected.has(name)) selected.delete(name);
    else selected.set(name, 10);
    renderMix();
  };
  profile.append(button);
  return button;
});
function renderMix(focusName) {
  const mix = document.querySelector('#mix');
  mix.replaceChildren();
  const sum = [...selected.values()].reduce((a,b) => a+b, 0);
  let position = 0;
  const stops = [];
  const pairs = new Map();
  for (const [name, points] of selected) {
    const profile = profiles[names.indexOf(name)];
    const groupName = profile.querySelector('small').textContent;
    if (profile.dataset.group === 'Makkerpar') pairs.set(groupName, (pairs.get(groupName)||0)+1);
    const color = palette[stops.length % palette.length];
    const end = position + 100*points/sum;
    stops.push(color+' '+position+'% '+end+'%');
    const row = element('div',''); row.className='allocation';
    const dot = element('i',''); dot.className='dot'; dot.style.background=color;
    const input = element('input',''); input.type='number'; input.min=1; input.max=100; input.value=points;
    input.setAttribute('aria-label','Point til '+name);
    input.onchange = () => {
      selected.set(name,Math.min(100,Math.max(1,Math.round(Number(input.value)||1))));
      renderMix(name);
    };
    const remove = element('button','Fjern'); remove.setAttribute('aria-label','Fjern '+name);
    remove.onclick=()=>{selected.delete(name);renderMix();(document.querySelector('#mix input') || document.querySelector('#sample')).focus();};
    row.append(dot,element('span',name),input,element('strong',(end-position).toLocaleString('da',{maximumFractionDigits:1})+' %'),remove);
    mix.append(row);
    if(focusName===name) input.focus();
    position=end;
  }
  document.querySelector('.ring').style.background = stops.length ? 'conic-gradient('+stops.join(',')+')' : '';
  document.querySelector('#total').textContent=selected.size;
  const together=[...pairs].filter(([,n])=>n===2).map(([pair])=>pair);
  document.querySelector('#relations').textContent=together.length?'Makkerpar i dit udvalg: '+together.join(' · '):selected.size?'Tilføj begge personer i et makkerpar for at se forbindelsen.':'Vælg profiler i registret, eller begynd med eksemplet.';
  document.querySelector('#sample').hidden=selected.size>0;
  buttons.forEach((b,i)=>{const picked=selected.has(names[i]);b.textContent=picked?'Fjern fra portefølje':'Tilføj til portefølje';b.setAttribute('aria-pressed',String(picked));});
  try {localStorage.setItem('quantatlas.people',JSON.stringify([...selected]));} catch {}
}
document.querySelector('#sample').onclick=()=>{selected=new Map([['Howard Marks',40],['Bruce Karsh',25],['Li Lu',35]]);renderMix('Howard Marks');};
renderMix();
