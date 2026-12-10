'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, LayoutGrid, Table2 } from 'lucide-react';
import type { StockData } from '@/lib/types';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { fmt, fmtCap, fmtNum, fmtPct } from '@/lib/format';
import { trendLabel } from '@/lib/status';

const GROUP_ORDER = ['mega', 'ai', 'software', 'etf', 'finance', 'health', 'consumer', 'industrial', 'china'];

export default function StocksExplorer({ stocks, locale }: { stocks: StockData[]; locale: Locale }) {
  const dict = getDict(locale);
  const [group, setGroup] = useState<string>('all');
  const [sort, setSort] = useState<'cap' | 'score' | 'change'>('cap');
  const [view, setView] = useState<'heat' | 'table'>('heat');

  const groups = useMemo(() => {
    const present = new Set(stocks.map((s) => s.group));
    return GROUP_ORDER.filter((g) => present.has(g));
  }, [stocks]);

  const filtered = useMemo(() => {
    const list = group === 'all' ? stocks : stocks.filter((s) => s.group === group);
    return [...list].sort((a, b) => {
      if (sort === 'score') return b.score - a.score;
      if (sort === 'change') return b.changePct - a.changePct;
      return (b.marketCap ?? 0) - (a.marketCap ?? 0);
    });
  }, [stocks, group, sort]);

  const heat = useMemo(
    () => [...(group === 'all' ? stocks : stocks.filter((s) => s.group === group))].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0)),
    [stocks, group],
  );

  const up = stocks.filter((s) => s.changePct > 0).length;
  const down = stocks.filter((s) => s.changePct < 0).length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="no-scrollbar -mx-1 flex max-w-full items-center gap-1 overflow-x-auto px-1">
          <button
            onClick={() => setGroup('all')}
            className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
              group === 'all' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {dict.stocks.allGroups}
          </button>
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setGroup(g)}
              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
                group === g ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {dict.stocks.groups[g as keyof typeof dict.stocks.groups] ?? g}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[10.5px] text-zinc-500 sm:inline">
            {locale === 'zh' ? '上涨' : 'Up'} <span className="text-emerald-400">{up}</span> · {locale === 'zh' ? '下跌' : 'Down'}{' '}
            <span className="text-rose-400">{down}</span>
          </span>
          <div className="flex items-center rounded-lg border border-zinc-800 p-0.5">
            <button onClick={() => setView('heat')} className={`grid h-7 w-7 place-items-center rounded-md ${view === 'heat' ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500'}`} aria-label="Heatmap">
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setView('table')} className={`grid h-7 w-7 place-items-center rounded-md ${view === 'table' ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500'}`} aria-label="Table">
              <Table2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center rounded-lg border border-zinc-800 p-0.5">
            {(['cap', 'score', 'change'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setSort(k)}
                className={`rounded-md px-2 py-1 text-[10.5px] ${sort === k ? 'bg-zinc-700/70 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                {k === 'cap' ? dict.stocks.sortCap : k === 'score' ? dict.stocks.sortScore : dict.stocks.sortChange}
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === 'heat' ? (
        <>
          <div className="mb-2 flex items-center gap-4 text-[10px] text-zinc-500">
            <span>{dict.stocks.byCap}</span>
            <span>{dict.stocks.color}</span>
          </div>
          <div className="grid auto-rows-[84px] grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
            {heat.map((s) => {
              const c = s.changePct ?? 0;
              const t = Math.min(1, Math.abs(c) / 4);
              const bg =
                c >= 0
                  ? `rgba(16,185,129,${0.06 + t * 0.3})`
                  : `rgba(244,63,94,${0.06 + t * 0.3})`;
              const span =
                (s.marketCap ?? 0) >= 1.8e12
                  ? 'sm:col-span-2 sm:row-span-2'
                  : (s.marketCap ?? 0) >= 5e11
                    ? 'sm:col-span-2'
                    : '';
              return (
                <Link
                  key={s.symbol}
                  href={href(locale, `/stocks/${s.symbol}`)}
                  style={{ backgroundColor: bg }}
                  className={`group relative flex flex-col justify-between rounded-lg border border-white/[0.06] p-2 transition-colors hover:border-emerald-400/40 ${span}`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-mono text-[11px] font-semibold tracking-wide text-zinc-100">{s.symbol}</span>
                    <span className="tabular font-mono text-[11px] font-medium text-zinc-100/90">{fmtPct(c, 2)}</span>
                  </div>
                  <div>
                    <div className="truncate text-[10px] text-zinc-400/90">{locale === 'zh' ? s.nameZh : s.name}</div>
                    <div className="tabular mt-0.5 flex items-center justify-between font-mono text-[10.5px] text-zinc-300/80">
                      <span>${fmtNum(s.price, 2)}</span>
                      <span className="text-[9px] text-zinc-500">RSI {fmtNum(s.rsi14, 0)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800/80">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[10px] uppercase tracking-wider text-zinc-500">
                <th className="px-3 py-2.5 font-medium">{dict.stocks.symbol}</th>
                <th className="px-3 py-2.5 font-medium">{dict.stocks.name}</th>
                <th className="px-3 py-2.5 text-right font-medium">{dict.stocks.price}</th>
                <th className="px-3 py-2.5 text-right font-medium">{dict.stocks.change}</th>
                <th className="px-3 py-2.5 text-right font-medium">{dict.stocks.score}</th>
                <th className="px-3 py-2.5 text-right font-medium">{dict.stocks.rsi}</th>
                <th className="px-3 py-2.5 font-medium">{dict.stocks.trend}</th>
                <th className="px-3 py-2.5 text-right font-medium">{dict.stocks.em1w}</th>
                <th className="px-3 py-2.5 text-right font-medium">{dict.stocks.marketCap}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((s) => {
                const c = s.changePct ?? 0;
                return (
                  <tr key={s.symbol} className="text-[12px] hover:bg-zinc-800/30">
                    <td className="px-3 py-2">
                      <Link href={href(locale, `/stocks/${s.symbol}`)} className="font-mono font-semibold text-zinc-100 hover:text-emerald-300">
                        {s.symbol}
                      </Link>
                    </td>
                    <td className="max-w-[160px] truncate px-3 py-2 text-zinc-400">{locale === 'zh' ? s.nameZh : s.name}</td>
                    <td className="tabular px-3 py-2 text-right font-mono text-zinc-200">${fmtNum(s.price, 2)}</td>
                    <td className={`tabular px-3 py-2 text-right font-mono ${c >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      <span className="inline-flex items-center gap-0.5">
                        {c >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                        {fmtPct(c, 2, false)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="hidden h-1 w-10 overflow-hidden rounded-full bg-zinc-800 sm:block">
                          <span
                            className={`block h-full ${s.score >= 60 ? 'bg-emerald-400' : s.score >= 40 ? 'bg-amber-400' : 'bg-rose-400'}`}
                            style={{ width: `${s.score}%` }}
                          />
                        </span>
                        <span className="tabular font-mono text-[11px] text-zinc-300">{s.score}</span>
                      </span>
                    </td>
                    <td className="tabular px-3 py-2 text-right font-mono text-[11px] text-zinc-400">{fmtNum(s.rsi14, 0)}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[9.5px] ${
                          s.trend === 'uptrend'
                            ? 'border-emerald-500/30 text-emerald-300'
                            : s.trend === 'pullback'
                              ? 'border-amber-500/30 text-amber-300'
                              : 'border-rose-500/30 text-rose-300'
                        }`}
                      >
                        {trendLabel(s.trend, locale)}
                      </span>
                    </td>
                    <td className="tabular px-3 py-2 text-right font-mono text-[11px] text-zinc-400">
                      {s.expectedMove1w ? `±${fmtNum(s.expectedMove1w.pct, 1)}%` : '—'}
                    </td>
                    <td className="tabular px-3 py-2 text-right font-mono text-[11px] text-zinc-400">{fmtCap(s.marketCap)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-[10px] text-zinc-600">
        {locale === 'zh'
          ? '评分为 0–100 的技术面综合分：趋势、均线位置与 RSI 加权。仅供研究。'
          : 'Scores are 0–100 technical composites weighting trend, moving-average structure and RSI. Research only.'}
      </p>
    </div>
  );
}
