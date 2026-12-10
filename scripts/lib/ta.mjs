export const last = (arr) => (arr.length ? arr[arr.length - 1] : null);

export function sma(values, period) {
  if (values.length < period) return null;
  let sum = 0;
  for (let i = values.length - period; i < values.length; i++) sum += values[i];
  return sum / period;
}

export function smaSeries(values, period) {
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function rsi(values, period = 14) {
  if (values.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function atr(bars, period = 14) {
  if (bars.length < period + 1) return null;
  const trs = [];
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i];
    const prevClose = bars[i - 1].close;
    trs.push(Math.max(b.high - b.low, Math.abs(b.high - prevClose), Math.abs(b.low - prevClose)));
  }
  const recent = trs.slice(-period);
  return recent.reduce((a, b) => a + b, 0) / recent.length;
}

/** Annualised realised volatility from the last `days` daily closes. */
export function realizedVol(closes, days = 20) {
  const slice = closes.slice(-(days + 1));
  if (slice.length < 5) return null;
  const rets = [];
  for (let i = 1; i < slice.length; i++) rets.push(Math.log(slice[i] / slice[i - 1]));
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1);
  return Math.sqrt(variance) * Math.sqrt(252);
}

export function beta(assetCloses, indexCloses, lookback = 252) {
  const n = Math.min(assetCloses.length, indexCloses.length, lookback + 1);
  if (n < 30) return null;
  const a = assetCloses.slice(-n);
  const b = indexCloses.slice(-n);
  const ar = [];
  const br = [];
  for (let i = 1; i < n; i++) {
    ar.push(a[i] / a[i - 1] - 1);
    br.push(b[i] / b[i - 1] - 1);
  }
  const meanA = ar.reduce((x, y) => x + y, 0) / ar.length;
  const meanB = br.reduce((x, y) => x + y, 0) / br.length;
  let cov = 0;
  let varB = 0;
  for (let i = 0; i < ar.length; i++) {
    cov += (ar[i] - meanA) * (br[i] - meanB);
    varB += (br[i] - meanB) ** 2;
  }
  return varB === 0 ? null : cov / varB;
}

/** Classic floor-trader pivots from the most recent completed session. */
export function pivots(bar) {
  if (!bar) return null;
  const p = (bar.high + bar.low + bar.close) / 3;
  const range = bar.high - bar.low;
  return {
    pivot: p,
    r1: 2 * p - bar.low,
    r2: p + range,
    r3: bar.high + 2 * (p - bar.low),
    s1: 2 * p - bar.high,
    s2: p - range,
    s3: bar.low - 2 * (bar.high - p),
  };
}

/** Highest high / lowest low over a lookback window. */
export function swingLevels(bars, lookback = 60) {
  const slice = bars.slice(-lookback);
  if (!slice.length) return null;
  let high = -Infinity;
  let low = Infinity;
  for (const b of slice) {
    if (b.high > high) high = b.high;
    if (b.low < low) low = b.low;
  }
  return { high, low };
}

export function maxDrawdown(closes) {
  let peak = -Infinity;
  let dd = 0;
  for (const c of closes) {
    if (c > peak) peak = c;
    dd = Math.min(dd, c / peak - 1);
  }
  return dd;
}

/** 1-sigma expected move over `days` trading days. */
export function expectedMove(price, annualVol, days) {
  if (!price || !annualVol) return null;
  const sigma = annualVol * Math.sqrt(days / 252);
  return { pct: sigma, up: price * (1 + sigma), down: price * (1 - sigma) };
}

export function pctChange(current, previous) {
  if (!previous || !current) return null;
  return (current / previous - 1) * 100;
}

/** Keep at most `max` points, always preserving the last point. */
export function downsample(points, max) {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  const out = [];
  for (let i = 0; i < max - 1; i++) out.push(points[Math.round(i * step)]);
  out.push(points[points.length - 1]);
  return out;
}
