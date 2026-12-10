import type { MarqueeItem } from '@/lib/types';
import type { Locale } from '@/config/site';
import { fmt, fmtPct } from '@/lib/format';
import { TrendingDown, TrendingUp } from 'lucide-react';

export default function TickerMarquee({ items, locale }: { items: MarqueeItem[]; locale: Locale }) {
  if (!items.length) return null;
  const row = (copy: number) => (
    <div className="flex shrink-0 items-stretch" aria-hidden={copy === 1}>
      {items.map((m) => {
        const up = (m.changePct ?? 0) >= 0;
        return (
          <div key={`${copy}-${m.id}`} className="flex items-center gap-2.5 border-r border-zinc-800/60 px-5 py-2.5">
            <span className="whitespace-nowrap text-[10.5px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              {locale === 'zh' ? m.labelZh : m.label}
            </span>
            <span className="tabular whitespace-nowrap font-mono text-[12.5px] font-medium text-zinc-100">
              {fmt(m.price, m.format)}
            </span>
            <span className={`tabular flex items-center gap-0.5 whitespace-nowrap font-mono text-[11px] ${up ? 'text-emerald-400' : 'text-rose-400'}`}>
              {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {fmtPct(m.changePct, 2)}
            </span>
          </div>
        );
      })}
    </div>
  );
  return (
    <div className="relative overflow-hidden border-b border-zinc-800/60 bg-[#0a0b0e]/90">
      <div className="marquee-track">
        {row(0)}
        {row(1)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0a0b0e] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#0a0b0e] to-transparent" />
    </div>
  );
}
