/** Build the forward-looking event calendar: macro events + earnings for the stock universe. */
import * as P from './providers.mjs';
import { pool, ymd } from './http.mjs';

const DAY = 86400000;

function thirdFriday(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const weekday = first.getUTCDay();
  const day = 1 + ((5 - weekday + 7) % 7) + 14;
  return new Date(Date.UTC(year, month, day));
}

function lastTradingDay(year, month) {
  const d = new Date(Date.UTC(year, month + 1, 0));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() - 1);
  return d;
}

function monthlyMacroEvents(now) {
  const events = [];
  for (let i = 0; i < 3; i++) {
    const ref = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    const y = ref.getUTCFullYear();
    const m = ref.getUTCMonth();

    const opex = thirdFriday(y, m);
    if (opex >= now - DAY) {
      events.push({
        id: `opex-${ymd(opex)}`,
        date: ymd(opex),
        time: '16:00',
        type: 'macro',
        importance: 'high',
        title: 'Monthly Options Expiration',
        titleZh: '月度期权到期日',
        detail: 'Monthly equity and index options expire. Pin risk and gamma unwind often amplify late-session moves.',
        detailZh: '月度股票与指数期权集中到期，做市商对冲与 gamma 释放常放大尾盘波动。',
      });
    }

    if (m % 3 === 2) {
      const quad = thirdFriday(y, m);
      if (quad >= now - DAY) {
        events.push({
          id: `quad-${ymd(quad)}`,
          date: ymd(quad),
          time: '16:00',
          type: 'macro',
          importance: 'high',
          title: 'Quarterly Quad Witching',
          titleZh: '季度四巫日',
          detail: 'Index futures, index options, stock options and single-stock futures expire together — the heaviest liquidity event of the quarter.',
          detailZh: '股指期货、股指期权、股票期权与个股期货同日到期，是当季流动性冲击最大的事件。',
        });
      }
    }

    const eom = lastTradingDay(y, m);
    if (eom >= now - DAY) {
      events.push({
        id: `eom-${ymd(eom)}`,
        date: ymd(eom),
        time: '16:00',
        type: 'macro',
        importance: m % 3 === 2 ? 'high' : 'low',
        title: m % 3 === 2 ? 'Quarter-End Rebalancing' : 'Month-End Rebalancing',
        titleZh: m % 3 === 2 ? '季末再平衡' : '月末再平衡',
        detail: 'Pension and target-vol funds rebalance exposures. Window dressing can distort the close.',
        detailZh: '养老金与目标波动率基金调整敞口，窗口粉饰效应可能扭曲收盘价。',
      });
    }
  }
  return events;
}

function normTime(raw) {
  const t = String(raw ?? '').toLowerCase();
  if (t.includes('pre')) return 'pre-market';
  if (t.includes('after')) return 'after-hours';
  return 'TBD';
}

const toCap = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const m = String(v ?? '').match(/([0-9.]+)\s*([KMBT])?/i);
  if (!m) return 0;
  const mult = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[(m[2] ?? '').toUpperCase()] ?? 1;
  const n = Number(m[1]) * mult;
  return Number.isFinite(n) ? n : 0;
};

export async function buildCalendar({ stockUniverse, now, quotes = {} }) {
  const events = monthlyMacroEvents(now);

  try {
    const fomc = await P.fedFomcDates(now.getUTCFullYear());
    const alsoNext = await P.fedFomcDates(now.getUTCFullYear() + 1).catch(() => []);
    for (const f of [...fomc, ...alsoNext]) {
      const d = new Date(`${f.date}T00:00:00Z`);
      if (d < now - DAY || d > now.getTime() + 120 * DAY) continue;
      events.push({
        id: `fomc-${f.date}`,
        date: f.date,
        time: '14:00',
        type: 'macro',
        importance: 'high',
        title: 'FOMC Rate Decision',
        titleZh: '美联储 FOMC 利率决议',
        detail: 'FOMC statement, Summary of Economic Projections and press conference. The single largest scheduled macro volatility window.',
        detailZh: 'FOMC 声明、经济预测摘要（点阵图）与主席记者会，是日程内最大的宏观波动窗口。',
      });
    }
  } catch (e) {
    /* keep calendar useful without FOMC dates */
  }

  const universe = new Map(stockUniverse.map((s) => [s.symbol, s]));
  const days = [];
  for (let i = 0; i <= 20; i++) {
    const d = new Date(now.getTime() + i * DAY);
    if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue;
    days.push(ymd(d));
  }

  const results = await pool(days, 4, async (date) => {
    try {
      return { date, rows: await P.nasdaqEarnings(date) };
    } catch {
      return { date, rows: [] };
    }
  });

  for (const r of results) {
    if (!r.ok) continue;
    for (const row of r.value.rows) {
      const u = universe.get(row.symbol);
      if (!u) continue;
      const cap = toCap(quotes[row.symbol]?.marketCap);
      const importance = cap >= 300e9 ? 'high' : cap >= 50e9 ? 'medium' : 'low';
      events.push({
        id: `earn-${row.symbol}-${r.value.date}`,
        date: r.value.date,
        time: normTime(row.time),
        type: 'earnings',
        importance,
        symbol: row.symbol,
        title: `${u.name} Earnings`,
        titleZh: `${u.nameZh} 财报`,
        detail: row.epsForecast !== null && row.epsForecast !== undefined ? `Consensus EPS ${row.epsForecast}.` : 'Quarterly earnings release.',
        detailZh: row.epsForecast !== null && row.epsForecast !== undefined ? `市场一致预期 EPS ${row.epsForecast}。` : '季度财报发布。',
      });
    }
  }

  const order = { 'pre-market': 0, TBD: 1, 'after-hours': 2, '14:00': 3, '16:00': 4 };
  events.sort((a, b) => a.date.localeCompare(b.date) || (order[a.time] ?? 9) - (order[b.time] ?? 9));

  return {
    lastUpdated: new Date().toISOString(),
    from: ymd(now),
    to: ymd(new Date(now.getTime() + 120 * DAY)),
    events,
  };
}
