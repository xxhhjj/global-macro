import Link from 'next/link';
import { href, type Locale } from '@/config/site';
import { fmtPct } from '@/lib/format';
import type { SectorData } from '@/lib/types';

const STYLE_ACCENT: Record<string, string> = {
  growth: 'text-emerald-300',
  cyclical: 'text-amber-300',
  defensive: 'text-sky-300',
};

export default function SectorTiles({
  sectors,
  locale,
  columns = 4,
}: {
  sectors: (Pick<SectorData, 'slug' | 'etf' | 'name' | 'nameZh' | 'style' | 'change1m' | 'relativeStrength1m' | 'rsi14'> & { change1d?: number | null })[];
  locale: Locale;
  columns?: number;
}) {
  return (
    <div className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${columns >= 4 ? 'lg:grid-cols-4' : ''}`}>
      {sectors.map((s) => {
        const rs = s.relativeStrength1m ?? 0;
        const w = Math.min(50, (Math.abs(rs) / 8) * 50);
        const up = rs >= 0;
        return (
          <Link
            key={s.etf}
            href={href(locale, `/stocks/sectors/${s.slug}`)}
            className="panel panel-hover group p-3"
          >
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-medium text-zinc-200 group-hover:text-white">
                  {locale === 'zh' ? s.nameZh : s.name}
                </div>
                <div className={`mt-0.5 font-mono text-[9.5px] uppercase tracking-wider ${STYLE_ACCENT[s.style] ?? 'text-zinc-500'}`}>
                  {s.etf} · {s.style}
                </div>
              </div>
              <span className={`tabular shrink-0 font-mono text-[11px] ${(s.change1d ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {fmtPct(s.change1d, 2)}
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="tabular font-mono text-[19px] font-medium text-zinc-50">{fmtPct(s.change1m, 1)}</span>
              <span className={`tabular font-mono text-[10px] ${up ? 'text-emerald-400/90' : 'text-rose-400/90'}`}>
                {up ? '+' : ''}{rs.toFixed(1)} RS
              </span>
            </div>
            <div className="relative mt-2 h-1 rounded-full bg-zinc-800/80">
              <span className="absolute inset-y-0 left-1/2 w-px bg-zinc-600/80" />
              <span
                className={`absolute inset-y-0 rounded-full ${up ? 'bg-emerald-400/90' : 'bg-rose-400/90'}`}
                style={{ left: up ? '50%' : `${50 - w}%`, width: `${w}%` }}
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
