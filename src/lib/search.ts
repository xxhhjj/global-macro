import { cache } from 'react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import type { SearchItem } from '@/components/Header';
import { getIndicatorDefs, getSectorDefs, getStockDefs } from './data';

export const getSearchIndex = cache((locale: Locale): SearchItem[] => {
  const dict = getDict(locale);
  const stocks: SearchItem[] = getStockDefs().map((s) => ({
    label: s.symbol,
    sub: locale === 'zh' ? s.nameZh : s.name,
    href: href(locale, `/stocks/${s.symbol}`),
    kind: 'stock',
  }));
  const sectors: SearchItem[] = getSectorDefs().map((s) => ({
    label: locale === 'zh' ? s.nameZh : s.name,
    sub: `${s.etf} · ${dict.sectors.title}`,
    href: href(locale, `/stocks/sectors/${s.slug}`),
    kind: 'sector',
  }));
  const indicators: SearchItem[] = getIndicatorDefs().map((d) => ({
    label: locale === 'zh' ? d.zh.label : d.en.label,
    sub: d.id,
    href: href(locale, `/indicator/${d.id}`),
    kind: 'indicator',
  }));
  const pages: SearchItem[] = [
    { label: dict.nav.home, sub: dict.meta.home, href: href(locale, '/'), kind: 'page' },
    { label: dict.screener.title, sub: dict.meta.screener, href: href(locale, '/screener'), kind: 'page' },
    { label: dict.stocks.title, sub: dict.meta.stocks, href: href(locale, '/stocks'), kind: 'page' },
    { label: dict.sectors.title, sub: dict.meta.sectors, href: href(locale, '/stocks/sectors'), kind: 'page' },
    { label: dict.directory.title, sub: dict.meta.directory, href: href(locale, '/nav'), kind: 'page' },
    { label: dict.calendar.title, sub: dict.meta.calendar, href: href(locale, '/calendar'), kind: 'page' },
    { label: dict.briefing.title, sub: dict.meta.briefing, href: href(locale, '/briefing'), kind: 'page' },
  ];
  return [...stocks, ...indicators, ...sectors, ...pages];
});
