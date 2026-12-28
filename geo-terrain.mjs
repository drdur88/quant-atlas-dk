// The viewer and its tile providers load only when the user requests local 3D.
// A versioned, integrity-checked MapLibre bundle keeps the base globe independent.
const library='https://cdn.jsdelivr.net/npm/maplibre-gl@5.15.0/dist/maplibre-gl.'
const integrity={
  js:'sha384-YhF9vhIfvucb/wOyTQ2aaSCaHO3Tzp/lb74ZMq7t2VBHZfrW3+FojKSxIEVynxN8',
  css:'sha384-mnM9NG1099tBMNxdDQNDKIxYcn/fmqQXFJvbT5l1MsrWvzfxBEffceBsw75/cW2R'
}
let engine,viewer
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const scenes=[
  ['Mont Blanc',6.865,45.832,11.3,61,-22],
  ['København',12.589,55.678,15.2,58,27],
  ['Manhattan',-74.009,40.708,15,62,-21],
  ['Suezkanalen',32.55,29.953,11,54,10],
  ['Gibraltarstrædet',-5.602,35.965,9.5,58,97],
  ['Hongkong',114.161,22.282,15,59,158]
]
export function terrainViews({lon,lat,zoom}={}){
  const valid=Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lat)<=90&&Math.abs(lon)<=180
  const local=valid&&Math.abs(lat)<=85
  const start=zoom===1&&lon===-17&&lat===29
  const z=Number.isFinite(zoom)?clamp(7.7+Math.log2(Math.max(1,zoom)),8.5,14.5):10
  const views=scenes.map(([name,x,y,level,pitch,bearing])=>({name,center:[x,y],zoom:level,pitch,bearing}))
  if(local)views.unshift({name:'Globus · midtpunkt',center:[lon,lat],zoom:z,pitch:52,bearing:0})
  return {views,initial:local&&start?1:0,polar:valid&&!local}
}

export function terrainStyle(){
  return {
    version:8,
    sources:{
      photo:{type:'raster',tileSize:256,maxzoom:14,
        tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg']},
      heights:{type:'raster-dem',encoding:'terrarium',tileSize:256,maxzoom:14,
        tiles:['https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png']},
      city:{type:'vector',url:'https://tiles.openfreemap.org/planet'}
    },
    terrain:{source:'heights',exaggeration:1},
    sky:{'sky-color':'#4081b5','sky-horizon-blend':.67,'horizon-color':'#e0f0f9','horizon-fog-blend':.8,'fog-color':'#c6daea','fog-ground-blend':.4},
    light:{anchor:'viewport',position:[1.2,218,40],color:'#fff6e2',intensity:.54},
    layers:[
      {id:'base',type:'background',paint:{'background-color':'#183048'}},
      {id:'image',type:'raster',source:'photo',paint:{'raster-fade-duration':120,'raster-contrast':.04}},
      // At street scale, overlay dated imagery with crisp OSM geometry.
      {id:'green',type:'fill',source:'city','source-layer':'landcover',minzoom:14,
        filter:['match',['get','class'],['grass','wood'],true,false],
        paint:{'fill-color':'#436b45','fill-opacity':.52}},
      {id:'water',type:'fill',source:'city','source-layer':'water',minzoom:14,
        paint:{'fill-color':'#19465e'}},
      {id:'streets',type:'line',source:'city','source-layer':'transportation',minzoom:14,
        filter:['all',['!=',['get','brunnel'],'tunnel'],
          ['match',['get','class'],['motorway','primary','secondary','trunk','tertiary','minor','service'],true,false]],
        paint:{'line-color':'#becbd2','line-opacity':.66,
          'line-width':['interpolate',['exponential',2],['zoom'],14,1.3,18,19]}},
      {id:'houses',type:'fill-extrusion',source:'city','source-layer':'building',
        minzoom:14,filter:['!',['has','hide_3d']],
        paint:{'fill-extrusion-color':['interpolate',['linear'],['get','render_height'],
          0,'#ece8d9',28,'#d9e3ed',100,'#9cc0d1',240,'#76a0bf'],'fill-extrusion-height':['get','render_height'],
          'fill-extrusion-base':['get','render_min_height'],'fill-extrusion-opacity':.94}}
    ]
  }
}

function loadResource(type){
  return new Promise((resolve,reject)=>{
    const sheet=type==='css'
    const el=document.createElement(sheet?'link':'script')
    el.integrity=integrity[type];el.crossOrigin='anonymous';el.referrerPolicy='no-referrer'
    if(sheet){el.rel='stylesheet';el.href=library+type}
    else el.src=library+type
    el.onload=()=>resolve()
    el.onerror=()=>{el.remove();reject(new Error('MapLibre'))}
    document.head.append(el)
  })
}
function libraryReady(){
  engine??=Promise.all([loadResource('css'),loadResource('js')])
    .then(()=>window.maplibregl).catch(e=>{engine=null;throw e})
  return engine
}

const photoCredit=`<a href="https://cloudless.eox.at/">EOxCloudless</a> by <a href="https://eox.at/">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>`
const mapCredit=`<a href="https://openfreemap.org/">OpenFreeMap</a> © <a href="https://openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>`
const attribution=`<strong>Satellitfoto med højdedata og 3D-modeller</strong>
  <p>Træk for at flytte dig og brug to fingre eller hjulet til at zoome. Brug højre museknap til at dreje og vippe. Meterangivelsen er den omtrentlige terrænhøjde ved kortets midtpunkt. På telefonen kan du også bruge skyderne.</p>
  <p>Ved zoom 14 eller højere vises veje, vand og forenklede bygninger, hvor kortet har dækning. Højder kan være estimerede. Bygninger og satellitfoto kan være fra forskellige år. Polarområder over 85° vises kun på globussen.</p>
  <p>${photoCredit}. Fotoet er kontrastjusteret og lagt på en højdemodel. Grundkortet er en historisk mosaik, ikke aktuelle satellitfotos. Zoom over 14 forstørrer eksisterende foto og højdedata uden nye detaljer. Højdemodellens oprindelige opløsning varierer.</p><p>Offentlige korttjenester kræver ikke en betalingsnøgle her, men har ingen garanti for tilgængelighed. EOxCloudless 2016 kræver rimelig trafik og tilskrivning. <a href="https://cloudless.eox.at/documentation/faq">EOxCloudless brugsvilkår</a> · <a href="https://openfreemap.org/">OpenFreeMap vilkår</a>.</p>
  <p><a href="https://maplibre.org/">MapLibre</a> · ${mapCredit}.</p>
  <p><a href="https://registry.opendata.aws/terrain-tiles/">AWS Terrain Tiles</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen / Tilezen</a></p>
  <small>ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736. Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017. Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich. Canada terrain data contains information licensed under the Open Government Licence – Canada. Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Mexico terrain data source: INEGI, Continental relief, 2016. New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved). Norway terrain data © Kartverket. United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.</small>`

export function openTerrain(point={},locate){
  if(viewer?.open)return
  const dialog=document.createElement('dialog')
  viewer=dialog
  dialog.id='terrainDialog'
  dialog.setAttribute('aria-labelledby','gtTitle')
  const {views,initial,polar}=terrainViews(point)
  dialog.innerHTML=`<div class="gt-head">
    <strong id="gtTitle">3D-terræn</strong>
    <select aria-label="Vælg udsigt">${views.map((v,i)=>'<option value="'+i+'">'+v.name+'</option>').join('')}</select>
    <button data-gt-locate hidden aria-label="Vis kortmidten på globussen">Til globus</button>
    <button data-gt-close aria-label="Luk 3D-terræn" autofocus>×</button>
    </div>
    <div id="gtMap"></div>
    <div class="gt-status" role="status">Henter 3D-visning…</div>
    <div class="gt-tools" hidden>
      <button data-gt-plus aria-label="Zoom ind">+</button>
      <button data-gt-minus aria-label="Zoom ud">−</button>
      <button data-gt-reset title="Gendan udsigt" aria-label="Gendan udsigt">↺</button>
    </div>
    <div class="gt-bottom">
      <div class="gt-settings" hidden>
        <div class="gt-stats"><span></span><small></small></div>
        <div class="gt-dials">
          <label>Vinkel <output for="gtTilt"></output><input type="range" min="0" max="77" id="gtTilt"></label>
          <label>Retning <output for="gtTurn"></output><input type="range" min="-180" max="180" id="gtTurn"></label>
        </div>
        <button data-gt-build aria-pressed="true" title="Vis bygninger fra zoom 14">Bygninger</button>
      </div>
      <div class="gt-credit"><span class="gt-credit-text">${photoCredit} · <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen Terrain Tiles</a> · ${mapCredit}</span>
      <details><summary>Hjælp og kilder</summary><div tabindex="0">${attribution}</div></details></div>
    </div>`
  document.body.append(dialog)
  const find=s=>dialog.querySelector(s)
  for(const a of dialog.querySelectorAll('a')){a.target='_blank';a.rel='noreferrer noopener'}
  const select=find('select'),status=find('.gt-status'),mapRoot=find('#gtMap')
  select.value=String(initial)
  let map,timer,seq=0
  function report(message){
    status.hidden=!message
    status.textContent=message
  }
  function stop(){
    ++seq;clearTimeout(timer);select.onchange=null
    if(map){map.remove();map=null}
    find('.gt-tools').hidden=find('.gt-settings').hidden=find('[data-gt-locate]').hidden=true
  }
  find('[data-gt-close]').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{stop();dialog.remove();if(viewer===dialog)viewer=null},{once:true})
  const details=find('details')
  dialog.addEventListener('cancel',e=>{if(details.open){e.preventDefault();details.open=false}})
  dialog.addEventListener('pointerdown',e=>{if(!details.contains(e.target))details.open=false})
  function leave(){dialog.close()}
  window.addEventListener('hashchange',leave,{once:true})
  dialog.addEventListener('close',()=>window.removeEventListener('hashchange',leave),{once:true})
  dialog.showModal()

  function retryMessage(message){
    report(message+' ')
    const retry=document.createElement('button')
    retry.textContent='Prøv igen'
    retry.onclick=launch
    status.append(retry)
  }
  function failure(message){
    stop();retryMessage(message)
  }
  async function launch(){
    stop()
    const active=seq
    if(location.protocol==='file:'){report('3D-visningen kræver netadgang på den udgivne side.');return}
    report('Henter 3D-visning…')
    timer=setTimeout(()=>failure('Kortmotoren svarer ikke.'),30000)
    try{
      const lib=await libraryReady()
      if(!dialog.open||active!==seq)return
      clearTimeout(timer)
      const opts=()=>views[Number(select.value)]
      const {center,zoom,bearing,pitch}=opts()
      map=new lib.Map({container:mapRoot,style:terrainStyle(),center,zoom,bearing,pitch,maxPitch:77,
        minZoom:4,maxZoom:18,attributionControl:false,pixelRatio:Math.min(1.7,devicePixelRatio||1)})
      let loaded=false
      const seen=new Set(),problems=new Set()
      const pitchDial=find('#gtTilt'),turn=find('#gtTurn'),build=find('[data-gt-build]'),stats=find('.gt-stats span'),altitude=find('.gt-stats small')
      build.setAttribute('aria-pressed','true')
      function move(){
        if(!map)return
        const q=map.getCenter().wrap(),z=map.getZoom()
        const number=n=>n.toLocaleString('da-DK',{maximumFractionDigits:4,minimumFractionDigits:4})
        const text=number(q.lat)+'° · '+number(q.lng)+'° · Zoom '+z.toFixed(1).replace('.',',')
        if(stats.textContent!==text)stats.textContent=text
        const buildings=z>=14&&map.getLayer('houses')&&map.getLayoutProperty('houses','visibility')!=='none'
        if(build.getAttribute('aria-pressed')!==String(!!buildings))build.setAttribute('aria-pressed',String(!!buildings))
        if(map.isMoving())altitude.textContent=''
        for(const [dial,value] of [[pitchDial,map.getPitch()],[turn,map.getBearing()]]){
          const n=Math.round(value)
          if(dial.value!==String(n))dial.value=String(n)
          const valueText=(dial===turn?(n+360)%360:n)+'°'
          if(dial.previousElementSibling.textContent!==valueText)dial.previousElementSibling.textContent=valueText
        }
      }
      function refresh(){
        if(!map)return
        const missing=[]
        if(!seen.has('photo')||problems.has('photo'))missing.push('foto')
        if(!seen.has('heights')||problems.has('heights'))missing.push('højdedata')
        if(map.getZoom()>=14&&build.getAttribute('aria-pressed')==='true'&&(problems.has('city')||!seen.has('city')))missing.push('bykort')
        if(missing.length&&(loaded||problems.has('photo')||problems.has('heights')||missing.includes('bykort')&&problems.has('city'))){
          retryMessage('Mangler helt eller delvist · '+missing.join(' og '))
        }else if(missing.length)report('Henter '+missing.join(' og '))
        else report(polar&&select.selectedIndex===initial?'Polarområdet er uden for dækning. Viser Mont Blanc.':'')
      }
      function reset(){
        const {center,zoom,bearing,pitch}=opts()
        loaded=false
        clearTimeout(timer)
        timer=setTimeout(()=>{if(!loaded){loaded=true;refresh()}},30000)
        problems.clear();altitude.textContent='';map.jumpTo({center,zoom,bearing,pitch})
        refresh()
      }
      if(typeof locate==='function'){
        const button=find('[data-gt-locate]')
        button.hidden=false
        button.onclick=()=>{
          const {lat,lng}=map.getCenter().wrap()
          const zoom=clamp(2**(map.getZoom()-7.7),2,96)
          dialog.close()
          locate({lon:lng,lat,zoom})
        }
      }
      select.onchange=reset
      find('[data-gt-reset]').onclick=reset
      find('[data-gt-plus]').onclick=()=>map.zoomIn()
      find('[data-gt-minus]').onclick=()=>map.zoomOut()
      build.disabled=true
      map.on('style.load',()=>{build.disabled=false;move()})
      build.onclick=()=>{
        const on=build.getAttribute('aria-pressed')!=='true'
        build.setAttribute('aria-pressed',String(on))
        for(const id of ['houses','green','water','streets'])map.setLayoutProperty(id,'visibility',on?'visible':'none')
        if(on&&map.getZoom()<14)map.easeTo({zoom:15.2,pitch:58})
        refresh()
      }
      pitchDial.oninput=()=>map.setPitch(+pitchDial.value)
      turn.oninput=()=>map.setBearing(+turn.value)
      map.on('error',e=>{
        if(!map||active!==seq)return
        const src=e.sourceId||e.error?.url
        if(src)problems.add(src.includes('eox.at')?'photo':src.includes('amazonaws')?'heights':src.includes('openfreemap')?'city':src)
        refresh()
      })
      map.on('sourcedata',e=>{if(map&&e.tile&&!seen.has(e.sourceId)){seen.add(e.sourceId);refresh()}})
      map.on('idle',()=>{
        if(!map)return
        loaded=true;clearTimeout(timer);refresh();move()
        const h=seen.has('heights')&&!problems.has('heights')?map.queryTerrainElevation(map.getCenter()):null
        if(Number.isFinite(h)&&Math.round(h)!==0)altitude.textContent=' · ca. '+Math.round(h).toLocaleString('da-DK')+' m'
        else altitude.textContent=''
      })
      map.on('webglcontextlost',()=>{if(dialog.open&&active===seq)failure('Visningen mistede kontakten til grafikkortet.')})
      map.on('move',move)
      map.on('zoomend',refresh)
      timer=setTimeout(()=>{if(!loaded){loaded=true;refresh()}},30000)
      move();refresh()
      find('.gt-tools').hidden=find('.gt-settings').hidden=false
    }catch(error){
      if(active===seq&&dialog.open)failure(error.message==='MapLibre'?'3D-kortet kunne ikke hentes.':'3D kunne ikke starte. Visningen kræver WebGL 2 og netadgang.')
    }
  }
  launch()
}
