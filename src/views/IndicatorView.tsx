import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, ExternalLink } from 'lucide-react';
import { href, type Locale } from '@/config/site';
import { getDict } from '@/i18n/dictionary';
import { getIndicatorContent, getIndicatorDefs, getIndicatorHistory, getIndicators } from '@/lib/data';
import { fmt, fmtDate } from '@/lib/format';
import { changeText, changeTone } from '@/lib/indicator';
import { asStatus, STATUS_STYLES, statusLabel } from '@/lib/status';
import StatusBadge from '@/components/StatusBadge';
import LineChart from '@/components/charts/LineChart';

const TONE = { pos: 'text-emerald-400', neg: 'text-rose-400', flat: 'text-zinc-400' };

export function indicatorMeta(locale: Locale, id: string) {
  const def = getIndicatorDefs().find((d) => d.id === id);
  const content = getIndicatorContent()[id]?.[locale];
  const label = def ? (locale === 'zh' ? def.zh.label : def.en.label) : id;
  const description = content?.definition ?? (def ? (locale === 'zh' ? def.zh.logic : def.en.logic) : '');
  return { def, content, label, description };
}

export default function IndicatorView({ locale, id }: { locale: Locale; id: string }) {
  const dict = getDict(locale);
  const defs = getIndicatorDefs();
  const def = defs.find((d) => d.id === id);
  if (!def) notFound();
  const data = getIndicators();
  const value = data.indicators[id];
  const content = getIndicatorContent()[id]?.[locale];
  const history = getIndicatorHistory(id).points;
  const s = asStatus(value?.status);
  const st = STATUS_STYLES[s];
  const tone = changeTone(value?.change);
  const label = locale === 'zh' ? def.zh.label : def.en.label;
  const subtext = locale === 'zh' ? def.zh.subtext : def.en.subtext;

  const symbolToId = new Map<string, string>();
  for (const d of defs) {
    const c = getIndicatorContent()[d.id]?.[locale];
    if (c?.spec?.code) {
      symbolToId.set(c.spec.code.replace(/^\^/, '').toUpperCase(), d.id);
      symbolToId.set(c.spec.code.toUpperCase(), d.id);
    }
    const cnbc = (d.provider as { cnbc?: string | string[] }).cnbc;
    for (const sym of Array.isArray(cnbc) ? cnbc : cnbc ? [cnbc] : []) {
      symbolToId.set(sym.toUpperCase(), d.id);
    }
  }

  const spec = content?.spec;
  const related = (content?.related ?? []).filter(
    (r): r is { symbol: string; label: string; text: string; range: string } =>
      typeof r.symbol === 'string' && r.symbol.length > 0,
  );
  const faqs = content?.faqs ?? [];
  const impact = content?.impact ?? [];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 lg:px-6 lg:py-8">
      <nav className="mb-4 flex items-center gap-1.5 text-[11px] text-zinc-500">
        <Link href={href(locale, '/')} className="hover:text-emerald-300">{dict.nav.home}</Link>
        <span>/</span>
        <Link href={href(locale, '/nav')} className="hover:text-emerald-300">{dict.nav.directory}</Link>
        <span>/</span>
        <span className="text-zinc-300">{label}</span>
      </nav>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/70 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] font-semibold tracking-tight text-zinc-50">{label}</h1>
              <StatusBadge status={value?.status} locale={locale} />
              {value?.stale && (
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">
                  {dict.common.stale}
                </span>
              )}
            </div>
            <p className="mt-1 text-[12px] text-zinc-500">{subtext}</p>
            <div className="mt-3 flex flex-wrap items-end gap-4">
              <span className="tabular font-mono text-[34px] font-medium leading-none tracking-tight text-zinc-50">
                {fmt(value?.value, def.format)}
              </span>
              <span className={`tabular font-mono text-[13px] ${TONE[tone]}`}>{changeText(def, value?.change, value?.changePct)}</span>
              <span className="text-[10.5px] text-zinc-500">
                {dict.common.asOf} {fmtDate(value?.asOf, locale)} · {value?.source ?? def.source}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-right sm:grid-cols-3">
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.indicator.status}</div>
              <div className={`mt-0.5 text-[12px] font-medium ${st.text}`}>{statusLabel(s, locale)}</div>
            </div>
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.indicator.specCode}</div>
              <div className="mt-0.5 font-mono text-[12px] text-zinc-200">{spec?.code ?? '—'}</div>
            </div>
            <div className="hidden rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 sm:block">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{dict.indicator.specRange}</div>
              <div className="mt-0.5 font-mono text-[11px] text-zinc-300">{spec?.range ?? '—'}</div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {value?.stale && (
            <p className="mb-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-200/90">
              {dict.indicator.stale}
            </p>
          )}
          <LineChart
            points={history}
            format={def.format}
            locale={locale}
            recessions={data.recessions ?? []}
            initialRange="1Y"
            height={320}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="panel p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-emerald-400/90">{dict.indicator.definition}</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-zinc-300">{content?.definition ?? (locale === 'zh' ? def.zh.logic : def.en.logic)}</p>
            <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.indicator.formula}</h3>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-800 bg-[#0a0b0e] px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-emerald-300/90">
              {content?.formula ?? (locale === 'zh' ? def.zh.formula : def.en.formula)}
            </pre>
            {content?.citation && (
              <>
                <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.indicator.citation}</h3>
                <blockquote className="mt-2 border-l-2 border-emerald-500/50 pl-3 text-[12.5px] leading-relaxed text-zinc-400">{content.citation}</blockquote>
              </>
            )}
          </section>

          {impact.length > 0 && (
            <section>
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.indicator.impact}</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {impact.map((t, i) => (
                  <div key={i} className="panel p-4">
                    <span className="font-mono text-[10px] text-emerald-400/80">0{i + 1}</span>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-zinc-300">{t}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {faqs.length > 0 && (
            <section className="panel p-5">
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{dict.indicator.faq}</h2>
              <div className="divide-y divide-zinc-800/70">
                {faqs.map((f, i) => (
                  <details key={i} className="group py-3">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-[12.5px] font-medium text-zinc-200 marker:hidden">
                      {f.q}
                      <span className="mt-0.5 text-zinc-500 transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: faqs.map((f) => ({
                  '@type': 'Question',
                  name: f.q,
                  acceptedAnswer: { '@type': 'Answer', text: f.a },
                })),
              }),
            }}
          />
        </div>

        <aside className="space-y-4">
          <div className="panel p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.indicator.spec}</h3>
            <dl className="mt-3 space-y-2.5 text-[11.5px]">
              {[
                [dict.indicator.specName, spec?.name ?? label],
                [dict.indicator.specCode, spec?.code ?? '—'],
                [dict.indicator.specRange, spec?.range ?? '—'],
                [dict.indicator.specUnit, spec?.unit ?? '—'],
                [dict.indicator.specSource, spec?.source ?? def.source],
                [dict.indicator.specUpdated, spec?.updated ?? fmtDate(value?.asOf, locale)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-3 border-b border-zinc-800/50 pb-2 last:border-0 last:pb-0">
                  <dt className="shrink-0 text-zinc-500">{k}</dt>
                  <dd className="text-right font-mono text-[11px] text-zinc-300">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {related.length > 0 && (
            <div className="panel p-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.indicator.related}</h3>
              <ul className="mt-2.5 space-y-1">
                {related.map((r) => {
                  const target = symbolToId.get(r.symbol.toUpperCase()) ?? symbolToId.get(r.symbol.replace(/^\^/, '').toUpperCase());
                  const body = (
                    <>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11.5px] text-zinc-300">{r.label}</span>
                        {target ? <ArrowUpRight className="h-3 w-3 shrink-0 text-zinc-600" /> : <ExternalLink className="h-3 w-3 shrink-0 text-zinc-700" />}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
                        <span className="font-mono">{r.symbol}</span>
                        <span className="truncate">{r.range}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={`${r.symbol}-${r.label}`}>
                      {target ? (
                        <Link href={href(locale, `/indicator/${target}`)} className="block rounded-lg px-2 py-1.5 hover:bg-zinc-800/50">
                          {body}
                        </Link>
                      ) : (
                        <div className="block px-2 py-1.5">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="panel p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{dict.indicator.allIndicators}</h3>
            <div className="mt-2 max-h-[340px] overflow-y-auto pr-1">
              <ul className="space-y-0.5">
                {defs.map((d) => {
                  const val = data.indicators[d.id]?.value;
                  return (
                    <li key={d.id}>
                      <Link
                        href={href(locale, `/indicator/${d.id}`)}
                        className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11px] ${
                          d.id === id ? 'bg-emerald-500/10 text-emerald-300' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                        }`}
                      >
                        <span className="truncate">{locale === 'zh' ? d.zh.label : d.en.label}</span>
                        <span className="tabular shrink-0 font-mono text-[10.5px]">{fmt(val, d.format)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <Link href={href(locale, '/')} className="flex items-center gap-1.5 px-1 text-[11.5px] text-zinc-500 hover:text-emerald-300">
            <ArrowLeft className="h-3.5 w-3.5" /> {dict.indicator.backHome}
          </Link>
        </aside>
      </div>
    </div>
  );
}
