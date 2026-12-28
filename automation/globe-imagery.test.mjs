import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveDates,samplingGrid,tileURL} from '../globe-imagery.mjs'
import {locationAt} from '../globe-camera.mjs'

test('VIIRS selections require valid, distinct past or current UTC dates',()=>{
  const now=Date.UTC(2025,9,3)
  for(const s of ['2018-02-23','2025-02-29','2025-10-04','2025-10-03,2025-10-03','bad','2020-03-03,2020-03-04,2020-03-05']){
    assert.deepEqual(archiveDates(s,now),[])
  }
  assert.deepEqual(archiveDates('2024-02-29,2025-10-03',now),['2024-02-29','2025-10-03'])
  assert.match(tileURL('2024-02-29',8,30,171),/TrueColor\/default\/2024-02-29\/250m\/8\/30\/171\.jpeg$/)
  assert.match(tileURL('',7,15,85),/Bathymetry\/default\/500m\/7\/15\/85\.jpeg$/)
})

test('Satellite tiles align with picked locations at the poles, date line and high magnification',()=>{
  for(const [lon,lat,zoom] of [[-17,29,1],[179.8,-23,8],[-179,86,26],[77,-90,4],[12.56,55.67,96]]){
    const frame={cx:120,cy:90,radius:85},view={lon,lat,zoom}
    const grid=samplingGrid({...view,...frame,w:240,h:180,r:frame.radius*zoom},true)
    const {x0,y0,sw,sh,width,height,level,pixel,tileIndex,tiles}=grid
    assert.ok(tiles.length<=14)
    const span=288/2**level
    for(let i=0;i<width*height;i+=183){
      const x=x0+(i%width+.5)*sw/width,y=y0+(Math.floor(i/width)+.5)*sh/height
      const point=locationAt(view,{x,y},frame)
      if(!point){assert.equal(tileIndex[i],0);continue}
      const [row,col]=tiles[tileIndex[i]-1],k=pixel[i]/4
      const a=90-(row+(Math.floor(k/512)+.5)/512)*span
      const b=-180+(col+(k%512+.5)/512)*span
      assert.ok(Math.abs(point.lat-a)<=span/512)
      assert.ok(Math.abs(point.lon-b)<=span/512)
    }
  }
})
