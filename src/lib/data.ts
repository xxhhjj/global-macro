import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import type {
  Briefing,
  BriefingIndexEntry,
  CalendarFile,
  ContentEntry,
  IndicatorDef,
  IndicatorHistory,
  IndicatorsFile,
  QuotesFile,
  ScreenerFile,
  SectorDef,
  SectorsFile,
  StockData,
  StockHistory,
  StocksFile,
} from './types';

const ROOT = process.cwd();
const RUNTIME = path.join(ROOT, 'data');
const STATIC = path.join(ROOT, 'src', 'data');

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

const readRuntime = <T,>(rel: string, fallback: T) => readJson<T>(path.join(RUNTIME, rel), fallback);
const readStatic = <T,>(rel: string, fallback: T) => readJson<T>(path.join(STATIC, rel), fallback);

export const getIndicatorDefs = cache((): IndicatorDef[] => readStatic<IndicatorDef[]>('indicators.json', []));

export const getIndicatorContent = cache(
  (): Record<string, { zh: ContentEntry; en: ContentEntry }> =>
    readStatic<Record<string, { zh: ContentEntry; en: ContentEntry }>>('indicator-content.json', {}),
);

export const getIndicators = cache((): IndicatorsFile =>
  readRuntime<IndicatorsFile>('indicators.json', {
    lastUpdated: null,
    indicators: {},
    recessions: [],
    failures: [],
  }),
);

export const getQuotes = cache((): QuotesFile =>
  readRuntime<QuotesFile>('quotes.json', { lastUpdated: null, marquee: [], quotes: {} }),
);

export const getStocksFile = cache((): StocksFile => readRuntime<StocksFile>('stocks.json', { lastUpdated: null, stocks: {} }));

export const getStockList = cache((): StockData[] => {
  const stocks = getStocksFile().stocks;
  return Object.values(stocks).sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
});

export const getStock = cache((symbol: string): StockData | null => {
  const stocks = getStocksFile().stocks;
  return stocks[symbol] ?? stocks[symbol.toUpperCase()] ?? null;
});

export const getSectorDefs = cache((): SectorDef[] => readStatic<SectorDef[]>('sectors.json', []));

export const getSectorData = cache((): SectorsFile =>
  readRuntime<SectorsFile>('sectors.json', { lastUpdated: null, sectors: {} }),
);

export const getStockDefs = cache(
  (): { symbol: string; name: string; nameZh: string; group: string; sector: string; sectorZh: string }[] =>
    readStatic('stocks.json', []),
);

export const getNavLinks = cache(
  (): { group: string; groupZh: string; items: { label: string; labelZh: string; href: string; desc: string; descZh: string }[] }[] =>
    readStatic('nav-links.json', []),
);

export const getCalendar = cache((): CalendarFile =>
  readRuntime<CalendarFile>('calendar.json', { lastUpdated: '', from: '', to: '', events: [] }),
);

export const getScreener = cache(
  (): ScreenerFile =>
    readRuntime<ScreenerFile>('screener.json', {
      lastUpdated: '',
      regime: {
        quadrant: 'goldilocks',
        label: 'Goldilocks',
        labelZh: '金发姑娘',
        confidence: 0,
        probabilities: [],
        stanceZh: '',
        stanceEn: '',
        assetsZh: '',
        assetsEn: '',
        baseEquity: 60,
        inputs: [],
      },
      risk: { score: 50, state: 'neutral', suggestedEquity: 60, maxDrawdown: 10, rows: [], notesZh: [], notesEn: [] },
      pairs: [],
      sectors: [],
      rules: [],
    }),
);

export const getBriefingIndex = cache(
  (): { briefings: BriefingIndexEntry[] } => readRuntime('briefings/index.json', { briefings: [] }),
);

export const getBriefing = cache((date: string): Briefing | null =>
  readRuntime<Briefing | null>(`briefings/${date}.json`, null),
);

export const getLatestBriefing = cache((): Briefing | null => {
  const { briefings } = getBriefingIndex();
  if (!briefings.length) return null;
  return getBriefing(briefings[0].date);
});

export const getIndicatorHistory = cache((id: string): IndicatorHistory =>
  readRuntime<IndicatorHistory>(`history/${id}.json`, { id, updated: '', points: [] }),
);

export const getStockHistory = cache((symbol: string): StockHistory | null =>
  readRuntime<StockHistory | null>(`stock-history/${symbol}.json`, null),
);

export const getLastUpdated = cache((): string | null => getIndicators().lastUpdated);
