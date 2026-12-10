import type { Locale } from '@/config/site';
import type { RegimeProbability } from '@/lib/types';

const ORDER = ['stagflation', 'reflation', 'recession', 'goldilocks'];
const ACCENT: Record<string, { bg: string; text: string; bar: string }> = {
  goldilocks: { bg: 'from-emerald-500/12', text: 'text-emerald-300', bar: 'bg-emerald-400' },
  reflation: { bg: 'from-amber-500/12', text: 'text-amber-300', bar: 'bg-amber-400' },
  stagflation: { bg: 'from-rose-500/10', text: 'text-rose-300', bar: 'bg-rose-400' },
  recession: { bg: 'from-sky-500/10', text: 'text-sky-300', bar: 'bg-sky-400' },
};

export default function Quadrant({
  probabilities,
  locale,
  activeKey,
}: {
  probabilities: RegimeProbability[];
  locale: Locale;
  activeKey?: string;
}) {
  const map = new Map(probabilities.map((p) => [p.key, p]));
  const top = probabilities[0]?.key ?? activeKey;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-zinc-500">
        <span>{locale === 'zh' ? '增长 ↓' : 'Growth ↓'}</span>
        <span>{locale === 'zh' ? '通胀 →' : 'Inflation →'}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ORDER.map((key) => {
          const p = map.get(key);
          if (!p) return null;
          const a = ACCENT[key];
          const isTop = key === top;
          return (
            <div
              key={key}
              className={`relative overflow-hidden rounded-xl border bg-gradient-to-br to-transparent p-3 ${
                isTop ? 'border-emerald-500/40' : 'border-zinc-800/80'
              } ${a.bg}`}
            >
              {isTop && <span className="absolute right-2 top-2 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-300">top</span>}
              <div className={`text-[11.5px] font-medium ${a.text}`}>{locale === 'zh' ? p.labelZh : p.label}</div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="tabular font-mono text-[24px] font-medium leading-none text-zinc-50">{p.prob.toFixed(1)}</span>
                <span className="text-[11px] text-zinc-500">%</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-800/80">
                <div className={`h-full rounded-full ${a.bar}`} style={{ width: `${Math.min(100, p.prob)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
