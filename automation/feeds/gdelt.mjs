import { gunzipSync } from 'node:zlib'

// GDELT publishes multilingual word histograms for each quarter hour.
const archive = 'https://storage.googleapis.com/data.gdeltproject.org/gdeltv3/web/ngrams/'
const quarterHour = 15 * 60 * 1000
const hour = 4 * quarterHour

function frequency(bytes, timestamp) {
  const text = gunzipSync(bytes, { maxOutputLength: 40 * 1024 * 1024 }).toString('utf8')
  let total = 0
  let mentions = 0
  for (const match of text.matchAll(/^(\d{14})\tENGLISH\t([^\r\n]*)/gm)) {
    const [word, rawCount, extra] = match[2].split('\t')
    if (match[1] !== timestamp || !word || extra !== undefined || !/^\d+$/.test(rawCount)) {
      throw Error('format')
    }
    const count = Number(rawCount)
    total += count
    if (word === 'inflation') mentions += count
  }
  if (!Number.isSafeInteger(total) || total <= 0) throw Error('nodata')
  return mentions * 1_000_000 / total
}

async function inflation({ get }) {
  const manifest = await get(archive + 'LASTUPDATE.TXT')
  const timestamp = manifest.match(/\/(\d{14})\.1gram\.txt\.gz\s*$/m)?.[1]
  if (!timestamp) throw Error('format')
  const latest = Date.parse(timestamp.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6Z'))
  if (!Number.isFinite(latest) || latest > Date.now() || latest % quarterHour !== 0) throw Error('format')
  // Use only the published quarter-hour file stamped HH:00, even on delayed runs.
  const latestSample = Math.floor(latest / hour) * hour
  const points = []
  for (let time = latestSample - 3 * hour; time <= latestSample; time += hour) {
    const stamp = new Date(time).toISOString().slice(0, 19).replace(/[-T:]/g, '')
    let bytes
    try {
      bytes = await get(archive + stamp + '.1gram.txt.gz', { binary: true })
    } catch (error) {
      if (time < latestSample && error.message === 'HTTP 404') continue
      throw error
    }
    points.push([time, frequency(bytes, stamp)])
  }
  return points
}

export const gdelt = {
  label: 'Ordet “inflation” i engelsksprogede netnyheder · stikprøve hver time',
  unit: 'pr. mio. ord',
  ttl: 60,
  maxAge: 2,
  attribution: 'The GDELT Project · Web News Ngrams. Pr. million registrerede engelske ord i den kvartersfil, som GDELT tidsstempler ved hver hel UTC-time.',
  sourceUrl: 'https://blog.gdeltproject.org/announcing-the-web-news-ngram-datasets-web-ngram/',
  licenseUrl: 'https://www.gdeltproject.org/about.html#termsofuse',
  run: inflation
}
