const colors=['#62e2d0','#ffbe72']
const number=new Intl.NumberFormat('da-DK',{maximumSignificantDigits:9})
const mounted=new WeakMap()

function svg(tag,attrs={}){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
  return node
}

export function plotChart(container,{rows,lines,indexed,labels,units,formatDate}){
  mounted.get(container)?.()
  if(rows.length<2||!lines.length){
    container.replaceChildren()
    return ()=>{}
  }
  const last=rows.length-1,start=rows[0][0],end=rows[last][0]
  const values=lines.flat(),low=Math.min(...values),high=Math.max(...values)
  const span=high-low||Math.abs(low)*.02||1
  const middle=low+(high-low)/2
  const ticks=[middle+span/2,middle,middle-span/2]
  const tickFormat=new Intl.NumberFormat('da-DK',{maximumFractionDigits:Math.min(12,Math.max(0,Math.ceil(-Math.log10(span/2))+1))})
  const names=labels.join(' og ')
  const plot=document.createElement('div')
  plot.className='term-plot'
  plot.style.height='var(--plot-height,150px)'
  plot.style.cursor='crosshair'
  const graph=svg('svg',{width:'100%',height:'100%',role:'img',
    'aria-label':names+(indexed?' · Indeks 100 ved start':'')+' · '+formatDate(start)+' – '+formatDate(end)})
  plot.append(graph)
  const slider=document.createElement('input')
  slider.className='term-scrub'
  slider.type='range'
  slider.min='0'
  slider.max=String(last)
  slider.step='1'
  slider.setAttribute('aria-label','Vælg observation i grafen for '+names)
  const readout=document.createElement('output'),time=document.createElement('time')
  readout.id='termReadout'
  // The range announces the same values. Avoid a second live announcement on hover.
  readout.setAttribute('aria-live','off')
  readout.append(time)
  const fields=lines.map((_,j)=>{
    const item=document.createElement('span'),key=document.createElement('i'),value=document.createElement('strong')
    item.className='term-value'
    item.style.setProperty('--series',colors[j])
    item.append(key,labels[j]+' ',value)
    readout.append(item)
    return value
  })
  container.replaceChildren(plot,slider,readout)

  const cursor=svg('g',{class:'term-cursor','pointer-events':'none'})
  const cross=svg('path',{fill:'none',stroke:'#a3bad0','stroke-opacity':.6,'stroke-dasharray':'3 4'})
  const dots=lines.map((_,j)=>svg('circle',{r:4,fill:'#0b1928',stroke:colors[j],'stroke-width':2}))
  cursor.append(cross,...dots)
  const left=6,top=11
  let right,bottom,index=last
  const x=i=>left+(rows[i][0]-start)/(end-start)*(right-left)
  const y=v=>top+(.5+(middle-v)/span)*(bottom-top)
  function position(){
    const px=x(index),py=y(lines[0][index])
    cross.setAttribute('d','M'+px+' '+top+'V'+bottom+'M'+left+' '+py+'H'+right)
    dots.forEach((dot,j)=>{
      dot.setAttribute('cx',px)
      dot.setAttribute('cy',y(lines[j][index]))
    })
  }
  function select(i){
    index=i
    slider.value=String(i)
    time.dateTime=new Date(rows[i][0]).toISOString()
    time.textContent=formatDate(rows[i][0])
    fields.forEach((field,j)=>{field.textContent=number.format(rows[i][j+1])+' '+units[j]})
    const readings=fields.map((field,j)=>labels[j]+' '+field.textContent+
      (indexed?' · indeks '+number.format(lines[j][i]):''))
    slider.setAttribute('aria-valuetext',[time.textContent,...readings].join(', '))
    if(right)position()
  }
  function draw(){
    const width=plot.clientWidth,height=plot.clientHeight
    if(!width||!height)return
    bottom=height-25
    graph.setAttribute('viewBox','0 0 '+width+' '+height)
    const axis=svg('g',{class:'term-axis',fill:'#a3bad0','font-size':11,'font-variant-numeric':'tabular-nums'})
    graph.replaceChildren(axis)
    function label(text,x,y,anchor='end'){
      const el=svg('text',{x,y,'text-anchor':anchor})
      el.textContent=text
      axis.append(el)
      return el
    }
    const scale=ticks.map(v=>label(tickFormat.format(v),width-1,y(v)+4))
    right=width-12-Math.ceil(Math.max(...scale.map(el=>el.getComputedTextLength())))
    for(const v of ticks)axis.append(svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'#274156'}))
    for(const el of [label(formatDate(start),1,height-3,'start'),label(formatDate(end),width-1,height-3)]){
      if(el.getComputedTextLength()>width/2-6){
        el.setAttribute('textLength',width/2-6)
        el.setAttribute('lengthAdjust','spacingAndGlyphs')
      }
    }
    lines.forEach((line,j)=>{
      const d='M'+line.map((v,i)=>x(i).toFixed(2)+' '+y(v).toFixed(2)).join('L')
      if(lines.length===1){
        const gradient=svg('linearGradient',{id:'termFill',x1:0,x2:0,y1:0,y2:1})
        gradient.append(svg('stop',{offset:0,'stop-color':colors[j],'stop-opacity':.24}),
          svg('stop',{offset:1,'stop-color':colors[j],'stop-opacity':.015}))
        const defs=svg('defs')
        defs.append(gradient)
        graph.append(defs,svg('path',{d:d+'V'+bottom+'H'+left+'Z',fill:'url(#termFill)'}))
      }
      graph.append(svg('path',{d,class:j?'term-line term-comparison':'term-line',
        stroke:colors[j],fill:'none','stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round',
        'stroke-dasharray':j?'5 4':'none'}))
      graph.append(svg('circle',{cx:right,cy:y(line[last]),r:3.5,fill:colors[j],stroke:'#0b1928','stroke-width':1.5}))
    })
    graph.append(cursor)
    position()
  }

  // Mouse distance follows elapsed time. The keyboard steps only through actual rows.
  plot.onmousemove=plot.onpointerdown=e=>{
    if(!right)return
    const target=start+(e.clientX-plot.getBoundingClientRect().left-left)/(right-left)*(end-start)
    const i=rows.reduce((best,row,k)=>Math.abs(row[0]-target)<Math.abs(rows[best][0]-target)?k:best,0)
    if(index!==i)select(i)
  }
  slider.oninput=()=>select(slider.valueAsNumber)
  slider.onfocus=()=>{if(slider.matches(':focus-visible'))plot.style.outline='2px solid '+colors[0]}
  slider.onblur=()=>{plot.style.outline=''}
  select(last)
  draw()
  const observer=new ResizeObserver(draw)
  observer.observe(plot)
  function cleanup(){
    observer.disconnect()
    if(mounted.get(container)!==cleanup)return
    mounted.delete(container)
    plot.remove()
    slider.remove()
    readout.remove()
  }
  mounted.set(container,cleanup)
  return cleanup
}
