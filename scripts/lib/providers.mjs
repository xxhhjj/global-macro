import { get, csvToObjects, toNumber, cnbcTime, fromCnbcTime, stripTags, round } from './http.mjs';

const CNBC_BARS = 'https://ts-api.cnbc.com/harmony/app/bars';
const CNBC_QUOTE = 'https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol';

/**
 * Daily OHLC bars from CNBC. Works for indices (.SPX, .VIX, .MOVE), yields (US10Y),
 * futures (@CL.1, @GC.1, @HG.1), FX (JPY=), crypto (BTC=) and equities/ETFs.
 */
export async function cnbcBars(symbol, { years = 2, endDate = new Date() } = {}) {
  const start = new Date(endDate);
  start.setFullYear(start.getFullYear() - years);
  const url = `${CNBC_BARS}/${encodeURIComponent(symbol)}/1D/${cnbcTime(start)}/${cnbcTime(endDate)}/adjusted/EST5EDT.json`;
  const json = await get(url, { as: 'json' });
  const bars = json?.barData?.priceBars ?? [];
  return bars
    .map((b) => ({
      date: fromCnbcTime(b.tradeTime),
      open: toNumber(b.open),
      high: toNumber(b.high),
      low: toNumber(b.low),
      close: toNumber(b.close),
      volume: toNumber(b.volume),
    }))
    .filter((b) => b.date && b.close !== null);
}

/** Rich quote snapshot (last, change, PE, forward PE, beta, 52w range, market cap...). */
export async function cnbcQuotes(symbols) {
  const out = {};
  const chunks = [];
  for (let i = 0; i < symbols.length; i += 20) chunks.push(symbols.slice(i, i + 20));
  for (const chunk of chunks) {
    const url = `${CNBC_QUOTE}?symbols=${encodeURIComponent(chunk.join('|'))}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1`;
    const json = await get(url, { as: 'json' });
    const quotes = json?.FormattedQuoteResult?.FormattedQuote ?? [];
    for (const q of quotes) {
      if (!q || q.code !== 0 || !q.symbol) continue;
      out[q.symbol] = {
        symbol: q.symbol,
        name: q.name || q.shortName || q.symbol,
        last: toNumber(q.last),
        change: toNumber(q.change),
        changePct: toNumber(q.change_pct),
        previousClose: toNumber(q.previous_day_closing),
        volume: toNumber(q.volume),
        marketCap: q.mktcapView || null,
        pe: toNumber(q.pe),
        forwardPe: toNumber(q.fpe),
        eps: toNumber(q.eps),
        forwardEps: toNumber(q.feps),
        beta: toNumber(q.beta),
        dividendYield: toNumber(q.dividendyield),
        yearHigh: toNumber(q.yrhiprice),
        yearLow: toNumber(q.yrloprice),
        yearHighDate: q.yrhidate || null,
        yearLowDate: q.yrlodate || null,
        exchange: q.exchange || null,
        asOf: q.last_time || null,
        lastTime: q.last_timedate || null,
      };
    }
  }
  return out;
}

/** FRED series as CSV. No API key required. */
export async function fredSeries(id, { start = '2015-01-01' } = {}) {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(id)}&cosd=${start}`;
  const text = await get(url, { timeout: 30000 });
  const rows = csvToObjects(text);
  if (!rows.length) throw new Error(`FRED ${id}: empty csv`);
  const dateKey = Object.keys(rows[0]).find((k) => /date/i.test(k)) ?? Object.keys(rows[0])[0];
  const valueKey = Object.keys(rows[0]).find((k) => k !== dateKey);
  const points = rows
    .map((r) => ({ date: r[dateKey], value: toNumber(r[valueKey]) }))
    .filter((p) => p.date && p.value !== null);
  if (!points.length) throw new Error(`FRED ${id}: no valid points`);
  return points;
}

/** US Treasury daily yield curve (nominal or real) for a given year. */
export async function treasuryCurve(year, type = 'daily_treasury_yield_curve') {
  const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=${type}&field_tdr_date_value=${year}&page&_format=csv`;
  const rows = csvToObjects(await get(url, { timeout: 30000 }));
  return rows.map((r) => {
    const [mm, dd, yyyy] = (r.Date ?? '').split('/');
    const date = yyyy && mm && dd ? `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}` : null;
    return { date, raw: r };
  });
}

export function treasuryColumn(rows, column) {
  return rows
    .map((r) => ({ date: r.date, value: toNumber(r.raw[column]) }))
    .filter((p) => p.date && p.value !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** CBOE index history CSV, e.g. VIX_History.csv, VIX9D_History.csv, SKEW_History.csv */
export async function cboeIndexHistory(index) {
  const url = `https://cdn.cboe.com/api/global/us_indices/daily_prices/${index}_History.csv`;
  const rows = csvToObjects(await get(url, { timeout: 30000 }));
  const valueKey = Object.keys(rows[0] ?? {}).find((k) => k.toUpperCase() === index.toUpperCase());
  return rows
    .map((r) => {
      const [mm, dd, yyyy] = (r.DATE ?? '').split('/');
      const date = yyyy ? `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}` : null;
      const value = toNumber(valueKey ? r[valueKey] : (r.CLOSE ?? r.Close));
      return { date, value };
    })
    .filter((p) => p.date && p.value !== null);
}

const CNN_COMPONENTS = {
  market_momentum_sp500: 'Market Momentum (S&P 500 vs 125-day MA)',
  stock_price_strength: 'Stock Price Strength (52-week highs vs lows)',
  stock_price_breadth: 'Stock Price Breadth (McClellan Volume)',
  put_call_options: 'Put/Call Options Ratio',
  market_volatility_vix: 'Market Volatility (VIX vs 50-day MA)',
  junk_bond_demand: 'Junk Bond Demand (HY vs IG spread)',
  safe_haven_demand: 'Safe Haven Demand (stocks vs bonds)',
};

/** CNN Fear & Greed index: current score, history and the 7 sub-indicators. */
export async function cnnFearGreed() {
  const json = await get('https://production.dataviz.cnn.io/index/fearandgreed/graphdata', { as: 'json' });
  const current = json?.fear_and_greed;
  if (!current) throw new Error('CNN: missing fear_and_greed');
  const hist = json?.fear_and_greed_historical;
  const history = (hist?.data ?? [])
    .map((p) => ({ date: new Date(p.x).toISOString().slice(0, 10), value: round(p.y, 1) }))
    .filter((p) => p.value !== null);
  const components = Object.entries(CNN_COMPONENTS).map(([key, label]) => {
    const c = json[key];
    return {
      key,
      label,
      score: c ? round(c.score, 1) : null,
      rating: c?.rating ?? null,
      last: c?.data?.length ? round(c.data[c.data.length - 1].y, 4) : null,
      history: (c?.data ?? []).map((p) => ({ date: new Date(p.x).toISOString().slice(0, 10), value: round(p.y, 4) })),
    };
  });
  return {
    score: round(current.score, 1),
    rating: current.rating,
    timestamp: current.timestamp,
    previousClose: round(current.previous_close, 1),
    previousWeek: round(current.previous_1_week, 1),
    previousMonth: round(current.previous_1_month, 1),
    previousYear: round(current.previous_1_year, 1),
    history,
    components,
  };
}

/** CBOE daily market statistics -> equity put/call ratio. */
export async function cboePutCallRatio() {
  const html = await get('https://www.cboe.com/us/options/market_statistics/daily/', { timeout: 30000 });
  const pick = (name) => {
    const re = new RegExp(`${name}\\\\?",?\\\\?"value\\\\?":\\\\?"([0-9.]+)`, 'i');
    const m = html.match(re);
    return m ? toNumber(m[1]) : null;
  };
  const value = pick('EQUITY PUT/CALL RATIO');
  if (value === null) throw new Error('CBOE: equity put/call ratio not found');
  const dateMatch = html.match(/\\?"(?:tradeDate|asOfDate|date)\\?":\\?"(\d{4}-\d{2}-\d{2})/i);
  return {
    value,
    total: pick('TOTAL PUT/CALL RATIO'),
    index: pick('INDEX PUT/CALL RATIO'),
    date: dateMatch ? dateMatch[1] : null,
  };
}

/** S&P 500 constituents (symbol, name, GICS sector). */
export async function sp500Constituents() {
  const url = 'https://raw.githubusercontent.com/datasets/s-and-p-500-companies/master/data/constituents.csv';
  const rows = csvToObjects(await get(url, { timeout: 30000 }));
  const list = rows
    .map((r) => ({
      symbol: (r.Symbol || '').trim().replace(/\./g, '-'),
      name: (r.Security || '').trim(),
      sector: (r['GICS Sector'] || '').trim(),
      subIndustry: (r['GICS Sub-Industry'] || '').trim(),
    }))
    .filter((s) => s.symbol);
  if (list.length < 400) throw new Error(`SP500 list looks short: ${list.length}`);
  return list;
}

/** Nasdaq earnings calendar for a given date (YYYY-MM-DD). */
export async function nasdaqEarnings(date) {
  const url = `https://api.nasdaq.com/api/calendar/earnings?date=${date}`;
  const json = await get(url, { as: 'json', headers: { Accept: 'application/json' } });
  const rows = json?.data?.rows ?? [];
  return rows.map((r) => ({
    symbol: r.symbol,
    name: r.name,
    time: r.time,
    epsForecast: toNumber(r.epsForecast),
    marketCap: r.marketCap,
    lastYearEps: toNumber(r.lastYearEPS),
    lastYearDate: r.lastYearDate,
  }));
}

/** FOMC meeting dates scraped from the Federal Reserve calendar page. */
export async function fedFomcDates(year = new Date().getFullYear()) {
  const html = await get('https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm', { timeout: 30000 });
  const text = stripTags(html);
  const results = [];
  const monthNames = 'January|February|March|April|May|June|July|August|September|October|November|December';
  const re = new RegExp(`(${monthNames})\\s+(\\d{1,2})(?:[-–](\\d{1,2}))?\\s*\\*?\\s*(?=\\d{4}|\\(?)`, 'g');
  const sections = text.split(/\b(20\d{2})\s+FOMC Meetings?/i);
  for (let i = 1; i < sections.length; i += 2) {
    const y = Number(sections[i]);
    if (y < year - 1) continue;
    const body = sections[i + 1] ?? '';
    let m;
    while ((m = re.exec(body))) {
      const month = monthNames.split('|').indexOf(m[1]) + 1;
      const day = Number(m[2]);
      if (!month || !day) continue;
      results.push({ date: `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`, year: y });
    }
  }
  return results;
}

/** S&P 500 forward P/E from multpl.com (best effort). */
export async function multplForwardPe() {
  const html = await get('https://www.multpl.com/s-p-500-forward-pe-ratio/table/by-month', { timeout: 30000 });
  const rows = [...html.matchAll(/<tr[^>]*>\s*<td[^>]*>([^<]+)<\/td>\s*<td[^>]*>\s*([0-9.]+)\s*<\/td>/g)];
  const points = rows
    .map((m) => {
      const d = new Date(m[1].trim());
      if (Number.isNaN(d.getTime())) return null;
      return { date: d.toISOString().slice(0, 10), value: toNumber(m[2]) };
    })
    .filter(Boolean);
  if (!points.length) throw new Error('multpl: no forward PE rows');
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

/** Atlanta Fed GDPNow nowcast (best effort: the page renders the value client-side). */
export async function gdpNow() {
  const html = await get('https://www.atlantafed.org/cqer/research/gdpnow', { timeout: 40000 });
  const patterns = [
    /GDPNow[^<]{0,200}?([0-9]\.[0-9])\s*percent/i,
    /([0-9]\.[0-9])\s*percent[^<]{0,120}?annualized/i,
    /"gdpnow[^"]*"\s*:\s*"?([0-9]\.[0-9])/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return { value: toNumber(m[1]) };
  }
  throw new Error('GDPNow: value not found in page');
}

/** TSMC monthly revenue YoY (best effort; investor.tsmc.com is behind a bot wall). */
export async function tsmcRevenueYoY() {
  const html = await get('https://investor.tsmc.com/english/monthly-revenue', { timeout: 30000 });
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => stripTags(m[1]));
  const parsed = [];
  for (const row of rows) {
    const m = row.match(/(\d{4})[/-](\d{1,2})/);
    const pct = row.match(/(-?\d+\.\d+)\s*%/);
    if (m && pct) parsed.push({ date: `${m[1]}-${String(m[2]).padStart(2, '0')}`, value: toNumber(pct[1]) });
  }
  if (!parsed.length) throw new Error('TSMC: revenue table not found');
  return parsed.sort((a, b) => a.date.localeCompare(b.date));
}
