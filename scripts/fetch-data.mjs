#!/usr/bin/env node
/**
 * Daily data refresh.
 *
 * Every indicator is resolved through a provider chain (CNBC -> FRED -> CBOE ->
 * Treasury -> computed). When every provider for an indicator fails, the previous
 * value from data/indicators.json is kept and flagged `stale` instead of writing
 * a hole, so a single upstream outage never breaks the site.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as P from './lib/providers.mjs';
import * as TA from './lib/ta.mjs';
import { pool, round, readJsonFile, ymd } from './lib/http.mjs';
import { buildCalendar } from './lib/calendar.mjs';
import { buildBriefing } from './lib/briefing.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const SRC_DATA = path.join(ROOT, 'src', 'data');
const args = new Set(process.argv.slice(2));
const SKIP_BREADTH = args.has('--skip-breadth');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) ?? '').slice(7);

const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const readJson = (p, fallback) => readJsonFile(fs, p, fallback);

/** CNBC renders market caps as strings like "3.201T" — normalise to a number. */
const parseCap = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const m = String(v ?? '').match(/([0-9.]+)\s*([KMBT])?/i);
  if (!m) return null;
  const mult = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[(m[2] ?? '').toUpperCase()] ?? 1;
  const n = Number(m[1]) * mult;
  return Number.isFinite(n) ? Math.round(n) : null;
};
const writeJson = (p, value) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
};

const defs = readJson(path.join(SRC_DATA, 'indicators.json'), []);
const stockUniverse = readJson(path.join(SRC_DATA, 'stocks.json'), []);
const sectorDefs = readJson(path.join(SRC_DATA, 'sectors.json'), []);
const manual = readJson(path.join(DATA, 'manual.json'), {});
const prevIndicators = readJson(path.join(DATA, 'indicators.json'), { indicators: {} });

const MARQUEE = [
  { symbol: '.SPX', id: 'spx', label: 'S&P 500 (SPX)', labelZh: '标普 500 (SPX)', format: 'index2' },
  { symbol: '.NDX', id: 'ndx', label: 'Nasdaq 100 (NDX)', labelZh: '纳斯达克 (NDX)', format: 'index2' },
  { symbol: 'US10Y', id: 'us10y', label: '10Y Treasury Yield', labelZh: '10年期美债收益率', format: 'percent' },
  { symbol: '.VIX', id: 'vix', label: 'CBOE VIX', labelZh: 'CBOE 恐慌指数 VIX', format: 'number2' },
  { symbol: '.DXY', id: 'dxy', label: 'US Dollar Index DXY', labelZh: '美元指数 DXY', format: 'number2' },
  { symbol: '@GC.1', id: 'gold', label: 'Gold Futures GC', labelZh: '黄金期货 GC', format: 'usd1' },
  { symbol: '@CL.1', id: 'wti', label: 'WTI Crude CL', labelZh: 'WTI 原油 CL', format: 'usd2' },
  { symbol: 'BTC=', id: 'btc', label: 'Bitcoin BTC', labelZh: '比特币 BTC', format: 'usd0' },
];

const toPoints = (bars) => bars.map((b) => ({ date: b.date, value: b.close }));
const closesOf = (bars) => bars.map((b) => b.close);

/** Align several {date,value} series onto the first series' dates, forward-filling gaps. */
function alignSeries(primary, others) {
  const maps = others.map((s) => {
    const m = new Map();
    for (const p of s) m.set(p.date, p.value);
    return { m, dates: s.map((p) => p.date).sort(), cursor: 0, lastValue: null };
  });
  return primary.map((p) => {
    const values = [p.value];
    for (const src of maps) {
      if (src.m.has(p.date)) src.lastValue = src.m.get(p.date);
      else {
        while (src.cursor < src.dates.length && src.dates[src.cursor] <= p.date) {
          src.lastValue = src.m.get(src.dates[src.cursor]);
          src.cursor++;
        }
      }
      values.push(src.lastValue);
    }
    return { date: p.date, values };
  });
}

function statusFor(def, value) {
  for (const r of def.statusRanges ?? []) {
    const aboveMin = r.min === null || value >= r.min;
    const belowMax = r.max === null || value < r.max;
    if (aboveMin && belowMax) return r.status;
  }
  return 'neutral';
}

function summarize(def, points, sourceLabel) {
  const clean = points.filter((p) => p.value !== null && Number.isFinite(p.value));
  if (!clean.length) throw new Error('no data points');
  const value = clean[clean.length - 1].value;
  const prev = clean.length > 1 ? clean[clean.length - 2].value : value;
  return {
    value: round(value, 4),
    prev: round(prev, 4),
    change: round(value - prev, 4),
    changePct: prev ? round((value / prev - 1) * 100, 4) : null,
    status: statusFor(def, value),
    asOf: clean[clean.length - 1].date,
    source: sourceLabel,
    stale: false,
    points: clean,
  };
}

async function fetchBars(symbols, years) {
  const unique = [...new Set(symbols)];
  const results = await pool(unique, 8, (symbol) => P.cnbcBars(symbol, { years }));
  const map = new Map();
  const failed = [];
  results.forEach((r, i) => {
    if (r.ok && r.value.length) map.set(unique[i], r.value);
    else failed.push(unique[i]);
  });
  if (failed.length) log(`  bars unavailable for ${failed.length}: ${failed.slice(0, 12).join(', ')}${failed.length > 12 ? '…' : ''}`);
  return map;
}

async function fetchFred(ids) {
  const unique = [...new Set(ids)];
  const results = await pool(unique, 4, (id) => P.fredSeries(id, { start: '2019-01-01' }));
  const map = new Map();
  results.forEach((r, i) => {
    if (r.ok) map.set(unique[i], r.value);
    else log(`  FRED ${unique[i]} failed: ${r.error.message}`);
  });
  return map;
}

async function fetchTreasury(requests) {
  const map = new Map();
  const years = [new Date().getFullYear() - 1, new Date().getFullYear()];
  for (const req of requests) {
    const key = `${req.type}:${req.column}`;
    const all = [];
    for (const year of years) {
      try {
        const rows = await P.treasuryCurve(year, req.type);
        all.push(...P.treasuryColumn(rows, req.column));
      } catch (e) {
        log(`  Treasury ${key} ${year} failed: ${e.message}`);
      }
    }
    if (all.length) map.set(key, all.sort((a, b) => a.date.localeCompare(b.date)));
  }
  return map;
}

/** % of S&P 500 constituents trading above their N-day moving average, per date. */
function computeBreadth(constituentBars, referenceBars, period) {
  const dates = referenceBars.map((b) => b.date);
  const index = new Map(dates.map((d, i) => [d, i]));
  const above = new Array(dates.length).fill(0);
  const counted = new Array(dates.length).fill(0);
  for (const bars of constituentBars) {
    const closes = closesOf(bars);
    const ma = TA.smaSeries(closes, period);
    bars.forEach((b, i) => {
      const slot = index.get(b.date);
      if (slot === undefined || ma[i] === null) return;
      counted[slot]++;
      if (b.close > ma[i]) above[slot]++;
    });
  }
  return dates
    .map((date, i) => (counted[i] >= 100 ? { date, value: round((above[i] / counted[i]) * 100, 2) } : null))
    .filter(Boolean);
}

async function main() {
  const startedAt = Date.now();
  log('collecting symbol universe');

  const barSymbols = new Set();
  for (const def of defs) {
    const c = def.provider.cnbc;
    if (Array.isArray(c)) c.forEach((s) => barSymbols.add(s));
    else if (c) barSymbols.add(c);
  }
  MARQUEE.forEach((m) => barSymbols.add(m.symbol));
  stockUniverse.forEach((s) => barSymbols.add(s.symbol));
  sectorDefs.forEach((s) => barSymbols.add(s.etf));

  log(`fetching ${barSymbols.size} symbol histories (2y)`);
  const bars = await fetchBars([...barSymbols], 2);
  const quotes = await P.cnbcQuotes([...stockUniverse.map((s) => s.symbol), ...MARQUEE.map((m) => m.symbol)]);

  const fredIds = [];
  const treasuryReqs = [];
  for (const def of defs) {
    const p = def.provider;
    if (p.fred) (Array.isArray(p.fred) ? p.fred : [p.fred]).forEach((id) => fredIds.push(id));
    if (p.treasury) treasuryReqs.push(p.treasury);
  }
  fredIds.push('USREC');
  log(`fetching ${new Set(fredIds).size} FRED series`);
  const fred = await fetchFred(fredIds);
  const treasury = await fetchTreasury(treasuryReqs);

  const extras = {};
  const tryExtra = async (key, fn) => {
    try {
      extras[key] = await fn();
      log(`  ${key}: ok`);
    } catch (e) {
      log(`  ${key}: FAILED (${e.message})`);
    }
  };
  await tryExtra('cnn', () => P.cnnFearGreed());
  await tryExtra('putCall', () => P.cboePutCallRatio());
  await tryExtra('gdpNow', () => P.gdpNow());
  await tryExtra('tsmc', () => P.tsmcRevenueYoY());
  await tryExtra('forwardPe', () => P.multplForwardPe());

  const cboeSeries = {};
  for (const index of ['VIX', 'VIX9D', 'SKEW']) {
    await tryExtra(`cboe:${index}`, async () => {
      cboeSeries[index] = await P.cboeIndexHistory(index);
    });
  }

  let breadth200 = null;
  let breadth50 = null;
  let constituents = readJson(path.join(DATA, 'sp500-constituents.json'), null);
  if (!SKIP_BREADTH && (!ONLY || ONLY.split(',').some((id) => id === 'above-200d' || id === 'above-50d'))) {
    log('fetching S&P 500 constituents for breadth');
    try {
      constituents = await P.sp500Constituents();
      writeJson(path.join(DATA, 'sp500-constituents.json'), constituents);
    } catch (e) {
      log(`  constituent list refresh failed (${e.message}), using cached list`);
    }
    if (constituents?.length) {
      const constituentBars = await fetchBars(constituents.map((c) => c.symbol), 2);
      const reference = bars.get('SPY') ?? bars.get('.SPX');
      if (reference) {
        breadth200 = computeBreadth([...constituentBars.values()], reference, 200);
        breadth50 = computeBreadth([...constituentBars.values()], reference, 50);
        log(`  breadth series: ${breadth200.length} days (${constituentBars.size} constituents)`);
      }
    }
  }

  log('computing indicators');
  const indicators = {};
  const failures = [];
  const resolved = {};

  for (const def of defs) {
    if (ONLY && !ONLY.split(',').includes(def.id)) continue;
    const p = def.provider;
    let result = null;
    const attempts = [];

    const fromCnbc = () => {
      const syms = Array.isArray(p.cnbc) ? p.cnbc : [p.cnbc];
      const series = syms.map((s) => bars.get(s));
      if (series.some((s) => !s?.length)) throw new Error(`no bars for ${syms.join('/')}`);
      if (syms.length === 1) return summarize(def, toPoints(series[0]), `CNBC (${syms[0]})`);
      const aligned = alignSeries(toPoints(series[0]), series.slice(1).map(toPoints));
      const points = aligned.map(({ date, values }) => {
        if (values.some((v) => v === null || v === undefined)) return { date, value: null };
        const [a, b] = values;
        if (def.combine === 'diff') return { date, value: a - b };
        if (def.combine === 'ratio100') return { date, value: (a / b) * 100 };
        return { date, value: a / b };
      });
      return summarize(def, points, `CNBC (${syms.join(def.combine === 'diff' ? ' - ' : ' / ')})`);
    };

    const fromFred = () => {
      const ids = Array.isArray(p.fred) ? p.fred : [p.fred];
      const series = ids.map((id) => fred.get(id));
      if (series.some((s) => !s?.length)) throw new Error(`missing FRED ${ids.join('/')}`);
      if (ids.length === 1) return summarize(def, series[0], `FRED (${ids[0]})`);
      // Fed net liquidity: WALCL (mn) - WTREGEN (bn) - RRPONTSYD (bn), expressed in trillions
      const aligned = alignSeries(series[0], series.slice(1));
      const points = aligned.map(({ date, values }) => {
        const [walcl, tga, rrp] = values;
        if ([walcl, tga, rrp].some((v) => v === null || v === undefined)) return { date, value: null };
        return { date, value: walcl / 1e6 - tga / 1e6 - rrp / 1e3 };
      });
      return summarize(def, points, `FRED (${ids.join(' - ')})`);
    };

    const fromTreasury = () => {
      const s = treasury.get(`${p.treasury.type}:${p.treasury.column}`);
      if (!s?.length) throw new Error('no treasury data');
      return summarize(def, s, 'US Treasury real yield curve');
    };

    const fromCboe = () => {
      const ids = Array.isArray(p.cboe) ? p.cboe : [p.cboe];
      const series = ids.map((id) => cboeSeries[id]);
      if (series.some((s) => !s?.length)) throw new Error(`missing CBOE ${ids.join('/')}`);
      const recent = (s) => s.filter((pt) => pt.date >= '2024-01-01');
      if (ids.length === 1) return summarize(def, recent(series[0]), `CBOE (${ids[0]})`);
      const aligned = alignSeries(recent(series[0]), [recent(series[1])]);
      return summarize(
        def,
        aligned.map(({ date, values }) => ({ date, value: values[0] / values[1] })),
        `CBOE (${ids.join(' / ')})`,
      );
    };

    const fromCnn = () => {
      if (!extras.cnn) throw new Error('CNN unavailable');
      const r = summarize(def, extras.cnn.history, 'CNN Fear & Greed');
      r.extra = {
        rating: extras.cnn.rating,
        previousClose: extras.cnn.previousClose,
        previousWeek: extras.cnn.previousWeek,
        previousMonth: extras.cnn.previousMonth,
        previousYear: extras.cnn.previousYear,
        components: extras.cnn.components,
      };
      return r;
    };

    const fromCboeStats = () => {
      if (!extras.putCall) throw new Error('CBOE stats unavailable');
      const history = readJson(path.join(DATA, 'history', `${def.id}.json`), { points: [] });
      const date = extras.putCall.date ?? ymd(new Date());
      const points = [...history.points.filter((pt) => pt.date !== date), { date, value: extras.putCall.value }].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      const r = summarize(def, points, 'CBOE daily market statistics');
      r.extra = { total: extras.putCall.total, index: extras.putCall.index };
      return r;
    };

    const fromBreadth = () => {
      const s = p.breadth === 200 ? breadth200 : breadth50;
      if (!s?.length) throw new Error('breadth not computed');
      return summarize(def, s, 'Computed from S&P 500 constituents');
    };

    const fromMultpl = () => {
      if (!extras.forwardPe?.length) throw new Error('multpl unavailable');
      return summarize(def, extras.forwardPe, 'multpl.com');
    };

    const fromGdpNow = () => {
      if (!extras.gdpNow) throw new Error('GDPNow unavailable');
      const history = readJson(path.join(DATA, 'history', `${def.id}.json`), { points: [] });
      const date = ymd(new Date());
      const points = [...history.points.filter((pt) => pt.date !== date), { date, value: extras.gdpNow.value }].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      return summarize(def, points, 'Atlanta Fed GDPNow');
    };

    const fromTsmc = () => {
      if (!extras.tsmc?.length) throw new Error('TSMC unavailable');
      return summarize(def, extras.tsmc, 'TSMC IR');
    };

    const forwardPePoints = () => {
      const entries = stockUniverse
        .map((s) => {
          const q = quotes[s.symbol];
          const cap = parseCap(q?.marketCap);
          const f = q?.forwardPe;
          return cap && f > 0 ? { cap, earnings: cap / f } : null;
        })
        .filter(Boolean);
      if (entries.length < 20) throw new Error('too few forward P/E inputs');
      const totalCap = entries.reduce((a, e) => a + e.cap, 0);
      const totalEarnings = entries.reduce((a, e) => a + e.earnings, 0);
      const fpe = totalCap / totalEarnings;
      const history = readJson(path.join(DATA, 'history', 'forward-pe.json'), { points: [] });
      const date = ymd(new Date());
      return [...history.points.filter((pt) => pt.date !== date), { date, value: round(fpe, 2) }].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
    };

    const fromDerived = () => {
      if (def.provider.derived === 'erp') {
        const fwd = resolved['forward-pe'] ?? { points: forwardPePoints() };
        const ten = resolved.us10y;
        if (!fwd?.points?.length || !ten?.points?.length) throw new Error('ERP inputs missing');
        const aligned = alignSeries(fwd.points, [ten.points]);
        const points = aligned.map(({ date, values }) => ({ date, value: 100 / values[0] - values[1] }));
        return summarize(def, points, 'Derived (1 / forward P/E - 10Y)');
      }
      if (def.provider.derived === 'forward-pe') {
        return summarize(def, forwardPePoints(), 'Computed from 46 mega caps (proxy)');
      }
      throw new Error('unknown derived indicator');
    };

    const fromManual = () => {
      const m = manual[def.id];
      if (!m || m.value === undefined) throw new Error('no manual override');
      const history = readJson(path.join(DATA, 'history', `${def.id}.json`), { points: [] });
      const date = m.asOf ?? ymd(new Date());
      const points = [...history.points.filter((pt) => pt.date !== date), { date, value: m.value }].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      return summarize(def, points, m.source ?? 'Manual override');
    };

    const chain = [];
    if (p.cnbc) chain.push(fromCnbc);
    if (p.cboe) chain.push(fromCboe);
    if (p.fred) chain.push(fromFred);
    if (p.treasury) chain.push(fromTreasury);
    if (p.cnn) chain.push(fromCnn);
    if (p.cboeStats) chain.push(fromCboeStats);
    if (p.breadth) chain.push(fromBreadth);
    if (p.multpl) chain.push(fromMultpl);
    if (p.gdpNow) chain.push(fromGdpNow);
    if (p.tsmc) chain.push(fromTsmc);
    if (p.derived) chain.push(fromDerived);
    if (p.manual) chain.push(fromManual);

    for (const attempt of chain) {
      try {
        result = attempt();
        break;
      } catch (e) {
        attempts.push(e.message);
      }
    }

    if (result) {
      resolved[def.id] = result;
      indicators[def.id] = {
        value: result.value,
        prev: result.prev,
        change: result.change,
        changePct: result.changePct,
        status: result.status,
        asOf: result.asOf,
        source: result.source,
        stale: false,
        ...(result.extra ? { extra: result.extra } : {}),
      };
      const points = result.points.slice(-800);
      writeJson(path.join(DATA, 'history', `${def.id}.json`), { id: def.id, updated: new Date().toISOString(), points });
    } else {
      const previous = prevIndicators.indicators?.[def.id];
      failures.push(`${def.id} (${attempts.join('; ')})`);
      if (previous) {
        indicators[def.id] = { ...previous, stale: true };
        log(`  ${def.id}: STALE, keeping ${previous.value}`);
      } else {
        log(`  ${def.id}: unavailable and no previous value`);
      }
    }
  }

  if (ONLY) {
    log('--only mode: writing indicators only');
    writeJson(path.join(DATA, 'indicators.json'), {
      lastUpdated: prevIndicators.lastUpdated ?? new Date().toISOString(),
      indicators: { ...prevIndicators.indicators, ...indicators },
    });
    return;
  }

  const now = new Date();
  const spxBars = bars.get('.SPX') ?? [];
  const spyBars = bars.get('SPY') ?? [];
  const spyCloses = closesOf(spyBars);

  log('computing technicals for stocks and sectors');
  const stocks = {};
  for (const s of stockUniverse) {
    const b = bars.get(s.symbol);
    const q = quotes[s.symbol];
    if (!b?.length) continue;
    const closes = closesOf(b);
    const price = q?.last ?? TA.last(closes);
    const prevClose = b.length > 1 ? b[b.length - 2].close : (q?.previousClose ?? price);
    const ma20 = TA.sma(closes, 20);
    const ma50 = TA.sma(closes, 50);
    const ma200 = TA.sma(closes, 200);
    const levels = TA.swingLevels(b, 60);
    const pv = TA.pivots(b[b.length - 1]);
    const hv20 = TA.realizedVol(closes, 20);
    const hv60 = TA.realizedVol(closes, 60);
    const rsi = TA.rsi(closes, 14);
    const atr = TA.atr(b, 14);
    const betaVsSpy = spyCloses.length ? TA.beta(closes, spyCloses) : null;
    const yearHigh = q?.yearHigh ?? Math.max(...closes.slice(-252));
    const yearLow = q?.yearLow ?? Math.min(...closes.slice(-252));
    const ret = (days) => (closes.length > days ? round((price / closes[closes.length - 1 - days] - 1) * 100, 2) : null);
    const em1w = TA.expectedMove(price, hv20, 5);
    const em1m = TA.expectedMove(price, hv20, 21);

    let score = 50;
    if (ma200 && price > ma200) score += 12;
    if (ma50 && price > ma50) score += 8;
    if (ma20 && price > ma20) score += 5;
    if (rsi !== null) score += rsi > 50 ? 6 : -6;
    if (rsi !== null && rsi > 75) score -= 8;
    if (yearHigh && price > yearHigh * 0.9) score += 6;
    if (yearLow && price < yearLow * 1.15) score -= 6;

    stocks[s.symbol] = {
      symbol: s.symbol,
      name: s.name,
      nameZh: s.nameZh,
      group: s.group,
      sector: s.sector,
      sectorZh: s.sectorZh,
      price: round(price, 2),
      change: round(price - prevClose, 2),
      changePct: round(((price - prevClose) / prevClose) * 100, 2),
      volume: q?.volume ?? TA.last(b).volume,
      marketCap: parseCap(q?.marketCap),
      pe: q?.pe ?? null,
      forwardPe: q?.forwardPe ?? null,
      eps: q?.eps ?? null,
      forwardEps: q?.forwardEps ?? null,
      dividendYield: q?.dividendYield ?? null,
      beta: round(betaVsSpy ?? q?.beta, 2),
      ma20: round(ma20, 2),
      ma50: round(ma50, 2),
      ma200: round(ma200, 2),
      rsi14: round(rsi, 1),
      atr14: round(atr, 2),
      hv20: round(hv20 ? hv20 * 100 : null, 1),
      hv60: round(hv60 ? hv60 * 100 : null, 1),
      yearHigh: round(yearHigh, 2),
      yearLow: round(yearLow, 2),
      distFromHigh: round((price / yearHigh - 1) * 100, 2),
      support: round(Math.min(pv.s1, levels.low), 2),
      resistance: round(Math.max(pv.r1, levels.high), 2),
      pivot: round(pv.pivot, 2),
      r1: round(pv.r1, 2),
      r2: round(pv.r2, 2),
      s1: round(pv.s1, 2),
      s2: round(pv.s2, 2),
      return1d: ret(1),
      return1w: ret(5),
      return1m: ret(21),
      return3m: ret(63),
      returnYtd: round((price / closes[closes.findIndex((_, i) => b[i].date >= `${now.getFullYear()}-01-01`)] - 1) * 100, 2),
      expectedMove1w: em1w ? { pct: round(em1w.pct * 100, 2), up: round(em1w.up, 2), down: round(em1w.down, 2) } : null,
      expectedMove1m: em1m ? { pct: round(em1m.pct * 100, 2), up: round(em1m.up, 2), down: round(em1m.down, 2) } : null,
      trend: ma200 && price > ma200 ? (ma50 && price > ma50 ? 'uptrend' : 'pullback') : 'downtrend',
      score: Math.max(0, Math.min(100, Math.round(score))),
      asOf: TA.last(b).date,
    };

    writeJson(path.join(DATA, 'stock-history', `${s.symbol}.json`), {
      symbol: s.symbol,
      updated: now.toISOString(),
      points: TA.downsample(
        b.slice(-300).map((x) => ({ date: x.date, close: round(x.close, 2), volume: x.volume })),
        300,
      ),
    });
  }

  const sectors = {};
  const spyReturn = (days) => (spyCloses.length > days ? (TA.last(spyCloses) / spyCloses[spyCloses.length - 1 - days] - 1) * 100 : null);
  for (const s of sectorDefs) {
    const b = bars.get(s.etf);
    if (!b?.length) continue;
    const closes = closesOf(b);
    const price = TA.last(closes);
    const ret = (days) => (closes.length > days ? round((price / closes[closes.length - 1 - days] - 1) * 100, 2) : null);
    const ret1m = ret(21);
    sectors[s.etf] = {
      etf: s.etf,
      slug: s.slug,
      name: s.name,
      nameZh: s.nameZh,
      style: s.style,
      price: round(price, 2),
      change1d: ret(1),
      change1w: ret(5),
      change1m: ret1m,
      change3m: ret(63),
      changeYtd: round((price / closes[closes.findIndex((_, i) => b[i].date >= `${now.getFullYear()}-01-01`)] - 1) * 100, 2),
      relativeStrength1m: ret1m !== null && spyReturn(21) !== null ? round(ret1m - spyReturn(21), 2) : null,
      rsi14: round(TA.rsi(closes, 14), 1),
      asOf: TA.last(b).date,
    };
  }

  const marquee = MARQUEE.map((m) => {
    const b = bars.get(m.symbol);
    const q = quotes[m.symbol];
    const closes = b ? closesOf(b) : [];
    const price = q?.last ?? (closes.length ? TA.last(closes) : null);
    const prev = closes.length > 1 ? closes[closes.length - 2] : (q?.previousClose ?? null);
    return {
      ...m,
      price: round(price, 4),
      change: price && prev ? round(price - prev, 4) : null,
      changePct: price && prev ? round(((price - prev) / prev) * 100, 2) : null,
      asOf: b?.length ? TA.last(b).date : null,
    };
  });

  const recessions = (fred.get('USREC') ?? [])
    .filter((p) => p.value >= 0.5)
    .map((p) => p.date);
  const recessionRanges = [];
  for (const d of recessions) {
    const open = recessionRanges[recessionRanges.length - 1];
    if (open && open.end === null) {
      const prevDate = new Date(open.start);
      const cur = new Date(d);
      if ((cur - prevDate) / 86400000 <= 40) {
        open.end = d;
        continue;
      }
      open.end = open.start;
    }
    recessionRanges.push({ start: d, end: null });
  }
  recessionRanges.forEach((r) => {
    if (r.end === null) r.end = r.start;
  });

  writeJson(path.join(DATA, 'indicators.json'), {
    lastUpdated: now.toISOString(),
    generatedBy: 'scripts/fetch-data.mjs',
    failures,
    recessions: recessionRanges,
    indicators,
  });
  writeJson(path.join(DATA, 'quotes.json'), { lastUpdated: now.toISOString(), marquee, quotes });
  writeJson(path.join(DATA, 'stocks.json'), { lastUpdated: now.toISOString(), stocks });
  writeJson(path.join(DATA, 'sectors.json'), { lastUpdated: now.toISOString(), sectors });

  log('building calendar');
  const calendar = await buildCalendar({ stockUniverse, now, quotes });
  writeJson(path.join(DATA, 'calendar.json'), calendar);

  log('building screener');
  const { buildScreener } = await import('./lib/screener.mjs');
  const screener = buildScreener({ indicators, stocks, sectors, bars, now });
  writeJson(path.join(DATA, 'screener.json'), screener);

  log('writing daily briefing');
  const briefing = buildBriefing({ indicators, stocks, sectors, marquee, now, recessions: recessionRanges });
  const dateKey = ymd(now);
  writeJson(path.join(DATA, 'briefings', `${dateKey}.json`), briefing);
  const index = readJson(path.join(DATA, 'briefings', 'index.json'), { briefings: [] });
  const entries = index.briefings.filter((b) => b.date !== dateKey);
  entries.unshift({
    date: dateKey,
    title: briefing.zh.title,
    summary: briefing.zh.summary,
    titleEn: briefing.en.title,
    summaryEn: briefing.en.summary,
    headline: briefing.zh.headline,
    headlineEn: briefing.en.headline,
    regime: briefing.regime,
  });
  writeJson(path.join(DATA, 'briefings', 'index.json'), { briefings: entries.slice(0, 180) });

  const stale = Object.entries(indicators).filter(([, v]) => v.stale).map(([k]) => k);
  log(`done in ${((Date.now() - startedAt) / 1000).toFixed(1)}s — ${Object.keys(indicators).length} indicators, ${stale.length} stale`);
  if (failures.length) log(`failures: ${failures.join(' | ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
