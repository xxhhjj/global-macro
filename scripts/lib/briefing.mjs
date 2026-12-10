/** Generate the daily macro briefing from the freshly computed indicator set. */

const fmt = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '—' : x.toFixed(d));
const signed = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '—' : `${x > 0 ? '+' : ''}${x.toFixed(d)}`);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function thirdFriday(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const day = 1 + ((5 - first.getUTCDay() + 7) % 7) + 14;
  return new Date(Date.UTC(year, month, day));
}
function nextOpex(now) {
  let d = thirdFriday(now.getUTCFullYear(), now.getUTCMonth());
  if (d < now) d = thirdFriday(now.getUTCFullYear(), now.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}
function nextMonthEnd(now) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function trendWord(change, upZh, downZh, flatZh, upEn, downEn, flatEn) {
  if (change === null || !Number.isFinite(change) || Math.abs(change) < 0.005) return { zh: flatZh, en: flatEn };
  return change > 0 ? { zh: upZh, en: upEn } : { zh: downZh, en: downEn };
}

export function buildBriefing({ indicators, stocks, now }) {
  const v = (id) => indicators[id]?.value ?? null;
  const chg = (id) => indicators[id]?.change ?? null;

  const netLiq = v('net-liquidity');
  const netLiqChg = chg('net-liquidity');
  const tenY = v('us10y');
  const tenChg = chg('us10y');
  const vix = v('vix');
  const vixChg = chg('vix');
  const fg = v('fear-greed');
  const breadth = v('above-200d');
  const breadthChg = chg('above-200d');
  const credit = v('credit-spread');
  const dxy = v('dxy');
  const wti = v('wti-oil');
  const gold = v('gold');
  const btc = v('btc');
  const curve = v('us2y10y');
  const rsp = v('rsp-spy-ratio');

  const riskOn = (vix ?? 18) < 17 && (breadth ?? 50) >= 55 && (credit ?? 350) < 400;
  const riskOff = (vix ?? 18) > 22 || (breadth ?? 50) < 40 || (credit ?? 350) > 500;
  const regime = riskOn ? 'risk-on' : riskOff ? 'risk-off' : 'neutral';

  const headlines = {
    'risk-on': {
      zh: '流动性平稳，波动率受抑，市场广度扩散',
      en: 'Liquidity stable, volatility compressed as breadth broadens',
    },
    neutral: {
      zh: '宏观信号分化，仓位宜均衡而非追逐风险',
      en: 'Mixed macro signals argue for balance over risk-chasing',
    },
    'risk-off': {
      zh: '波动率抬升、广度收窄，防御优先',
      en: 'Rising volatility and narrowing breadth favor defense',
    },
  }[regime];

  const liqTrend = trendWord(netLiqChg, '温和扩张', '边际收紧', '基本持平', 'edging higher', 'edging lower', 'flat');
  const volWord = trendWord(vixChg, '波动率抬升', '波动率回落', '波动率持平', 'volatility rising', 'volatility easing', 'volatility flat');
  const breadthWord = trendWord(breadthChg, '广度改善', '广度走弱', '广度持平', 'breadth improving', 'breadth deteriorating', 'breadth flat');

  const chips = [
    { label: '净流动性', labelEn: 'Net Liquidity', value: netLiq === null ? '—' : `$${fmt(netLiq, 2)}T`, id: 'net-liquidity' },
    { label: '10Y 收益率', labelEn: '10Y Yield', value: tenY === null ? '—' : `${fmt(tenY, 2)}%`, id: 'us10y' },
    { label: 'VIX', labelEn: 'VIX', value: vix === null ? '—' : fmt(vix, 2), id: 'vix' },
    { label: '恐惧贪婪', labelEn: 'Fear & Greed', value: fg === null ? '—' : fmt(fg, 0), id: 'fear-greed' },
  ];

  const zhObservations = [
    `美联储净流动性约 $${fmt(netLiq, 2)}T，${liqTrend.zh}（${signed(netLiqChg, 2)}T）。10Y 名义收益率 ${fmt(tenY, 2)}%（${signed(tenChg ? tenChg * 100 : null, 0)}bp），2s10s 曲线 ${curve === null ? '—' : `${signed(curve, 2)}pp`}。`,
    `VIX 报 ${fmt(vix, 2)}，${volWord.zh}；CNN 恐惧贪婪指数 ${fmt(fg, 0)}。信用利差 ${credit === null ? '—' : `${fmt(credit, 0)}bp`}，${(credit ?? 350) < 400 ? '融资环境未出现压力' : '需警惕信用条件收紧'}。`,
    `标普 500 成分股中 ${fmt(breadth, 0)}% 站上 200 日均线，${breadthWord.zh}；RSP/SPY 等权比值 ${fmt(rsp, 3)}，${(rsp ?? 0.25) > 0.27 ? '等权相对占优，行情扩散' : '权重股主导，集中度偏高'}。`,
    `跨资产：DXY ${fmt(dxy, 2)}，WTI 原油 $${fmt(wti, 1)}，黄金 $${fmt(gold, 0)}，BTC $${fmt(btc, 0)}，风险资产与美元同步性偏低，${regime === 'risk-off' ? '避险资产受青睐' : '资金仍偏向风险资产'}。`,
  ];

  const enObservations = [
    `Fed net liquidity stands near $${fmt(netLiq, 2)}T and is ${liqTrend.en} (${signed(netLiqChg, 2)}T). The 10Y yields ${fmt(tenY, 2)}% (${signed(tenChg ? tenChg * 100 : null, 0)}bp) with the 2s10s curve at ${curve === null ? '—' : `${signed(curve, 2)}pp`}.`,
    `VIX prints ${fmt(vix, 2)} — ${volWord.en} — while CNN Fear & Greed reads ${fmt(fg, 0)}. High-yield OAS at ${credit === null ? '—' : `${fmt(credit, 0)}bp`} suggests ${(credit ?? 350) < 400 ? 'no funding stress' : 'tightening credit conditions'}.`,
    `${fmt(breadth, 0)}% of S&P 500 constituents trade above their 200-day average, ${breadthWord.en}; the RSP/SPY ratio at ${fmt(rsp, 3)} signals ${(rsp ?? 0.25) > 0.27 ? 'broadening participation' : 'heavy concentration in mega caps'}.`,
    `Cross-asset: DXY ${fmt(dxy, 2)}, WTI $${fmt(wti, 1)}, gold $${fmt(gold, 0)}, BTC $${fmt(btc, 0)}. Correlation between risk assets and the dollar is subdued, ${regime === 'risk-off' ? 'with capital seeking havens' : 'and flows remain pro-risk'}.`,
  ];

  const stanceZh = {
    'risk-on': '趋势与广度共振向上，可维持偏高的权益仓位，但需以波动率抬升作为减仓触发条件。',
    neutral: '宏观信号缺乏一致性，建议均衡配置、控制单一因子暴露，等待广度与流动性给出方向。',
    'risk-off': '波动率与信用利差同时走弱权益，应提升现金与防御性资产比例，回避高贝塔追涨。',
  }[regime];
  const stanceEn = {
    'risk-on': 'Trend and breadth are aligned; keep equity exposure elevated but use a volatility spike as the de-risking trigger.',
    neutral: 'Macro signals are inconsistent. Stay balanced, cap single-factor exposure and wait for breadth and liquidity to resolve direction.',
    'risk-off': 'Volatility and credit spreads are both hostile to equities. Raise cash and defensives, avoid chasing high-beta rallies.',
  }[regime];

  const catalystsZh = `未来两周的关键窗口：${nextOpex(now)} 月度期权到期、${nextMonthEnd(now)} 月末再平衡，以及大型科技股财报与美联储官员讲话。若 10Y 快速上行或信用利差走阔，优先降低高估值成长敞口；反之若广度继续改善，可回补周期与中小盘。`;
  const catalystsEn = `Key windows over the next two weeks: monthly options expiry on ${nextOpex(now)}, month-end rebalancing on ${nextMonthEnd(now)}, plus mega-cap tech earnings and Fed commentary. If the 10Y breaks higher or credit spreads widen, cut expensive growth first; if breadth keeps improving, add cyclicals and small caps.`;

  const dayName = now.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const dateLabel = now.toISOString().slice(0, 10);

  return {
    date: dateLabel,
    generatedAt: now.toISOString(),
    regime,
    chips,
    zh: {
      title: `每日宏观简报 · ${dateLabel}`,
      headline: headlines.zh,
      summary: `${headlines.zh}。净流动性 $${fmt(netLiq, 2)}T，10Y ${fmt(tenY, 2)}%，VIX ${fmt(vix, 2)}，恐惧贪婪 ${fmt(fg, 0)}。`,
      executiveSummary: `${dayName === 'Monday' ? '新一周开局，' : ''}${stanceZh} 当前净流动性 ${liqTrend.zh}，长端利率 ${tenChg === null ? '变化有限' : tenChg >= 0 ? '小幅上行' : '小幅回落'}，波动率处于 ${(vix ?? 18) < 16 ? '低位' : (vix ?? 18) > 22 ? '高位' : '中位'} 区间。${riskOn ? '这是典型的“金发姑娘”环境，但需提防拥挤交易。' : riskOff ? '这是典型的风险收缩环境，现金与防御资产更具性价比。' : '信号分化，纪律优先于方向判断。'}`,
      observations: zhObservations,
      catalysts: catalystsZh,
      riskNote: '本简报由公开数据自动生成，仅用于研究与教育，不构成投资建议。',
    },
    en: {
      title: `Daily Macro Briefing · ${dateLabel}`,
      headline: headlines.en,
      summary: `${headlines.en}. Net liquidity $${fmt(netLiq, 2)}T, 10Y ${fmt(tenY, 2)}%, VIX ${fmt(vix, 2)}, Fear & Greed ${fmt(fg, 0)}.`,
      executiveSummary: `${stanceEn} Net liquidity is ${liqTrend.en}, the long end ${tenChg === null ? 'is little changed' : tenChg >= 0 ? 'drifted higher' : 'eased'}, and volatility sits in the ${(vix ?? 18) < 16 ? 'low' : (vix ?? 18) > 22 ? 'high' : 'mid'} range. ${riskOn ? 'This is a classic goldilocks backdrop — respect it, but watch crowded positioning.' : riskOff ? 'This is a risk-contraction regime; cash and defensives carry the better risk-adjusted return.' : 'Signals are split, so process beats prediction.'}`,
      observations: enObservations,
      catalysts: catalystsEn,
      riskNote: 'Auto-generated from public data for research and education only. Not investment advice.',
    },
  };
}
