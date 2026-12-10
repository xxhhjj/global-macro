import type { MetadataRoute } from 'next';
import { site } from '@/config/site';
import { getIndicatorDefs, getSectorDefs, getStockDefs, getBriefingIndex } from '@/lib/data';

const base = site.url.replace(/\/$/, '');

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = ['/', '/screener', '/stocks', '/stocks/sectors', '/nav', '/calendar', '/briefing'];
  const dynamicPaths = [
    ...getIndicatorDefs().map((d) => `/indicator/${d.id}`),
    ...getStockDefs().map((s) => `/stocks/${s.symbol}`),
    ...getSectorDefs().map((s) => `/stocks/sectors/${s.slug}`),
    ...getBriefingIndex().briefings.map((b) => `/briefing/${b.date}`),
  ];
  const all = [...staticPaths, ...dynamicPaths];
  const lastModified = new Date();

  return all.flatMap((p) => {
    const en = `${base}${p === '/' ? '/' : p}`;
    const zh = `${base}${p === '/' ? '/zh/' : `/zh${p}`}`;
    return [
      {
        url: en,
        lastModified,
        changeFrequency: p === '/' ? ('daily' as const) : ('weekly' as const),
        priority: p === '/' ? 1 : 0.7,
        alternates: { languages: { zh: zh } },
      },
      {
        url: zh,
        lastModified,
        changeFrequency: p === '/' ? ('daily' as const) : ('weekly' as const),
        priority: p === '/' ? 1 : 0.7,
        alternates: { languages: { en: en } },
      },
    ];
  });
}
