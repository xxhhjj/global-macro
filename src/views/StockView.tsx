import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getSectorDefs, getStock, getStockDefs, getStockHistory, getStocksFile } from '@/lib/data';
import { fmt, fmtCap, fmtDate, fmtNum, fmtPct, fmtVolume } from '@/lib/format';
import { trendLabel } from '@/lib/status';
import Gauge from '@/components/Gauge';
import PriceChart from '@/components/charts/PriceChart';

export function stockMeta(locale: Locale, symbol: string) {
  const s = getStock(symbol);
  if (!s) return null;
  return {
    name: locale === 'zh' ? s.nameZh : s.name,
    description:
      locale === 'zh'
        ? `${s.nameZh}（${s.symbol}）实时行情、技术面与预期波动。价格 $${fmtNum(s.price, 2)}，技术评分 ${s.score}/100。`
        : `${s.name} (${s.symbol}) live quote, technicals and expected moves. Price $${fmtNum(s.price, 2)}, technical score ${s.score}/100.`,
  };
}

const trendTone = {
  uptrend: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  pullback: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  downtrend: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

export default function StockView({ locale, symbol }: { locale: Locale; symbol: string }) {
  const dict = getDict(locale);
  const s = getStock(symbol);
  if (!s) notFound();
  const history = getStockHistory(s.symbol);
  const defs = getStockDefs();
  const peers = defs
    .filter((d) => d.group === s.group && d.symbol !== s.symbol)
    .map((d) => getStocksFile().stocks[d.symbol])
    .filter(Boolean)
    .slice(0, 5);
  const sector = getSectorDefs().find((x) => x.name === s.sector || x.nameZh === s.sectorZh);
  const up = s.changePct >= 0;

  const maRows = [
    { label: dict.stock.ma20, v: s.ma20 },
    { label: dict.stock.ma50, v: s.ma50 },
    { label: dict.stock.ma200, v: s.ma200 },
  ];
  const returns = [
    { label: '1D', v: s.return1d },
    { label: '1W', v: s.return1w },
    { label: '1M', v: s.return1m },
    { label: '3M', v: s.return3m },
    { label: 'YTD', v: s.returnYtd },
  ];
  const yearPos = Math.max(0, Math.min(100, ((s.price - s.yearLow) / (s.yearHigh - s.yearLow)) * 100));

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 lg:px-6 lg:py-8">
      <nav className="mb-4 flex items-center gap-1.5 text-[11px] text-zinc-500">
        <Link href={href(locale, '/')} className="hover:text-emerald-300">{dict.nav.home}</Link>
        <span>/</span>
        <Link href={href(locale, '/stocks')} className="hover:text-emerald-300">{dict.nav.stocks}</Link>
        <span>/</span>
        <span className="text-zinc-300">{s.symbol}</span>
      </nav>

      <div className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[24px] font-semibold tracking-tight text-zinc-50">{locale === 'zh' ? s.nameZh : s.name}</h1>
              <span className="rounded-md border border-zinc-700 bg-zinc-800/60 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">{s.symbol}</span>
              <span className={`rounded border px-1.5 py-0.5 text-[10px] ${trendTone[s.trend]}`}>{trendLabel(s.trend, locale)}</span>
            </div>
            <p className="mt-1 text-[11.5px] text-zinc-500">
              {locale === 'zh' ? s.sectorZh : s.sector}
              {sector && (
                <>
                  {' · '}
                  <Link href={href(locale, `/stocks/sectors/${sector.slug}`)} className="text-emerald-400/80 hover:text-emerald-300">
                    {dict.stock.viewSector}
                  </Link>
                </>
              )}
              {' · '}
              {dict.common.asOf} {fmtDate(s.asOf, locale)}
            </p>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="tabular font-mono text-[34px] font-medium leading-none tracking-tight text-zinc-50">${fmtNum(s.price, 2)}</span>
              <span className={`tabular font-mono text-[13px] ${up ? 'text-emerald-400' : 'text-rose-400'}`}>
                {up ? '+' : ''}{fmtNum(s.change, 2)} ({fmtPct(s.changePct, 2)})
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.stocks.marketCap}</div>
              <div className="mt-0.5 font-mono text-[12.5px] text-zinc-100">{fmtCap(s.marketCap)}</div>
            </div>
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.stock.volume}</div>
              <div className="mt-0.5 font-mono text-[12.5px] text-zinc-100">{fmtVolume(s.volume)}</div>
            </div>
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.stock.rsi}</div>
              <div className="mt-0.5 font-mono text-[12.5px] text-zinc-100">{fmtNum(s.rsi14, 1)}</div>
            </div>
          </div>
        </div>
        <div className="mt-5 border-t border-zinc-800/70 pt-4">
          <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-500">
            <span>{dict.stock.yearRange}</span>
            <span className="font-mono">${fmtNum(s.yearLow, 2)} — ${fmtNum(s.yearHigh, 2)}</span>
          </div>
          <div className="relative h-1.5 rounded-full bg-zinc-800">
            <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-rose-500/60 via-amber-500/60 to-emerald-500/60" style={{ width: `${yearPos}%` }} />
            <span className="absolute -top-1 h-3.5 w-1 -translate-x-1/2 rounded-full bg-white" style={{ left: `${yearPos}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-4 panel p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.stock.chart}</h2>
          <span className="text-[10px] text-zinc-600">{dict.common.source}: CNBC</span>
        </div>
        <PriceChart points={history?.points ?? []} locale={locale} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <section className="panel p-5">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.stock.technicals}</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {maRows.map((r) => {
                const above = r.v !== null && s.price >= r.v;
                return (
                  <div key={r.label} className="rounded-lg border border-zinc-800/80 bg-zinc-950/30 px-3 py-2.5">
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{r.label}</span>
                      <span className={above ? 'text-emerald-400' : 'text-rose-400'}>{above ? '▲' : '▼'}</span>
                    </div>
                    <div className="tabular mt-1 font-mono text-[14px] text-zinc-100">${fmtNum(r.v, 2)}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">
                      {r.v !== null ? fmtPct((s.price / r.v - 1) * 100, 2) : '—'}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { l: dict.stock.rsi, v: fmtNum(s.rsi14, 1) },
                { l: dict.stock.atr, v: fmtNum(s.atr14, 2) },
                { l: dict.stock.hv20, v: s.hv20 !== null ? `${fmtNum(s.hv20, 1)}%` : '—' },
                { l: dict.stock.hv60, v: s.hv60 !== null ? `${fmtNum(s.hv60, 1)}%` : '—' },
              ].map((x) => (
                <div key={x.l} className="rounded-lg border border-zinc-800/60 px-3 py-2">
                  <div className="text-[9.5px] text-zinc-500">{x.l}</div>
                  <div className="tabular mt-0.5 font-mono text-[12.5px] text-zinc-200">{x.v}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.stock.returns}</h2>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {returns.map((r) => (
                <div key={r.label} className="rounded-lg border border-zinc-800/70 px-2 py-2 text-center">
                  <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{r.label}</div>
                  <div className={`tabular mt-1 font-mono text-[12px] ${(r.v ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(r.v, 1)}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.stock.expectedMove}</h2>
            <p className="mt-1 text-[10.5px] text-zinc-500">{locale === 'zh' ? '基于 20 日已实现波动率的 1 倍标准差区间。' : '1-sigma ranges from 20-day realised volatility.'}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                { k: dict.stock.em1w, em: s.expectedMove1w },
                { k: dict.stock.em1m, em: s.expectedMove1m },
              ].map((x) => (
                <div key={x.k} className="rounded-lg border border-zinc-800/80 bg-zinc-950/30 p-3">
                  <div className="flex items-center justify-between text-[10.5px] text-zinc-500">
                    <span>{x.k}</span>
                    <span className="font-mono text-zinc-300">±{x.em ? fmtNum(x.em.pct, 1) : '—'}%</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[12px]">
                    <span className="text-rose-400">${x.em ? fmtNum(x.em.down, 2) : '—'}</span>
                    <span className="h-1 flex-1 mx-3 rounded-full bg-gradient-to-r from-rose-500/40 via-zinc-700 to-emerald-500/40" />
                    <span className="text-emerald-400">${x.em ? fmtNum(x.em.up, 2) : '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {peers.length > 0 && (
            <section>
              <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.stock.related}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {peers.map((p) => (
                  <Link key={p.symbol} href={href(locale, `/stocks/${p.symbol}`)} className="panel panel-hover flex items-center justify-between px-4 py-3">
                    <div>
                      <div className="font-mono text-[12px] font-semibold text-zinc-100">{p.symbol}</div>
                      <div className="text-[10.5px] text-zinc-500">{locale === 'zh' ? p.nameZh : p.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="tabular font-mono text-[12px] text-zinc-200">${fmtNum(p.price, 2)}</div>
                      <div className={`tabular font-mono text-[10.5px] ${p.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtPct(p.changePct, 2)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <div className="panel flex flex-col items-center p-5">
            <Gauge value={s.score} label={dict.stock.score} />
            <div className="mt-1 text-[11px] text-zinc-500">
              {s.score >= 60 ? (locale === 'zh' ? '技术面偏强' : 'Constructive') : s.score >= 40 ? (locale === 'zh' ? '中性' : 'Neutral') : locale === 'zh' ? '技术面偏弱' : 'Weak'}
            </div>
          </div>

          <div className="panel p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.stock.levels}</h3>
            <div className="mt-2.5 space-y-1 font-mono text-[11.5px]">
              {[
                ['R2', s.r2, 'text-rose-400/80'],
                ['R1', s.r1, 'text-rose-400/80'],
                ['P', s.pivot, 'text-zinc-300'],
                ['S1', s.s1, 'text-emerald-400/80'],
                ['S2', s.s2, 'text-emerald-400/80'],
              ].map(([k, v, cls]) => (
                <div key={String(k)} className="flex items-center justify-between rounded px-2 py-1 hover:bg-zinc-800/40">
                  <span className="text-zinc-500">{k}</span>
                  <span className={cls as string}>{v !== null ? `$${fmtNum(v as number, 2)}` : '—'}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-zinc-800/70 pt-2 text-[10.5px]">
              <div className="rounded bg-rose-500/[0.06] px-2 py-1.5">
                <div className="text-zinc-500">{dict.stock.resistance}</div>
                <div className="font-mono text-rose-300">${fmtNum(s.resistance, 2)}</div>
              </div>
              <div className="rounded bg-emerald-500/[0.06] px-2 py-1.5">
                <div className="text-zinc-500">{dict.stock.support}</div>
                <div className="font-mono text-emerald-300">${fmtNum(s.support, 2)}</div>
              </div>
            </div>
          </div>

          <div className="panel p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.stock.valuation}</h3>
            <dl className="mt-2.5 space-y-2 text-[11.5px]">
              {[
                [dict.stock.pe, fmtNum(s.pe, 2)],
                [dict.stock.forwardPe, fmtNum(s.forwardPe, 2)],
                [dict.stock.eps, fmtNum(s.eps, 2)],
                [dict.stock.forwardEps, fmtNum(s.forwardEps, 2)],
                [dict.stock.divYield, s.dividendYield !== null ? `${fmtNum(s.dividendYield, 2)}%` : '—'],
                [dict.stock.beta, fmtNum(s.beta, 2)],
                [dict.stock.distHigh, fmtPct(s.distFromHigh, 1)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-zinc-800/50 pb-2 last:border-0 last:pb-0">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="font-mono text-zinc-200">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <Link href={href(locale, '/stocks')} className="flex items-center gap-1.5 px-1 text-[11.5px] text-zinc-500 hover:text-emerald-300">
            <ArrowLeft className="h-3.5 w-3.5" /> {dict.stock.backStocks}
          </Link>
          <Link href={href(locale, '/screener')} className="flex items-center gap-1.5 px-1 text-[11.5px] text-zinc-500 hover:text-emerald-300">
            <ArrowUpRight className="h-3.5 w-3.5" /> {dict.nav.screener}
          </Link>
        </aside>
      </div>
    </div>
  );
}
