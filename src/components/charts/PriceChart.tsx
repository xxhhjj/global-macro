'use client';

import { useId, useMemo, useState } from 'react';
import { fmtDateShort, fmtNum, fmtVolume } from '@/lib/format';
import type { Locale } from '@/config/site';

type Range = '1M' | '3M' | '6M' | 'ALL';
const DAYS: Record<Range, number> = { '1M': 31, '3M': 92, '6M': 183, ALL: 100000 };

export default function PriceChart({
  points,
  locale = 'en',
  height = 340,
  currency = '$',
}: {
  points: { date: string; close: number; volume: number | null }[];
  locale?: Locale;
  height?: number;
  currency?: string;
}) {
  const [range, setRange] = useState<Range>('6M');
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/[:]/g, '');
  const W = 820;
  const padL = 52;
  const padR = 14;
  const padT = 14;
  const volH = 46;
  const padB = 26;
  const plotH = height - padT - padB - volH - 10;
  const volTop = padT + plotH + 10;

  const clean = useMemo(() => points.filter((p) => Number.isFinite(p.close)), [points]);
  const data = useMemo(() => {
    if (!clean.length) return [];
    const last = new Date(`${clean[clean.length - 1].date}T00:00:00Z`).getTime();
    const cutoff = last - DAYS[range] * 86400000;
    const out = clean.filter((p) => new Date(`${p.date}T00:00:00Z`).getTime() >= cutoff);
    return out.length >= 2 ? out : clean.slice(-2);
  }, [clean, range]);

  const n = data.length;
  const min = n ? Math.min(...data.map((p) => p.close)) : 0;
  const max = n ? Math.max(...data.map((p) => p.close)) : 1;
  const pad = (max - min || max * 0.02) * 0.08;
  const lo = min - pad;
  const hi = max + pad;
  const maxVol = n ? Math.max(...data.map((p) => p.volume ?? 0)) || 1 : 1;
  const plotW = W - padL - padR;
  const x = (i: number) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * plotH;

  const path = data.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)},${y(p.close).toFixed(2)}`).join(' ');
  const area = n ? `${path} L${x(n - 1)},${padT + plotH} L${x(0)},${padT + plotH} Z` : '';
  const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);
  const xIdx = n > 1 ? [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1] : [0];
  const barW = n > 1 ? Math.max(1, (plotW / n) * 0.62) : 2;

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (n < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Map through the rendered content box (viewBox "meet" can letterbox when the
    // SVG box does not share the viewBox aspect ratio).
    const scale = Math.min(rect.width / W, rect.height / height);
    const offsetX = (rect.width - W * scale) / 2;
    const px = (e.clientX - rect.left - offsetX) / scale;
    const idx = Math.round(((px - padL) / plotW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, idx)));
  };

  if (!n) {
    return (
      <div className="grid h-48 place-items-center rounded-xl border border-zinc-800/70 text-[12px] text-zinc-500">
        {locale === 'zh' ? '暂无价格序列' : 'No price history'}
      </div>
    );
  }

  const hp = hover !== null ? data[hover] : null;
  const prevClose = hover !== null && hover > 0 ? data[hover - 1].close : null;
  const ranges: Range[] = ['1M', '3M', '6M', 'ALL'];

  return (
    <div className="relative">
      <div className="mb-2 flex items-center justify-end gap-1">
        {ranges.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRange(r);
              setHover(null);
            }}
            className={`rounded-md px-2 py-1 font-mono text-[10.5px] ${
              range === r ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500 hover:bg-zinc-800/60 hover:text-zinc-300'
            }`}
          >
            {r === 'ALL' ? (locale === 'zh' ? '全部' : 'ALL') : r}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ height: 'auto' }} onMouseMove={onMove} onMouseLeave={() => setHover(null)} className="block touch-none" role="img">
        <defs>
          <linearGradient id={`parea-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t, k) => (
          <g key={k}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#27272a" strokeDasharray={k === 0 ? '' : '3 5'} strokeWidth="1" opacity="0.7" />
            <text x={padL - 7} y={y(t) + 3.5} textAnchor="end" fill="#71717a" style={{ font: '500 9px ui-monospace, monospace' }}>
              {currency}{fmtNum(t, 0)}
            </text>
          </g>
        ))}

        <path d={area} fill={`url(#parea-${uid})`} />
        <path d={path} fill="none" stroke="#34d399" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />

        {data.map((p, i) => {
          const prev = i > 0 ? data[i - 1].close : p.close;
          const up = p.close >= prev;
          const h = ((p.volume ?? 0) / maxVol) * volH;
          return (
            <rect
              key={p.date}
              x={x(i) - barW / 2}
              y={volTop + (volH - h)}
              width={barW}
              height={Math.max(0.5, h)}
              fill={up ? '#34d399' : '#fb7185'}
              opacity={hover === i ? 0.9 : 0.35}
            />
          );
        })}

        {xIdx.map((i, k) => (
          <text
            key={k}
            x={x(i)}
            y={height - 7}
            textAnchor={k === 0 ? 'start' : k === xIdx.length - 1 ? 'end' : 'middle'}
            fill="#71717a"
            style={{ font: '500 9px ui-monospace, monospace' }}
          >
            {fmtDateShort(data[i]?.date, locale)}
          </text>
        ))}

        <circle cx={x(n - 1)} cy={y(data[n - 1].close)} r="3" fill="#34d399" stroke="#08090c" strokeWidth="1.5" />

        {hp && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={volTop + volH} stroke="#a1a1aa" strokeDasharray="3 3" strokeWidth="1" opacity="0.55" />
            <circle cx={x(hover)} cy={y(hp.close)} r="4" fill="#08090c" stroke="#34d399" strokeWidth="2" />
          </g>
        )}
      </svg>

      {hp && (
        <div
          className="pointer-events-none absolute top-8 z-10 -translate-x-1/2 rounded-lg border border-zinc-700/70 bg-[#0f1013]/95 px-2.5 py-1.5 shadow-xl backdrop-blur"
          style={{ left: `${Math.min(88, Math.max(12, (x(hover!) / W) * 100))}%` }}
        >
          <div className="font-mono text-[10px] text-zinc-500">{hp.date}</div>
          <div className="tabular font-mono text-[12px] font-medium text-zinc-100">{currency}{fmtNum(hp.close, 2)}</div>
          {prevClose !== null && (
            <div className={`tabular font-mono text-[10px] ${hp.close >= prevClose ? 'text-emerald-400' : 'text-rose-400'}`}>
              {hp.close >= prevClose ? '+' : ''}
              {(((hp.close / prevClose - 1) * 100) || 0).toFixed(2)}%
            </div>
          )}
          <div className="font-mono text-[10px] text-zinc-500">VOL {fmtVolume(hp.volume)}</div>
        </div>
      )}
    </div>
  );
}
