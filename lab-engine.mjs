// All returns and weights are fractions. Inputs for fee, exposure and risk are bp, % and %.
const START = 60;
const mean = a => a.reduce((sum, v) => sum + v, 0) / a.length;
const deviation = (a, m = mean(a)) =>
  Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));

function vector(p, t, L) {
  const changes = Array.from({length: L}, (_, k) => p[t-k] / p[t-k-1] - 1);
  return [
    changes[0],
    p[t] / p[t-5] - 1,
    p[t] / p[t-L] - 1,
    p[t] / mean(p.slice(t-L+1, t+1)) - 1,
    deviation(changes)
  ];
}

// Solve (X'X + I)β = X'y by Cholesky factorization. The intercept is not penalized.
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let v = A[i][j];
      for (let k = 0; k < j; k++) v -= A[i][k] * A[j][k];
      A[i][j] = i === j ? Math.sqrt(v) : v / A[j][j];
    }
    for (let j = 0; j < i; j++) b[i] -= A[i][j] * b[j];
    b[i] /= A[i][i];
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) b[i] -= A[j][i] * b[j];
    b[i] /= A[i][i];
  }
  return b;
}

function explainRidge(p, vectors, L, t) {
  // At decision time t, the last known label starts at t-1 and ends at t.
  // The intervening bar between decision and entry is also present in training.
  const xs = vectors.slice(L, t-1);
  const ys = xs.map((_, k) => p[L+k+2] / p[L+k+1] - 1);
  const intercept = mean(ys);
  const columns = vectors[t].map((_, j) => xs.map(x => x[j]));
  const mu = columns.map(mean);
  const sd = columns.map((x, j) => deviation(x, mu[j]));
  const normalize = x => x.map((v, j) => sd[j] > 1e-12 ? (v - mu[j]) / sd[j] : 0);
  const A = mu.map((_, i) => mu.map((_, j) => Number(i === j)));
  const b = mu.map(() => 0);
  xs.forEach((x, k) => {
    const z = normalize(x);
    for (let i = 0; i < z.length; i++) {
      b[i] += z[i] * (ys[k] - intercept);
      for (let j = 0; j <= i; j++) A[i][j] += z[i] * z[j];
    }
  });
  const beta = solve(A, b);
  // Compare with the training means. Each term is in the same return units as the score.
  const contributions = normalize(vectors[t]).map((z, j) => z * beta[j]);
  return {base:intercept, contributions, samples:xs.length};
}

export function runLab(points, options = {}) {
  const {strategy = 'trend', lookback: L = 20, fee = 10, exposure = 100, risk = 0} = options;
  if (!Array.isArray(points) || points.length < 80)
    throw new Error('Testen kræver mindst 80 observationer.');
  for (let i = 0; i < points.length; i++) {
    const v = points[i];
    if (!Array.isArray(v) || !Number.isFinite(v[0]) || Math.abs(v[0]) > 8.64e15 ||
        (i > 0 && v[0] <= points[i-1][0]) || !Number.isFinite(v[1]) || v[1] <= 0)
      throw new Error('Kurser skal være positive og tidspunkter strengt stigende.');
  }
  if (!['trend', 'momentum', 'ridge'].includes(strategy) || ![10, 20, 30].includes(L) ||
      ![fee, exposure, risk].every(Number.isFinite) || fee < 0 || fee >= 10000 ||
      exposure < 0 || exposure > 100 || risk < 0)
    throw new Error('Kontrollér strategi, periode, omkostninger og risikogrænser.');

  const f = fee / 10000;
  const p = points.map(v => v[1]);
  const vectors = p.map((_, i) => i < L ? null : vector(p, i, L));
  const featureNames = ['Afkast · 1', 'Afkast · 5', 'Afkast · ' + L, 'Afstand til SMA ' + L, 'Volatilitet · ' + L];
  const rows = [{time:points[START][0], price:p[START], equity:1, benchmark:1, drawdown:0,
    benchmarkDD:0, position:0, fee:0, signal:null, features:[], explanation:null, decisionTime:null,
    entryTime:null, turnover:0, trades:0}];
  let equity = 1, holding = 0, high = 1, benchmarkHigh = 1;
  let maxDD = 0, turnover = 0, cost = 0, invested = 0, trades = 0;
  for (let i = START + 1; i < p.length; i++) {
    const t = i - 2;
    const features = vectors[t];
    const explanation = strategy === 'ridge' ? explainRidge(p, vectors, L, t)
      : {base:0, contributions:features.map((v, j) => j === (strategy === 'trend' ? 3 : 2) ? v : 0), samples:0};
    const raw = explanation.contributions.reduce((sum, value) => sum + value, explanation.base);
    const signal = Math.abs(raw) < 1e-14 ? 0 : raw;
    const cap = risk > 0 && features[4] > 0 ? risk / 100 / features[4] : 1;
    const position = signal > 0 ? Math.min(exposure / 100, cap) : 0;
    // Rebalance carried holdings to the target share of wealth after trading fees.
    const gap = position * equity - holding;
    const traded = Math.abs(gap) < 1e-14 * equity ? 0 :
      Math.abs(gap / (1 + Math.sign(gap) * position * f));
    let volume = traded / equity;
    let charge = traded * f;
    let executions = Number(traded > 0);
    const available = equity - charge;
    holding = available * position * (p[i] / p[i-1]);
    equity = available * (1 - position) + holding;
    let benchmark = p[i] / p[START] / (1 + f);
    if (i === p.length - 1) {
      // The last row describes the exposure during the interval, then settles to cash.
      volume += holding / equity;
      executions += Number(holding > 0);
      charge += holding * f;
      equity -= holding * f;
      benchmark *= 1 - f;
    }
    if (![equity, benchmark, signal, volume, charge, ...features].every(Number.isFinite) ||
        equity <= 0 || benchmark <= 0) throw new Error('Kurserne ligger uden for beregningsområdet.');
    high = Math.max(high, equity);
    benchmarkHigh = Math.max(benchmarkHigh, benchmark);
    const drawdown = equity / high - 1;
    maxDD = Math.min(maxDD, drawdown);
    turnover += volume;
    cost += charge;
    invested += position;
    trades += executions;
    rows.push({time:points[i][0], price:p[i], equity, benchmark, drawdown,
      benchmarkDD:benchmark / benchmarkHigh - 1, position, fee:charge, signal, features, explanation,
      decisionTime:points[t][0], entryTime:points[i-1][0], turnover:volume, trades:executions});
  }
  return {rows, featureNames, stats:{total:equity - 1, buyHold:rows.at(-1).benchmark - 1,
    maxDD, turnover, cost, exposure:invested / (rows.length - 1), trades}};
}
