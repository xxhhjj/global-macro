import { site } from '@/config/site';
import { getBriefing, getBriefingIndex } from '@/lib/data';

export const dynamic = 'force-static';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function GET() {
  const base = site.url.replace(/\/$/, '');
  const items = getBriefingIndex().briefings.slice(0, 30).map((e) => {
    const b = getBriefing(e.date);
    const link = `${base}/briefing/${e.date}/`;
    const pub = b?.generatedAt ?? `${e.date}T22:30:00Z`;
    return `<item>
  <title>${escape(e.titleEn ?? e.title)}</title>
  <link>${link}</link>
  <guid isPermaLink="true">${link}</guid>
  <pubDate>${new Date(pub).toUTCString()}</pubDate>
  <description>${escape(e.summaryEn ?? e.summary)}</description>
</item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${escape(site.name)} — Daily Macro Briefings</title>
  <link>${base}/briefing/</link>
  <description>${escape(site.description)}</description>
  <language>en</language>
  ${items.join('\n  ')}
</channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
