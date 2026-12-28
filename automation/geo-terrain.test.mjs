import test from 'node:test'
import assert from 'node:assert/strict'
import {terrainViews,terrainStyle} from '../geo-terrain.mjs'

test('3D opens at the chosen globe location, or a mountain scene from the default world view',()=>{
  const home=terrainViews({lon:-17,lat:29,zoom:1})
  assert.equal(home.views[home.initial].name,'Mont Blanc')
  assert.deepEqual(home.views[0].center,[-17,29])
  const local=terrainViews({lon:12.587,lat:55.676,zoom:96})
  assert.deepEqual(local.views[local.initial].center,[12.587,55.676])
  assert.ok(local.views[local.initial].zoom>=14)
  assert.ok(local.views.some(v=>v.name==='København'&&v.zoom>=14))
})

test('3D never moves the camera to invalid Mercator coordinates or an unbounded zoom',()=>{
  for(const [lon,lat,zoom] of [[15,88,1],[-180,-90,1],[190,18,3],[NaN,NaN],[180,85,Infinity],[-180,-85,-100],[2,5,1e9]]){
    const {views,initial,polar}=terrainViews({lon,lat,zoom})
    assert.equal(polar,Math.abs(lat)>85)
    assert.ok(views[initial])
    for(const v of views){
      assert.ok(Math.abs(v.center[0])<=180&&Math.abs(v.center[1])<=85)
      assert.ok(v.pitch>=0&&v.pitch<=77&&v.zoom>=4&&v.zoom<=18)
    }
  }
})

test('Terrain uses true-scale DEM and properly ordered Sentinel WMTS tiles, and OSM building height attributes',()=>{
  const {sources,terrain,layers}=terrainStyle()
  assert.equal(terrain.exaggeration,1)
  assert.equal(sources[terrain.source].encoding,'terrarium')
  assert.match(sources.heights.tiles[0],/terrarium\/\{z\}\/\{x\}\/\{y\}\.png$/)
  assert.match(sources.photo.tiles[0],/s2cloudless_3857\/default\/g\/\{z\}\/\{y\}\/\{x\}\.jpg$/)
  assert.equal(sources.city.url,'https://tiles.openfreemap.org/planet')
  for(const layer of layers.filter(l=>l.source))assert.ok(Object.hasOwn(sources,layer.source))
  const buildings=layers.find(l=>l.type==='fill-extrusion')
  assert.equal(buildings['source-layer'],'building')
  assert.deepEqual(buildings.paint['fill-extrusion-height'],['get','render_height'])
  assert.deepEqual(buildings.paint['fill-extrusion-base'],['get','render_min_height'])
  assert.equal(buildings.minzoom,14)
})
