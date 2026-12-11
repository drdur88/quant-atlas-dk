import { get as httpsGet } from 'node:https'

const endpoint = 'https://filings.xbrl.org/api/filings?page%5Bsize%5D=25'
const headers = {
  Accept: 'application/vnd.api+json',
  'User-Agent': 'QuantAtlas/1.0 (+https://github.com/drdur88/quant-atlas-dk/issues)'
}

// fetch's connection deadline is shorter than its overall request timeout.
// Retry a transport failure once over IPv4 with a longer connection budget.
function retryPage() {
  return new Promise((resolve,reject) => {
    const request = httpsGet(endpoint,{headers,family:4,signal:AbortSignal.timeout(45000)},response => {
      if (response.statusCode !== 200) {
        response.resume()
        reject(Error('HTTP '+response.statusCode))
        return
      }
      const chunks = []
      let size = 0
      response.on('error',reject)
      response.on('data',chunk => {
        size += chunk.length
        if (size > 1024*1024) request.destroy(Error('size'))
        else chunks.push(chunk)
      })
      response.on('end',() => resolve(Buffer.concat(chunks).toString('utf8')))
    })
    request.on('error',reject)
  })
}

export async function xbrlValidationRate({get}) {
  let text
  try {
    text = await get(endpoint,{headers,timeoutMs:30000})
  } catch (error) {
    if (error.name !== 'AbortError' && error.message !== 'fetch failed') throw error
    text = await retryPage()
  }
  const counts = JSON.parse(text).data.map(filing => filing.attributes.error_count)
  if (counts.length !== 25 || !counts.every(value => Number.isSafeInteger(value) && value >= 0)) {
    throw Error('Fejltælling mangler')
  }
  return [[new Date().toISOString().slice(0,10),counts.filter(value => value > 0).length*4]]
}
