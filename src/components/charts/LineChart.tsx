'use client';

import { useId, useMemo, useState } from 'react';
import { fmt, fmtDateShort } from '@/lib/format';
import type { Locale } from '@/config/site';

type Range = '1M' | '3M' | '6M' | '1Y' | 'ALL';
const DAYS: Record<Range, number> = { '1M': 31, '3M': 92, '6M': 183, '1Y': 366, ALL: 100000 };

export default function LineChart({
  points,
  format = 'number2',
  height = 300,
  recessions = [],
  color = '#34d399',
  initialRange = '1Y',
  locale = 'en',
  showRanges = true,
  emptyHint,
}: {
  points: { date: string; value: number }[];
  format?: string;
  height?: number;
  recessions?: { start: string; end: string }[];
  color?: string;
  initialRange?: Range;
  locale?: Locale;
  showRanges?: boolean;
  emptyHint?: string;
}) {
  const [range, setRange] = useState<Range>(initialRange);
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/[:]/g, '');
  const W = 820;
  const padL = 50;
  const padR = 14;
  const padT = 14;
  const padB = 26;

  const clean = useMemo(() => points.filter((p) => Number.isFinite(p.value)), [points]);

  const filtered = useMemo(() => {
    if (!clean.length) return [];
    const last = new Date(`${clean[clean.length - 1].date}T00:00:00Z`).getTime();
    const cutoff = last - DAYS[range] * 86400000;
    const out = clean.filter((p) => new Date(`${p.date}T00:00:00Z`).getTime() >= cutoff);
    return out.length >= 2 ? out : clean.slice(-2);
  }, [clean, range]);

  const n = filtered.length;
  const min = n ? Math.min(...filtered.map((p) => p.value)) : 0;
  const max = n ? Math.max(...filtered.map((p) => p.value)) : 1;
  const pad = (max - min || Math.abs(max) * 0.02 || 1) * 0.08;
  const lo = min - pad;
  const hi = max + pad;
  const plotW = W - padL - padR;
  const plotH = height - padT - padB;
  const x = (i: number) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * plotH;

  const linePath = filtered.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)},${y(p.value).toFixed(2)}`).join(' ');
  const areaPath = n
    ? `${linePath} L${x(n - 1).toFixed(2)},${(padT + plotH).toFixed(2)} L${x(0).toFixed(2)},${(padT + plotH).toFixed(2)} Z`
    : '';

  const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);
  const xIdx = n > 1 ? [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1] : [0];

  const overlaps = (start: string, end: string) => end >= filtered[0]?.date && start <= filtered[n - 1]?.date;
  const shade = recessions
    .filter((r) => n && overlaps(r.start, r.end))
    .map((r, k) => {
      let a = 0;
      let b = n - 1;
      while (a < n && filtered[a].date < r.start) a++;
      b = a;
      while (b < n - 1 && filtered[b + 1].date <= r.end) b++;
      const x1 = Math.max(padL, x(a));
      const x2 = Math.min(W - padR, x(b));
      return { x1, x2, k };
    })
    .filter((s) => s.x2 > s.x1);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (n < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // viewBox uses "meet": if the rendered box is not exactly W:height, content is
    // letterboxed. Map through the real content box so the crosshair follows the cursor.
    const scale = Math.min(rect.width / W, rect.height / height);
    const offsetX = (rect.width - W * scale) / 2;
    const px = (e.clientX - rect.left - offsetX) / scale;
    const idx = Math.round(((px - padL) / plotW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, idx)));
  };

  const ranges: Range[] = ['1M', '3M', '6M', '1Y', 'ALL'];
  const label = (r: Range) => (r === 'ALL' ? (locale === 'zh' ? '全部' : 'ALL') : r);

  if (!n) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800/70 bg-zinc-900/20 py-16 text-center">
        <span className="font-mono text-lg text-zinc-600">—</span>
        <p className="mt-2 text-[12px] text-zinc-500">
          {emptyHint ?? (locale === 'zh' ? '数据源暂不可用，历史序列将在恢复后自动补全。' : 'Feed unavailable. History backfills automatically once the source recovers.')}
        </p>
      </div>
    );
  }

  const hp = hover !== null ? filtered[hover] : null;

  return (
    <div className="relative">
      {showRanges && (
        <div className="mb-2 flex items-center justify-end gap-1">
          {ranges.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRange(r);
                setHover(null);
              }}
              className={`rounded-md px-2 py-1 font-mono text-[10.5px] transition-colors ${
                range === r ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500 hover:bg-zinc-800/60 hover:text-zinc-300'
              }`}
            >
              {label(r)}
            </button>
          ))}
        </div>
      )}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${height}`}
          width="100%"
          style={{ height: 'auto' }}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          className="block touch-none"
          role="img"
        >
        <defs>
          <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {shade.map((s) => (
          <rect key={s.k} x={s.x1} y={padT} width={Math.max(1, s.x2 - s.x1)} height={plotH} fill="#f43f5e" opacity="0.07" />
        ))}

        {ticks.map((t, k) => (
          <g key={k}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#27272a" strokeWidth="1" strokeDasharray={k === 0 ? '' : '3 5'} opacity="0.7" />
            <text x={padL - 7} y={y(t) + 3.5} textAnchor="end" fill="#71717a" style={{ font: '500 9px ui-monospace, monospace' }}>
              {fmt(t, format)}
            </text>
          </g>
        ))}

        <path d={areaPath} fill={`url(#area-${uid})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />

        {xIdx.map((i, k) => (
          <text
            key={k}
            x={x(i)}
            y={height - 7}
            textAnchor={k === 0 ? 'start' : k === xIdx.length - 1 ? 'end' : 'middle'}
            fill="#71717a"
            style={{ font: '500 9px ui-monospace, monospace' }}
          >
            {fmtDateShort(filtered[i]?.date, locale)}
          </text>
        ))}

        {n > 1 && (
          <circle cx={x(n - 1)} cy={y(filtered[n - 1].value)} r="3" fill={color} stroke="#08090c" strokeWidth="1.5" />
        )}

        {hp && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + plotH} stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
            <circle cx={x(hover)} cy={y(hp.value)} r="4" fill="#08090c" stroke={color} strokeWidth="2" />
          </g>
        )}
      </svg>

        {hp && (
          <div
            className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-lg border border-zinc-700/70 bg-[#0f1013]/95 px-2.5 py-1.5 shadow-xl backdrop-blur"
            style={{ left: `${Math.min(88, Math.max(12, (x(hover!) / W) * 100))}%` }}
          >
            <div className="font-mono text-[10px] text-zinc-500">{hp.date}</div>
            <div className="tabular font-mono text-[12px] font-medium text-zinc-100">{fmt(hp.value, format)}</div>
          </div>
        )}
      </div>

      {n === 1 && (
        <p className="mt-1 text-center text-[10.5px] text-zinc-600">
          {locale === 'zh' ? '历史序列将逐日累积。' : 'History accumulates daily.'}
        </p>
      )}
    </div>
  );
}
