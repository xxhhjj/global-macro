import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getScreener } from '@/lib/data';
import { fmt, fmtDateTime, fmtPct } from '@/lib/format';
import Quadrant from '@/components/Quadrant';
import RiskRadar from '@/components/RiskRadar';

export default function ScreenerView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const s = getScreener();
  const r = s.regime;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
            <span className="h-px w-5 bg-emerald-500/60" />
            SCREENER
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50 sm:text-[30px]">{dict.screener.title}</h1>
          <p className="mt-1 text-[12.5px] text-zinc-500">{dict.screener.sub}</p>
        </div>
        <span className="text-[10.5px] text-zinc-500">
          {dict.common.updated} <span className="font-mono text-zinc-400">{fmtDateTime(s.lastUpdated, locale)}</span>
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="panel p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">{dict.screener.regime}</div>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="text-[24px] font-semibold tracking-tight text-emerald-300">{locale === 'zh' ? r.labelZh : r.label}</span>
                <span className="font-mono text-[12px] text-zinc-500">
                  {dict.screener.confidence} {fmt(r.confidence, 'percent1')}
                </span>
              </div>
              <p className="mt-1.5 max-w-md text-[11.5px] leading-relaxed text-zinc-400">{locale === 'zh' ? r.stanceZh : r.stanceEn}</p>
            </div>
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-right">
              <div className="text-[9px] uppercase tracking-wider text-emerald-400/80">{dict.screener.baseEquity}</div>
              <div className="font-mono text-[18px] font-semibold text-emerald-300">{fmt(r.baseEquity, 'number1')}%</div>
            </div>
          </div>

          <div className="mt-5">
            <Quadrant probabilities={r.probabilities} locale={locale} activeKey={r.quadrant} />
          </div>

          <div className="mt-4 rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-3">
            <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.screener.assets}</div>
            <div className="mt-1 text-[12px] text-zinc-300">{locale === 'zh' ? r.assetsZh : r.assetsEn}</div>
          </div>

          <div className="mt-5 space-y-3.5">
            <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">{dict.screener.inputs}</div>
            {r.inputs.map((inp) => (
              <div key={inp.key}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">{locale === 'zh' ? inp.labelZh : inp.label}</span>
                  <span className="font-mono text-zinc-300">{fmt(inp.value, 'number1')}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full rounded-full ${inp.value >= 60 ? 'bg-emerald-400' : inp.value >= 40 ? 'bg-amber-400' : 'bg-rose-400'}`}
                    style={{ width: `${Math.max(2, Math.min(100, inp.value))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="panel p-5">
            <h2 className="mb-4 text-[13px] font-semibold text-zinc-100">{dict.screener.riskRadar}</h2>
            <RiskRadar risk={s.risk} locale={locale} />
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800">
              <div className="bg-[#0b0c0f] px-3 py-2.5">
                <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.screener.suggested}</div>
                <div className="font-mono text-[16px] text-zinc-100">{s.risk.suggestedEquity}%</div>
              </div>
              <div className="bg-[#0b0c0f] px-3 py-2.5">
                <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{locale === 'zh' ? '预估回撤' : 'Typical drawdown'}</div>
                <div className="font-mono text-[16px] text-zinc-100">-{fmt(s.risk.maxDrawdown, 'number1')}%</div>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5">
              {(locale === 'zh' ? s.risk.notesZh : s.risk.notesEn).map((n, i) => (
                <li key={i} className="flex gap-2 text-[11px] leading-relaxed text-zinc-500">
                  <span className="mt-0.5 text-emerald-500/70">·</span>
                  {n}
                </li>
              ))}
            </ul>
          </div>

          <div className="panel p-4">
            <p className="text-[10.5px] leading-relaxed text-zinc-500">{dict.screener.note}</p>
          </div>
        </div>
      </div>

      <div className="panel mt-5 overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <h2 className="text-[13px] font-semibold text-zinc-100">{dict.screener.expectedMoves}</h2>
          <span className="text-[10px] text-zinc-500">{dict.screener.tableHint}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[9.5px] uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-2 font-medium">{locale === 'zh' ? '代码' : 'Symbol'}</th>
                <th className="px-3 py-2 text-right font-medium">{dict.stocks.price}</th>
                <th className="px-3 py-2 text-right font-medium">1D</th>
                <th className="px-3 py-2 text-right font-medium">{dict.screener.score}</th>
                <th className="px-3 py-2 text-right font-medium">RSI</th>
                <th className="px-3 py-2 text-right font-medium">β</th>
                <th className="px-3 py-2 text-right font-medium">{dict.screener.em1w}</th>
                <th className="px-4 py-2 text-right font-medium">{dict.screener.em1m}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {s.pairs.map((p) => (
                <tr key={p.symbol} className="text-[12px] hover:bg-zinc-800/25">
                  <td className="px-4 py-2.5">
                    <Link href={href(locale, `/stocks/${p.symbol}`)} className="group flex items-center gap-2">
                      <span className="font-mono font-medium text-zinc-100 group-hover:text-emerald-300">{p.symbol}</span>
                      <span className="truncate text-[11px] text-zinc-500">{locale === 'zh' ? p.nameZh : p.name}</span>
                    </Link>
                  </td>
                  <td className="tabular px-3 py-2.5 text-right font-mono text-zinc-300">${fmt(p.price, 'number2')}</td>
                  <td className={`tabular px-3 py-2.5 text-right font-mono ${(p.changePct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(p.changePct, 2)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <span className={`tabular inline-block min-w-[28px] rounded px-1 py-0.5 font-mono text-[10.5px] ${(p.score ?? 0) >= 70 ? 'bg-emerald-500/10 text-emerald-300' : (p.score ?? 0) >= 50 ? 'bg-zinc-700/40 text-zinc-300' : 'bg-rose-500/10 text-rose-300'}`}>
                      {fmt(p.score, 'number0')}
                    </span>
                  </td>
                  <td className="tabular px-3 py-2.5 text-right font-mono text-zinc-400">{fmt(p.rsi14, 'number1')}</td>
                  <td className="tabular px-3 py-2.5 text-right font-mono text-zinc-400">{fmt(p.beta, 'ratio2')}</td>
                  <td className="tabular px-3 py-2.5 text-right font-mono text-zinc-300">
                    {p.expectedMove1w ? `±${fmt(p.expectedMove1w.pct, 'percent1')}` : '—'}
                  </td>
                  <td className="tabular px-4 py-2.5 text-right font-mono text-zinc-300">
                    {p.expectedMove1m ? `±${fmt(p.expectedMove1m.pct, 'percent1')}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-5 grid gap-2.5 lg:grid-cols-3">
        {s.rules.map((rule, i) => (
          <details key={i} className="panel group p-4" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between text-[12px] font-medium text-zinc-200">
              {locale === 'zh' ? rule.titleZh : rule.title}
              <ChevronDown className="h-3.5 w-3.5 text-zinc-500 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-500">{locale === 'zh' ? rule.textZh : rule.text}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
