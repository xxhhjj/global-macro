import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getSectorDefs, getSectorData, getStockDefs, getStockList } from '@/lib/data';
import { fmt, fmtDateTime, fmtPct } from '@/lib/format';
import { trendLabel } from '@/lib/status';

const STYLE_TONE: Record<string, string> = {
  growth: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/[0.06]',
  cyclical: 'text-amber-300 border-amber-500/30 bg-amber-500/[0.06]',
  defensive: 'text-sky-300 border-sky-500/30 bg-sky-500/[0.06]',
};

export default function SectorDetailView({ locale, slug }: { locale: Locale; slug: string }) {
  const dict = getDict(locale);
  const def = getSectorDefs().find((s) => s.slug === slug);
  if (!def) notFound();
  const data = getSectorData().sectors[def.etf];
  if (!data) notFound();

  const sectorStocks = getStockDefs()
    .filter((s) => s.sector === def.name)
    .map((s) => getStockList().find((x) => x.symbol === s.symbol))
    .filter(Boolean)
    .sort((a, b) => (b!.changePct ?? 0) - (a!.changePct ?? 0));

  const metrics: { label: string; value: number | null | undefined; tone?: boolean }[] = [
    { label: '1D', value: data.change1d, tone: true },
    { label: '1W', value: data.change1w, tone: true },
    { label: '1M', value: data.change1m, tone: true },
    { label: '3M', value: data.change3m, tone: true },
    { label: 'YTD', value: data.changeYtd, tone: true },
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 lg:px-6">
      <nav className="mb-4 flex items-center gap-1.5 text-[11px] text-zinc-500">
        <Link href={href(locale, '/')} className="hover:text-zinc-300">{dict.nav.home}</Link>
        <span>/</span>
        <Link href={href(locale, '/stocks/sectors')} className="hover:text-zinc-300">{dict.sectors.title}</Link>
        <span>/</span>
        <span className="text-zinc-300">{locale === 'zh' ? def.nameZh : def.name}</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${STYLE_TONE[def.style]}`}>{def.etf}</span>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">{def.style}</span>
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight text-zinc-50 sm:text-[32px]">{locale === 'zh' ? def.nameZh : def.name}</h1>
          <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-zinc-500">{locale === 'zh' ? def.descZh : def.desc}</p>
        </div>
        <div className="text-right">
          <div className="tabular font-mono text-[32px] font-semibold leading-none text-zinc-50">{fmt(data.price, 'number2')}</div>
          <div className={`tabular mt-1.5 font-mono text-[13px] ${(data.change1d ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {fmtPct(data.change1d, 2)} <span className="text-[10.5px] text-zinc-500">{dict.common.today}</span>
          </div>
          <div className="mt-1 text-[10px] text-zinc-500">
            {dict.common.updated} <span className="font-mono">{fmtDateTime(data.asOf, locale)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <div className="panel grid grid-cols-2 gap-px overflow-hidden bg-zinc-800/60 sm:grid-cols-5">
            {metrics.map((m) => (
              <div key={m.label} className="bg-[#0b0c0f] px-4 py-3.5">
                <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{m.label}</div>
                <div className={`tabular mt-1 font-mono text-[16px] ${m.tone ? ((m.value ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400') : 'text-zinc-200'}`}>
                  {fmtPct(m.value, 1)}
                </div>
              </div>
            ))}
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-zinc-100">{dict.sectors.relative}</h2>
              <div className="flex gap-4 text-[11px]">
                <span className="text-zinc-500">
                  RS 1M <span className={`tabular ml-1 font-mono ${(data.relativeStrength1m ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(data.relativeStrength1m, 1)}</span>
                </span>
                <span className="text-zinc-500">
                  RSI 14 <span className="tabular ml-1 font-mono text-zinc-200">{fmt(data.rsi14, 'number1')}</span>
                </span>
              </div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-zinc-500 to-emerald-400"
                style={{ width: `${Math.max(3, Math.min(100, data.rsi14 ?? 50))}%` }}
              />
            </div>
            <p className="mt-2 text-[10.5px] text-zinc-500">
              {locale === 'zh'
                ? '相对强度为近 1 个月相对标普 500 的超额收益；RSI 高于 70 为超买，低于 30 为超卖。'
                : 'Relative strength is 1-month excess return vs the S&P 500; RSI above 70 is overbought, below 30 oversold.'}
            </p>
          </div>

          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <h2 className="text-[13px] font-semibold text-zinc-100">{dict.sectors.constituents}</h2>
              <span className="font-mono text-[10.5px] text-zinc-500">{sectorStocks.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[9.5px] uppercase tracking-wider text-zinc-500">
                    <th className="px-4 py-2 font-medium">{locale === 'zh' ? '代码' : 'Symbol'}</th>
                    <th className="px-3 py-2 text-right font-medium">{dict.stocks.price}</th>
                    <th className="px-3 py-2 text-right font-medium">1D</th>
                    <th className="px-4 py-2 text-right font-medium">{dict.stocks.trend}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {sectorStocks.map((s) => (
                    <tr key={s!.symbol} className="text-[12px] hover:bg-zinc-800/25">
                      <td className="px-4 py-2.5">
                        <Link href={href(locale, `/stocks/${s!.symbol}`)} className="group flex items-center gap-2">
                          <span className="font-mono font-medium text-zinc-100 group-hover:text-emerald-300">{s!.symbol}</span>
                          <span className="truncate text-[11px] text-zinc-500">{locale === 'zh' ? s!.nameZh : s!.name}</span>
                        </Link>
                      </td>
                      <td className="tabular px-3 py-2.5 text-right font-mono text-zinc-300">${fmt(s!.price, 'number2')}</td>
                      <td className={`tabular px-3 py-2.5 text-right font-mono ${(s!.changePct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(s!.changePct, 2)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={`text-[10px] ${s!.trend === 'uptrend' ? 'text-emerald-400' : s!.trend === 'downtrend' ? 'text-rose-400' : 'text-amber-400'}`}>{trendLabel(s!.trend, locale)}</span>
                      </td>
                    </tr>
                  ))}
                  {!sectorStocks.length && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-[11.5px] text-zinc-500">
                        {dict.stocks.noMatch}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="panel p-4">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{dict.common.specs}</h3>
            <dl className="space-y-2.5 text-[11.5px]">
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">ETF</dt><dd className="font-mono text-zinc-200">{def.etf}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">{locale === 'zh' ? '属性' : 'Style'}</dt><dd className="capitalize text-zinc-200">{def.style}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">RS 1M</dt><dd className={`font-mono ${(data.relativeStrength1m ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(data.relativeStrength1m, 1)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">RSI 14</dt><dd className="font-mono text-zinc-200">{fmt(data.rsi14, 'number1')}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">YTD</dt><dd className={`font-mono ${(data.changeYtd ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(data.changeYtd, 1)}</dd></div>
            </dl>
          </div>

          <div className="panel p-4">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{dict.sectors.title}</h3>
            <div className="space-y-1">
              {getSectorDefs().map((s) => (
                <Link
                  key={s.slug}
                  href={href(locale, `/stocks/sectors/${s.slug}`)}
                  className={`flex items-center justify-between rounded-md px-2 py-1.5 text-[11.5px] ${s.slug === def.slug ? 'bg-emerald-500/[0.08] text-emerald-300' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}`}
                >
                  <span>{locale === 'zh' ? s.nameZh : s.name}</span>
                  <span className="font-mono text-[10px] text-zinc-500">{s.etf}</span>
                </Link>
              ))}
            </div>
          </div>

          <Link href={href(locale, '/stocks/sectors')} className="flex items-center gap-1.5 px-1 text-[11px] text-zinc-500 hover:text-zinc-300">
            <ArrowLeft className="h-3 w-3" /> {dict.sectors.title}
            <ArrowUpRight className="ml-auto h-3 w-3" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
