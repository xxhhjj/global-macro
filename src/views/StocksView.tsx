import { getDict } from '@/i18n/dictionary';
import type { Locale } from '@/config/site';
import { getStocksFile, getLastUpdated } from '@/lib/data';
import { fmtPct, fmtDateTime } from '@/lib/format';
import StocksExplorer from '@/components/StocksExplorer';

export default function StocksView({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const stocks = Object.values(getStocksFile().stocks);
  const up = stocks.filter((s) => s.changePct > 0).length;
  const down = stocks.filter((s) => s.changePct < 0).length;
  const avg = stocks.length ? stocks.reduce((a, s) => a + s.changePct, 0) / stocks.length : 0;
  const best = [...stocks].sort((a, b) => b.changePct - a.changePct)[0];
  const worst = [...stocks].sort((a, b) => a.changePct - b.changePct)[0];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
            <span className="h-px w-5 bg-emerald-500/60" />
            EQUITIES
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50 sm:text-[30px]">{dict.stocks.title}</h1>
          <p className="mt-1 text-[12.5px] text-zinc-500">{dict.stocks.sub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 py-1.5">
            <span className="text-zinc-500">{dict.stocks.breadth}</span>{' '}
            <span className="ml-1 font-mono text-emerald-400">{up}</span>
            <span className="text-zinc-600"> / </span>
            <span className="font-mono text-rose-400">{down}</span>
          </span>
          <span className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 py-1.5">
            <span className="text-zinc-500">{locale === 'zh' ? '均值' : 'Avg'}</span>{' '}
            <span className={`ml-1 font-mono ${avg >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(avg, 2)}</span>
          </span>
          <span className="hidden rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 py-1.5 sm:inline">
            <span className="text-zinc-500">{locale === 'zh' ? '更新' : 'Updated'}</span>{' '}
            <span className="ml-1 font-mono text-zinc-300">{fmtDateTime(getLastUpdated(), locale)}</span>
          </span>
        </div>
      </div>

      {best && worst && (
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          <div className="panel flex items-center justify-between px-4 py-3">
            <span className="text-[11px] uppercase tracking-wider text-zinc-500">{dict.stocks.leaders}</span>
            <span className="text-[12.5px] text-zinc-200">
              <b className="font-mono">{best.symbol}</b> <span className="text-zinc-500">{locale === 'zh' ? best.nameZh : best.name}</span>{' '}
              <span className="ml-1 font-mono text-emerald-400">{fmtPct(best.changePct, 2)}</span>
            </span>
          </div>
          <div className="panel flex items-center justify-between px-4 py-3">
            <span className="text-[11px] uppercase tracking-wider text-zinc-500">{dict.stocks.laggards}</span>
            <span className="text-[12.5px] text-zinc-200">
              <b className="font-mono">{worst.symbol}</b> <span className="text-zinc-500">{locale === 'zh' ? worst.nameZh : worst.name}</span>{' '}
              <span className="ml-1 font-mono text-rose-400">{fmtPct(worst.changePct, 2)}</span>
            </span>
          </div>
        </div>
      )}

      <StocksExplorer stocks={stocks} locale={locale} />
    </div>
  );
}
