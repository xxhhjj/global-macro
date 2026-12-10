import { site } from '@/config/site';
import { getIndicatorDefs, getIndicators, getLastUpdated, getScreener } from '@/lib/data';
import { fmt } from '@/lib/format';

export const dynamic = 'force-static';

export function GET() {
  const defs = getIndicatorDefs();
  const values = getIndicators().indicators;
  const s = getScreener();
  const base = site.url.replace(/\/$/, '');

  const lines: string[] = [];
  lines.push(`# ${site.name} (${site.nameZh})`);
  lines.push('');
  lines.push(`> ${site.description}`);
  lines.push('');
  lines.push(`Last data update: ${getLastUpdated() ?? 'n/a'}`);
  lines.push('');
  lines.push('## Pages');
  lines.push(`- [Dashboard](${base}/): core indicators, macro regime and sector rotation`);
  lines.push(`- [Regime Screener](${base}/screener): growth/inflation quadrant probabilities and risk radar`);
  lines.push(`- [Stocks](${base}/stocks): 46 heavyweight stocks, heatmap and screener`);
  lines.push(`- [Sectors](${base}/stocks/sectors): 11 GICS sector rotation`);
  lines.push(`- [Calendar](${base}/calendar): FOMC, opex, rebalancing and earnings`);
  lines.push(`- [Briefings](${base}/briefing): auto-written daily macro briefings`);
  lines.push(`- [Directory](${base}/nav): all indicators plus official data sources`);
  lines.push('');
  lines.push('## Current readings');
  lines.push(`- Regime: ${s.regime.label} (confidence ${s.regime.confidence}%)`);
  lines.push(`- Risk score: ${s.risk.score}/100, suggested equity ${s.risk.suggestedEquity}%`);
  for (const d of defs.slice(0, 40)) {
    const v = values[d.id];
    if (v?.value === null || v?.value === undefined) continue;
    lines.push(`- ${d.en.label}: ${fmt(v.value, d.format)} (${d.en.subtext})`);
  }
  lines.push('');
  lines.push('## Notes');
  lines.push('- All figures are computed from public sources: FRED, US Treasury, CBOE, CNN, Atlanta Fed, Nasdaq and exchange quotes.');
  lines.push('- Research and education only; not investment advice.');

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
