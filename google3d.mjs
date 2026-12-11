// Loaded only after a request to explore a location. The Maps browser key must
// be restricted to Maps JavaScript API and the deployed site's HTTP referrer.
let library
const views = {
  region: [5600000, 0],
  area: [1050000, 10],
  port: [18000, 42],
  passage: [145000, 22],
  bank: [5500, 48],
  exchange: [4200, 48]
}
const authMessage = 'Google afviste kortadgangen. Kontrollér domæne, Maps JavaScript API og fakturering.'
const loadMessage = 'Google Maps kunne ikke indlæses. Du kan fortsætte på globussen.'
const renderMessage = '3D-kortet kunne ikke vises. Prøv en browser med WebGL 2 og hardwareacceleration.'

function loadMaps(key) {
  if (library) return library
  library = new Promise((resolve, reject) => {
    if (window.google?.maps?.importLibrary) {
      resolve(window.google.maps.importLibrary('maps3d'))
      return
    }
    const script = document.createElement('script')
    const callback = '__quantAtlasMapsReady'
    const url = new URL('https://maps.googleapis.com/maps/api/js')
    url.search = new URLSearchParams({
      key, callback, v: 'weekly', loading: 'async', language: 'da', auth_referrer_policy: 'origin'
    })
    script.async = true
    script.referrerPolicy = 'strict-origin-when-cross-origin'
    script.src = url.href
    script.nonce = document.querySelector('script[nonce]')?.nonce || ''
    const clear = () => {
      delete window[callback]
      script.remove()
    }
    window[callback] = () => {
      clear()
      if (window.google?.maps?.importLibrary) resolve(window.google.maps.importLibrary('maps3d'))
      else reject(new Error(loadMessage))
    }
    script.onerror = () => {
      clear()
      reject(new Error(loadMessage))
    }
    document.head.append(script)
  })
  return library
}

export async function mountGoogle(container, key, point, onError) {
  let map, timer, disposed = false
  const previous = window.gm_authFailure
  const authFailed = () => fail(authMessage)
  const renderFailed = () => fail(renderMessage)
  function dispose() {
    if (disposed) return
    disposed = true
    clearTimeout(timer)
    if (window.gm_authFailure === authFailed) {
      if (previous) window.gm_authFailure = previous
      else delete window.gm_authFailure
    }
    map?.removeEventListener('gmp-error', renderFailed)
    map?.removeEventListener('webglcontextlost', renderFailed, true)
    map?.remove()
  }
  function fail(message) {
    if (disposed) return
    dispose()
    if (container.isConnected) onError(message)
  }
  try {
    const center = {lat: point.lat, lng: point.lon}
    if (!Number.isFinite(center.lat) || !Number.isFinite(center.lng)) {
      fail('Dette punkt mangler koordinater.')
      return dispose
    }
    if (!key?.trim()) {
      fail('Google Maps er ikke aktiveret endnu.')
      return dispose
    }
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) {
      renderFailed()
      return dispose
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    window.gm_authFailure = authFailed
    const api = await Promise.race([
      loadMaps(key.trim()),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(loadMessage)), 20000) })
    ])
    clearTimeout(timer)
    if (!container.isConnected || disposed) {
      dispose()
      return dispose
    }
    const [range, tilt] = views[point.kind] || views.area
    const label = String(point.city || point.name || 'Valgt område')
    map = new api.Map3DElement({center, range, tilt, mode: 'HYBRID'})
    map.style.cssText = 'display:block;width:100%;height:100%'
    map.setAttribute('aria-label', 'Google Maps i 3D · ' + label)
    map.addEventListener('gmp-error', renderFailed)
    map.addEventListener('webglcontextlost', renderFailed, true)
    map.append(new api.Marker3DElement({position: center, label, drawsWhenOccluded: true}))
    container.replaceChildren(map)
  } catch {
    fail(map ? renderMessage : loadMessage)
  }
  return dispose
}
