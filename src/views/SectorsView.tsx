import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getSectorData, getSectorDefs, getLastUpdated } from '@/lib/data';
import { fmt, fmtDateTime, fmtPct } from '@/lib/format';

const STYLE_TONE: Record<string, string> = {
  growth: 'text-emerald-300 border-emerald-500/30',
  cyclical: 'text-amber-300 border-amber-500/30',
  defensive: 'text-sky-300 border-sky-500/30',
};
const DOT: Record<string, string> = {
  growth: '#34d399',
  cyclical: '#fbbf24',
  defensive: '#38bdf8',
};

export default function SectorsView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const defs = getSectorDefs();
  const data = getSectorData().sectors;
  const rows = defs
    .map((d) => data[d.etf])
    .filter(Boolean)
    .sort((a, b) => (b.relativeStrength1m ?? -99) - (a.relativeStrength1m ?? -99));

  const xMin = -8;
  const xMax = 8;
  const yMin = 20;
  const yMax = 80;
  const px = (v: number) => Math.max(2, Math.min(98, ((v - xMin) / (xMax - xMin)) * 100));
  const py = (v: number) => Math.max(2, Math.min(98, (1 - (v - yMin) / (yMax - yMin)) * 100));

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
            <span className="h-px w-5 bg-emerald-500/60" />
            SECTORS
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50 sm:text-[30px]">{dict.sectors.title}</h1>
          <p className="mt-1 text-[12.5px] text-zinc-500">{dict.sectors.sub}</p>
        </div>
        <span className="text-[10.5px] text-zinc-500">
          {dict.common.updated} <span className="font-mono text-zinc-400">{fmtDateTime(getLastUpdated(), locale)}</span>
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="panel p-5">
          <h2 className="text-[13px] font-semibold text-zinc-100">{dict.sectors.strength}</h2>
          <p className="mt-0.5 text-[10.5px] text-zinc-500">{dict.sectors.strengthSub}</p>
          <div className="relative mt-4 h-[300px] rounded-lg border border-zinc-800/70 bg-zinc-950/40">
            <div className="absolute inset-x-0 top-1/2 h-px bg-zinc-800/70" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-800/70" />
            <span className="absolute left-2 top-2 text-[9px] uppercase tracking-wider text-zinc-600">RSI ↑</span>
            <span className="absolute bottom-1.5 right-2 text-[9px] uppercase tracking-wider text-zinc-600">RS →</span>
            {rows.map((r) => {
              const x = px(r.relativeStrength1m ?? 0);
              const y = py(r.rsi14 ?? 50);
              const def = defs.find((d) => d.etf === r.etf);
              return (
                <Link
                  key={r.etf}
                  href={href(locale, `/stocks/sectors/${r.slug}`)}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${x}%`, top: `${y}%` }}
                  title={`${r.etf}: RS ${fmt(r.relativeStrength1m, 'percentSigned')} · RSI ${fmt(r.rsi14, 'number1')}`}
                >
                  <span className="flex items-center gap-1 whitespace-nowrap rounded-md border border-zinc-700/70 bg-[#0c0d10]/90 px-1.5 py-0.5 font-mono text-[9.5px] text-zinc-300 transition-colors group-hover:border-emerald-400/50 group-hover:text-white">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: DOT[def?.style ?? 'growth'] }} />
                    {r.etf}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[9.5px] uppercase tracking-wider text-zinc-500">
                  <th className="px-3 py-2.5 font-medium">{locale === 'zh' ? '行业' : 'Sector'}</th>
                  <th className="px-3 py-2.5 text-right font-medium">1D</th>
                  <th className="px-3 py-2.5 text-right font-medium">1M</th>
                  <th className="px-3 py-2.5 text-right font-medium">3M</th>
                  <th className="px-3 py-2.5 text-right font-medium">{dict.sectors.relative}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {rows.map((r) => {
                  const def = defs.find((d) => d.etf === r.etf);
                  return (
                    <tr key={r.etf} className="text-[12px] hover:bg-zinc-800/25">
                      <td className="px-3 py-2">
                        <Link href={href(locale, `/stocks/sectors/${r.slug}`)} className="group flex items-center gap-2">
                          <span className={`rounded border px-1 py-0.5 font-mono text-[9px] ${STYLE_TONE[def?.style ?? 'growth']}`}>{r.etf}</span>
                          <span className="truncate text-zinc-200 group-hover:text-emerald-300">{locale === 'zh' ? r.nameZh : r.name}</span>
                        </Link>
                      </td>
                      <td className={`tabular px-3 py-2 text-right font-mono ${(r.change1d ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(r.change1d, 2)}</td>
                      <td className={`tabular px-3 py-2 text-right font-mono ${(r.change1m ?? 0) >= 0 ? 'text-zinc-200' : 'text-zinc-400'}`}>{fmtPct(r.change1m, 1)}</td>
                      <td className={`tabular px-3 py-2 text-right font-mono ${(r.change3m ?? 0) >= 0 ? 'text-zinc-200' : 'text-zinc-400'}`}>{fmtPct(r.change3m, 1)}</td>
                      <td className={`tabular px-3 py-2 text-right font-mono ${(r.relativeStrength1m ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {fmtPct(r.relativeStrength1m, 1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {defs.map((d) => {
          const r = data[d.etf];
          return (
            <Link key={d.slug} href={href(locale, `/stocks/sectors/${d.slug}`)} className="panel panel-hover group p-4">
              <div className="flex items-center justify-between">
                <span className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${STYLE_TONE[d.style]}`}>{d.etf}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 group-hover:text-emerald-400" />
              </div>
              <div className="mt-2 text-[13.5px] font-medium text-zinc-100">{locale === 'zh' ? d.nameZh : d.name}</div>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-500">{locale === 'zh' ? d.descZh : d.desc}</p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className={`font-mono ${(r?.change1m ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>1M {fmtPct(r?.change1m, 1)}</span>
                <span className="font-mono text-zinc-500">RSI {fmt(r?.rsi14, 'number1')}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
