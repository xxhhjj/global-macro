/** Regime screener: quadrant probabilities, risk radar and expected-move playbook. */

const clamp = (x, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, x));
const round = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? null : Number(x.toFixed(d)));

const QUADRANTS = {
  goldilocks: {
    zh: '金发姑娘',
    en: 'Goldilocks',
    stanceZh: '增长稳健 + 通胀温和，超配成长与信用',
    stanceEn: 'Solid growth, tame inflation — overweight growth and credit',
    assetsZh: '科技成长 / 可选消费 / 高收益债',
    assetsEn: 'Tech growth / consumer discretionary / high yield',
    equity: 80,
  },
  reflation: {
    zh: '再通胀',
    en: 'Reflation',
    stanceZh: '增长加速 + 通胀上行，超配周期与实物资产',
    stanceEn: 'Accelerating growth with rising inflation — own cyclicals and real assets',
    assetsZh: '能源 / 金融 / 工业 / 铜',
    assetsEn: 'Energy / financials / industrials / copper',
    equity: 70,
  },
  stagflation: {
    zh: '滞胀',
    en: 'Stagflation',
    stanceZh: '增长走弱 + 通胀高企，超配现金与黄金',
    stanceEn: 'Slowing growth with sticky inflation — hold cash and gold',
    assetsZh: '黄金 / 能源 / 现金 / 防御',
    assetsEn: 'Gold / energy / cash / defensives',
    equity: 45,
  },
  recession: {
    zh: '衰退',
    en: 'Recession',
    stanceZh: '增长收缩 + 通胀回落，超配久期与防御',
    stanceEn: 'Growth contraction, falling inflation — duration and defensives',
    assetsZh: '长端国债 / 公用事业 / 必需消费 / 黄金',
    assetsEn: 'Long duration / utilities / staples / gold',
    equity: 35,
  },
};

export function buildScreener({ indicators, stocks, sectors, now }) {
  const v = (id, fallback) => {
    const x = indicators[id]?.value;
    return x === undefined || x === null || !Number.isFinite(x) ? fallback : x;
  };

  const breadth = v('above-200d', 50);
  const vix = v('vix', 18);
  const credit = v('credit-spread', 350);
  const curve = v('us2y10y', 0.2);
  const netLiq = v('net-liquidity', 6);
  const copperGold = v('copper-gold', 0.15);
  const gdpNow = v('gdp-now', 2);
  const tips = v('tips10y', 2);
  const wti = v('wti-oil', 70);
  const fg = v('fear-greed', 50);

  // Growth score (0-100): breadth carries the most weight, with activity and curve slope.
  const growth = clamp(50 + (breadth - 50) * 0.9 + (gdpNow - 2) * 9 + curve * 5 + (copperGold / 0.15 - 1) * 10, 3, 97);
  // Inflation score (0-100): copper/gold as the market-implied inflation proxy, oil momentum, real yields.
  const inflation = clamp(45 + (copperGold / 0.15 - 1) * 30 + (wti - 70) * 0.35 + (tips < 1 ? 12 : 0) + (tips > 2.2 ? -6 : 0), 3, 97);

  const g = growth / 100;
  const i = inflation / 100;
  const raw = {
    goldilocks: g * (1 - i),
    reflation: g * i,
    stagflation: (1 - g) * i,
    recession: (1 - g) * (1 - i),
  };
  const total = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  const probabilities = Object.entries(raw)
    .map(([key, p]) => ({
      key,
      label: QUADRANTS[key].en,
      labelZh: QUADRANTS[key].zh,
      prob: round((p / total) * 100, 1),
      stanceZh: QUADRANTS[key].stanceZh,
      stanceEn: QUADRANTS[key].stanceEn,
      assetsZh: QUADRANTS[key].assetsZh,
      assetsEn: QUADRANTS[key].assetsEn,
    }))
    .sort((a, b) => b.prob - a.prob);

  const regime = probabilities[0].key;
  const confidence = probabilities[0].prob;
  const q = QUADRANTS[regime];

  const volRisk = clamp(((vix - 12) / 30) * 100);
  const creditRisk = clamp(((credit - 250) / 500) * 100);
  const breadthRisk = clamp(100 - breadth);
  const riskScore = Math.round(0.4 * volRisk + 0.35 * creditRisk + 0.25 * breadthRisk);
  const riskState = riskScore < 35 ? 'low' : riskScore < 60 ? 'neutral' : 'high';
  const suggestedEquity = Math.round(clamp(100 - riskScore * 0.85, 20, 95));
  const maxDrawdown = round(3 + riskScore * 0.22, 1);

  const scoreOf = (s) => s?.score ?? 50;
  const pairs = Object.values(stocks)
    .map((s) => ({
      symbol: s.symbol,
      name: s.name,
      nameZh: s.nameZh,
      sector: s.sector,
      sectorZh: s.sectorZh,
      price: s.price,
      changePct: s.changePct,
      score: s.score,
      trend: s.trend,
      rsi14: s.rsi14,
      beta: s.beta,
      expectedMove1w: s.expectedMove1w,
      expectedMove1m: s.expectedMove1m,
      marketCap: s.marketCap,
    }))
    .sort((a, b) => scoreOf(b) - scoreOf(a) || (b.marketCap ?? 0) - (a.marketCap ?? 0));

  const sectorList = Object.values(sectors)
    .map((s) => ({
      etf: s.etf,
      slug: s.slug,
      name: s.name,
      nameZh: s.nameZh,
      style: s.style,
      change1m: s.change1m,
      change3m: s.change3m,
      relativeStrength1m: s.relativeStrength1m,
      rsi14: s.rsi14,
    }))
    .sort((a, b) => (b.relativeStrength1m ?? -99) - (a.relativeStrength1m ?? -99));

  return {
    lastUpdated: now.toISOString(),
    regime: {
      quadrant: regime,
      label: q.en,
      labelZh: q.zh,
      confidence,
      probabilities,
      stanceZh: q.stanceZh,
      stanceEn: q.stanceEn,
      assetsZh: q.assetsZh,
      assetsEn: q.assetsEn,
      baseEquity: q.equity,
      inputs: [
        { key: 'growth', label: 'Growth', labelZh: '增长', value: round(growth, 1) },
        { key: 'inflation', label: 'Inflation', labelZh: '通胀', value: round(inflation, 1) },
        { key: 'liquidity', label: 'Liquidity', labelZh: '流动性', value: round(clamp(50 + (netLiq - 6) * 25, 0, 100), 1) },
        { key: 'sentiment', label: 'Sentiment', labelZh: '情绪', value: round(fg, 1) },
      ],
    },
    risk: {
      score: riskScore,
      state: riskState,
      suggestedEquity,
      maxDrawdown,
      rows: [
        { key: 'volatility', label: 'Volatility', labelZh: '波动率风险', value: round(volRisk, 0) },
        { key: 'credit', label: 'Credit', labelZh: '信用风险', value: round(creditRisk, 0) },
        { key: 'breadth', label: 'Breadth', labelZh: '广度风险', value: round(breadthRisk, 0) },
      ],
      notesZh: [
        `VIX ${round(vix, 1)} 对应波动风险 ${round(volRisk, 0)}/100，${volRisk < 40 ? '对冲成本偏低，可从容管理敞口' : '需通过期权或降低仓位控制尾部风险'}。`,
        `高收益利差 ${round(credit, 0)}bp 对应信用风险 ${round(creditRisk, 0)}/100，${creditRisk < 45 ? '融资环境正常' : '信用条件趋紧，低评级敞口需谨慎'}。`,
        `市场广度风险 ${round(breadthRisk, 0)}/100，${breadthRisk < 40 ? '参与度广泛，趋势更可持续' : '上涨集中度高，回调时脆弱性更大'}。`,
      ],
      notesEn: [
        `VIX at ${round(vix, 1)} maps to a vol-risk read of ${round(volRisk, 0)}/100 — ${volRisk < 40 ? 'hedging is cheap, manage exposure calmly' : 'use options or trim size to cap tail risk'}.`,
        `HY OAS at ${round(credit, 0)}bp implies credit risk of ${round(creditRisk, 0)}/100 — ${creditRisk < 45 ? 'funding conditions are normal' : 'credit is tightening; be careful with lower-quality exposure'}.`,
        `Breadth risk is ${round(breadthRisk, 0)}/100 — ${breadthRisk < 40 ? 'participation is broad and trends are more durable' : 'gains are concentrated, raising fragility on pullbacks'}.`,
      ],
    },
    pairs: pairs.slice(0, 30),
    sectors: sectorList,
    rules: [
      {
        title: 'How the regime is scored',
        titleZh: '象限如何计算',
        text: 'Growth blends 200-day breadth, GDPNow and the 2s10s slope. Inflation blends the copper/gold ratio, oil and real yields. The four quadrants are the normalized products of those two scores.',
        textZh: '增长分综合 200 日均线广度、GDPNow 与 2s10s 曲线；通胀分综合铜金比、原油与 TIPS 实际利率。四个象限为两个得分的归一化组合。',
      },
      {
        title: 'How risk is scored',
        titleZh: '风险如何计算',
        text: 'Risk = 40% volatility (VIX), 35% credit (HY OAS), 25% breadth. Suggested equity exposure is a linear de-risking of that score, not a timing model.',
        textZh: '风险分 = 40% 波动率（VIX）+ 35% 信用（高收益利差）+ 25% 广度。建议权益仓位由风险分线性折算，并非择时模型。',
      },
      {
        title: 'Expected moves',
        titleZh: '预期波动',
        text: 'Expected moves are 1-sigma ranges from 20-day realized volatility, scaled by the square root of time. They describe dispersion, not direction.',
        textZh: '预期波动基于 20 日已实现波动率的 1 倍标准差区间，并按时间平方根缩放，只描述幅度而非方向。',
      },
    ],
  };
}
