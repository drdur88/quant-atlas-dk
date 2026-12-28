// The bundled topology uses numeric region codes, with a few named exceptions.
const exceptions = new Map([
  ['N. Cyprus', 'Nordcypern'],
  ['Indian Ocean Ter.', 'Territorier i Det Indiske Ocean'],
  ['Ashmore and Cartier Is.', 'Ashmore- og Cartierøerne'],
  ['Siachen Glacier', 'Siachengletsjeren']
])
export function displayName(feature, names) {
  const label = feature.properties?.name || ''
  if (exceptions.has(label)) return exceptions.get(label)
  if (names && /^\d{1,3}$/.test(feature.id)) {
    // Let Intl canonicalize e.g. 208 to DK before looking up the Danish name.
    const region = new Intl.Locale('und-' + String(feature.id).padStart(3, '0')).region
    if (/^[A-Z]{2}$/.test(region)) return names.of(region) || label
  }
  return label
}

// Index edges by meridian once. Moving the pointer only tests one narrow strip
// of the map, independent of the current globe projection and zoom.
export function countryLookup(countries) {
  const names = Intl.DisplayNames && Intl.Locale
    ? new Intl.DisplayNames('da', {type:'region', style:'short', fallback:'none'}) : null
  const strips = Array.from({length:360}, () => [])
  for (const feature of countries?.features || []) {
    const geometry = feature.geometry
    if (!geometry || !['Polygon','MultiPolygon'].includes(geometry.type)) continue
    const name = displayName(feature, names)
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    for (const polygon of polygons) {
      // Combine a polygon's exterior and interior rings for the even-odd test.
      // Islands remain separate polygons, even if they belong to the same area.
      const slices = new Map()
      function edge(west, y0, east, y1) {
        const slope = (y1-y0)/(east-west)
        const end = Math.min(180, Math.ceil(east))
        for (let x = Math.max(-180, Math.floor(west)); x < end; x++) {
          if (!slices.has(x)) slices.set(x, [])
          slices.get(x).push(west, east, y0, slope)
        }
      }
      for (const ring of polygon) {
        for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
          const a = ring[j], b = ring[i]
          if (a[0] === b[0]) continue
          const left = a[0] < b[0] ? a : b
          const right = left === a ? b : a
          if (right[0]-left[0] <= 180) edge(left[0], left[1], right[0], right[1])
          else if (right[0]-left[0] < 360) {
            // Wrap on both sides of the dateline instead of crossing the world.
            edge(right[0]-360, right[1], left[0], left[1])
            edge(right[0], right[1], left[0]+360, left[1])
          }
        }
      }
      for (const [x, edges] of slices) strips[x+180].push({name,edges})
    }
  }
  return (lon, lat) => {
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat)>90) return ''
    const x = lon >= -180 && lon < 180 ? lon : ((lon%360)+540)%360-180
    // The source clips the south pole at -89.999°. Cast north from within it.
    const y = Math.max(-89.999, lat)
    for (const {name, edges} of strips[Math.floor(x)+180]) {
      let inside = false
      for (let i=0; i<edges.length; i+=4) {
        if (x>=edges[i] && x<edges[i+1] && y<edges[i+2]+(x-edges[i])*edges[i+3]) inside=!inside
      }
      if (inside) return name
    }
    return ''
  }
}
