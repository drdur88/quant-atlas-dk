// Minimal Mapbox Vector Tile v2 reader for point layers. Never persist or
// forward the raw responses. No external runtime, dictionary or API key.
// https://github.com/mapbox/vector-tile-spec/tree/master/2.1
const decoder=new TextDecoder()
function reader(bytes){
  let i=0
  function uint(){
    let n=0
    for(let shift=0;shift<=63&&i<bytes.length;shift+=7){
      const b=bytes[i++]
      n+=(b&127)*2**shift
      if(b<128)return n
    }
    throw Error('Invalid vector tile')
  }
  function take(len){
    if(len>bytes.length-i)throw Error('Truncated vector tile')
    const start=i;i+=len
    return bytes.subarray(start,i)
  }
  return {uint,get more(){return i<bytes.length},each(fn){
    while(i<bytes.length){
      const key=uint(),wire=key%8
      let v
      if(wire===0)v=uint()
      else if(wire===2)v=take(uint())
      else if(wire===1||wire===5){
        const buf=take(wire===1?8:4)
        const view=new DataView(buf.buffer,buf.byteOffset,buf.byteLength)
        v=wire===1?view.getFloat64(0,true):view.getFloat32(0,true)
      }else throw Error('Unknown wire type')
      fn(Math.floor(key/8),v)
    }
  }}
}
const zigzag=n=>n%2?-(n+1)/2:n/2
export function decodeVessels(buffer,x,y,z){
  if(buffer.byteLength>3e6)throw Error('Unexpected map tile size')
  const result=[]
  reader(new Uint8Array(buffer)).each((field,layer)=>{
    if(field!==3)return
    let extent=4096,name=''
    const keys=[],values=[],features=[]
    reader(layer).each((key,v)=>{
      if(key===1)name=decoder.decode(v)
      if(key===2)features.push(v)
      if(key===3)keys.push(decoder.decode(v))
      if(key===4){
        let item
        reader(v).each((k,value)=>{item=k===1?decoder.decode(value):k===6?zigzag(value):value})
        values.push(item)
      }
      if(key===5)extent=v
    })
    if(name!=='vessels'||!(extent>0))return
    for(const f of features){
      let source,kind,age,geometry,type
      reader(f).each((key,v)=>{
        if(key===2){
          const tags=reader(v)
          while(tags.more){
            const k=keys[tags.uint()],value=values[tags.uint()]
            if(k==='source')source=value
            if(k==='kind')kind=value
            if(k==='position_age_s')age=value
          }
        }
        if(key===3)type=v
        if(key===4)geometry=v
      })
      if(type!==1||!geometry||kind!=='vessel'||!Number.isFinite(age)||age<0||age>300)continue
      if(!['station','udp','aishub','digitraffic','kystverket','barentswatch'].includes(String(source).split(':')[0]))continue
      const cmd=reader(geometry)
      if(cmd.uint()!==9)continue // one MoveTo
      const u=zigzag(cmd.uint())/extent,v=zigzag(cmd.uint())/extent,n=2**z
      if(u<0||u>=1||v<0||v>=1)continue
      result.push({lon:360*(x+u)/n-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*(y+v)/n)))*180/Math.PI,age})
    }
  })
  return result
}
export async function shippingMap(signal){
  const tiles=await Promise.allSettled([0,1,2,3].map(async id=>{
    const x=id%2,y=id>>1
    const response=await fetch('https://ais.openwaters.io/v1/vessels/tiles/1/'+x+'/'+y+'?kind=vessel&max_age=5m',
      {signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
    if(!response.ok)throw Error('Tile '+response.status)
    return decodeVessels(await response.arrayBuffer(),x,y,1)
  }))
  const ok=tiles.filter(t=>t.status==='fulfilled')
  return {available:ok.length,ships:ok.flatMap(t=>t.value)}
}
