export type Locale = 'en' | 'zh';
export type Group = 'liquidity' | 'sentiment' | 'structure' | 'crossAsset' | 'macro' | 'micro';

export interface StatusRange {
  min: number | null;
  max: number | null;
  status: 'success' | 'neutral' | 'warning' | 'danger';
}

export interface IndicatorDef {
  id: string;
  group: Group;
  kind: 'scalar' | 'levels';
  format: string;
  changeMode: 'abs' | 'pct' | 'none';
  statusRanges: StatusRange[];
  source: string;
  provider: Record<string, unknown>;
  combine?: 'diff' | 'ratio' | 'ratio100';
  zh: { label: string; subtext: string; logic: string; formula: string };
  en: { label: string; subtext: string; logic: string; formula: string };
}

export interface IndicatorValue {
  value: number | null;
  prev?: number | null;
  change?: number | null;
  changePct?: number | null;
  status?: string;
  asOf?: string | null;
  source?: string;
  stale?: boolean;
  extra?: {
    rating?: string;
    previousClose?: number;
    previousWeek?: number;
    previousMonth?: number;
    previousYear?: number;
    components?: { name: string; value: number; rating?: string }[];
    total?: number;
    index?: number;
    [k: string]: unknown;
  };
}

export interface IndicatorsFile {
  lastUpdated: string | null;
  failures?: string[];
  recessions?: { start: string; end: string }[];
  indicators: Record<string, IndicatorValue>;
}

export interface HistoryPoint {
  date: string;
  value: number;
}

export interface IndicatorHistory {
  id: string;
  updated: string;
  points: HistoryPoint[];
}

export interface MarqueeItem {
  symbol: string;
  id: string;
  label: string;
  labelZh: string;
  format: string;
  price: number | null;
  change: number | null;
  changePct: number | null;
  asOf: string | null;
}

export interface QuotesFile {
  lastUpdated: string | null;
  marquee: MarqueeItem[];
  quotes: Record<string, Record<string, unknown>>;
}

export interface ExpectedMove {
  pct: number;
  up: number;
  down: number;
}

export interface StockData {
  symbol: string;
  name: string;
  nameZh: string;
  group: string;
  sector: string;
  sectorZh: string;
  price: number;
  change: number;
  changePct: number;
  volume: number | null;
  marketCap: number | null;
  pe: number | null;
  forwardPe: number | null;
  eps: number | null;
  forwardEps: number | null;
  dividendYield: number | null;
  beta: number | null;
  ma20: number | null;
  ma50: number | null;
  ma200: number | null;
  rsi14: number | null;
  atr14: number | null;
  hv20: number | null;
  hv60: number | null;
  yearHigh: number;
  yearLow: number;
  distFromHigh: number;
  support: number | null;
  resistance: number | null;
  pivot: number | null;
  r1: number | null;
  r2: number | null;
  s1: number | null;
  s2: number | null;
  return1d: number | null;
  return1w: number | null;
  return1m: number | null;
  return3m: number | null;
  returnYtd: number | null;
  expectedMove1w: ExpectedMove | null;
  expectedMove1m: ExpectedMove | null;
  trend: 'uptrend' | 'pullback' | 'downtrend';
  score: number;
  asOf: string;
}

export interface StocksFile {
  lastUpdated: string | null;
  stocks: Record<string, StockData>;
}

export interface SectorDef {
  slug: string;
  etf: string;
  style: 'growth' | 'cyclical' | 'defensive';
  name: string;
  nameZh: string;
  desc: string;
  descZh: string;
}

export interface SectorData {
  etf: string;
  slug: string;
  name: string;
  nameZh: string;
  style: SectorDef['style'];
  price: number;
  change1d: number | null;
  change1w: number | null;
  change1m: number | null;
  change3m: number | null;
  changeYtd: number | null;
  relativeStrength1m: number | null;
  rsi14: number | null;
  asOf: string;
}

export interface SectorsFile {
  lastUpdated: string | null;
  sectors: Record<string, SectorData>;
}

export interface StockHistory {
  symbol: string;
  updated: string;
  points: { date: string; close: number; volume: number | null }[];
}

export interface CalendarEvent {
  id: string;
  date: string;
  time: string;
  type: 'macro' | 'earnings';
  importance: 'high' | 'medium' | 'low';
  symbol?: string;
  title: string;
  titleZh: string;
  detail: string;
  detailZh: string;
}

export interface CalendarFile {
  lastUpdated: string;
  from: string;
  to: string;
  events: CalendarEvent[];
}

export interface RegimeProbability {
  key: string;
  label: string;
  labelZh: string;
  prob: number;
  stanceZh: string;
  stanceEn: string;
  assetsZh: string;
  assetsEn: string;
}

export interface ScreenerFile {
  lastUpdated: string;
  regime: {
    quadrant: string;
    label: string;
    labelZh: string;
    confidence: number;
    probabilities: RegimeProbability[];
    stanceZh: string;
    stanceEn: string;
    assetsZh: string;
    assetsEn: string;
    baseEquity: number;
    inputs: { key: string; label: string; labelZh: string; value: number }[];
  };
  risk: {
    score: number;
    state: 'low' | 'neutral' | 'high';
    suggestedEquity: number;
    maxDrawdown: number;
    rows: { key: string; label: string; labelZh: string; value: number }[];
    notesZh: string[];
    notesEn: string[];
  };
  pairs: (Pick<
    StockData,
    'symbol' | 'name' | 'nameZh' | 'sector' | 'sectorZh' | 'price' | 'changePct' | 'score' | 'trend' | 'rsi14' | 'beta'
  > & { marketCap: number | null; expectedMove1w: ExpectedMove | null; expectedMove1m: ExpectedMove | null })[];
  sectors: {
    etf: string;
    slug: string;
    name: string;
    nameZh: string;
    style: string;
    change1m: number | null;
    change3m: number | null;
    relativeStrength1m: number | null;
    rsi14: number | null;
  }[];
  rules: { title: string; titleZh: string; text: string; textZh: string }[];
}

export interface BriefingChip {
  label: string;
  labelEn: string;
  value: string;
  id: string;
}

export interface Briefing {
  date: string;
  generatedAt: string;
  regime: string;
  chips: BriefingChip[];
  zh: {
    title: string;
    headline: string;
    summary: string;
    executiveSummary: string;
    observations: string[];
    catalysts: string;
    riskNote: string;
  };
  en: {
    title: string;
    headline: string;
    summary: string;
    executiveSummary: string;
    observations: string[];
    catalysts: string;
    riskNote: string;
  };
}

export interface BriefingIndexEntry {
  date: string;
  title: string;
  summary: string;
  titleEn?: string;
  summaryEn?: string;
  headline?: string;
  headlineEn?: string;
  regime?: string;
}

export interface ContentEntry {
  title: string;
  definition: string;
  formula: string;
  spec: { name: string; code: string; range: string; unit: string; source: string; updated: string };
  citation: string;
  impact: string[];
  faqs: { q: string; a: string }[];
  related: { symbol: string | null; label: string; text: string; range: string }[];
}
