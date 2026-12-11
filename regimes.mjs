// All changes and volatilities are fractions per observed period.
// The observation at index i may be used only for the state at i or later.
const N = 20
const epsilon = 1e-12
const sum = xs => xs.reduce((s, x) => s + x, 0)
function sample(xs) {
  const mean = sum(xs) / xs.length
  const sigma = Math.sqrt(sum(xs.map(x => (x - mean) ** 2)) / (xs.length - 1))
  if (!Number.isFinite(sigma)) throw new RangeError('Kursændringerne ligger uden for beregningsområdet.')
  return {mean, sigma: sigma <= epsilon ? 0 : sigma}
}

export function analyzeRegimes(points) {
  if (!Array.isArray(points)) throw new TypeError('Kurserne skal være en liste.')
  const simple = [], log = [], rows = []
  for (let i = 0; i < points.length; i++) {
    const point = points[i]
    if (!Array.isArray(point) || !Number.isFinite(point[0]) || Math.abs(point[0]) > 8.64e15 ||
        (i > 0 && point[0] <= points[i-1][0]) || !(point[1] > 0) || !Number.isFinite(point[1])) {
      throw new RangeError('Kurserne skal være positive, og tidspunkterne skal være stigende.')
    }
    if (!i) continue
    const [time, price] = point
    const ratio = price / points[i-1][1]
    if (!(ratio > 0) || !Number.isFinite(ratio)) throw new RangeError('Ugyldig kursændring.')
    const change = ratio - 1
    simple.push(change)
    log.push(Math.log(ratio))
    if (i < 2 * N) continue

    // Compare the latest return with the 20 returns strictly before it.
    const baseline = sample(simple.slice(-N-1, -1))
    const z = baseline.sigma ? (change - baseline.mean) / baseline.sigma : null
    const anomaly = z === null ? null : z >= 2 ? 'high' : z <= -2 ? 'low' : null

    // Two non-overlapping windows, the second ending at this observation.
    const priorVol = sample(simple.slice(-2*N, -N)).sigma
    const vol = sample(simple.slice(-N)).sigma
    const volRatio = priorVol ? vol / priorVol : null
    const highVol = volRatio !== null && volRatio >= 1.5

    const recent = log.slice(-N)
    const sigma = sample(recent).sigma
    const move = sum(recent)
    const score = sigma ? move / (sigma * Math.sqrt(N)) : null
    // A deterministic move has a direction but no well-defined volatility-scaled score.
    const direction = score === null ? (Math.abs(move) <= N * epsilon ? 0 : Math.sign(move)) : score
    const trend = direction >= 1 ? 'up' : direction <= -1 ? 'down' : 'flat'
    rows.push({time, price, change, z, anomaly, trend, vol, volRatio, highVol, score})
  }
  return rows
}
